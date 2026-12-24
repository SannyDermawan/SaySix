//! SaySix: pay on Stellar by reading out six digits.
//!
//! A payer opens a six digit code. A merchant charges that code with an amount,
//! a label and a reference. The payer sees the charge, checks it, and approves
//! the exact `charge_id` they saw. Only then do tokens move, straight from the
//! payer to the merchant.
//!
//! Design rules:
//! - The contract never holds funds. `approve` calls `transfer(payer, merchant)`
//!   on the token contract set at deploy time.
//! - There is no admin, no upgrade entry point and no fee.
//! - Codes are public. Safety comes from the payer approving the amount, the
//!   name and the match mark, not from the code being secret.
//! - Every time limit is checked against the ledger timestamp. Temporary storage
//!   lives far longer than a code (at least ~1 hour on testnet), so expiry is
//!   enforced here, never by data disappearing.
#![no_std]

use soroban_sdk::{
    contract, contracterror, contractevent, contractimpl, contracttype, token, xdr::ToXdr, Address,
    Bytes, BytesN, Env, String,
};

#[cfg(test)]
mod test;

/// Highest code a payer can open. Codes are shown as six digits with leading zeros.
pub const MAX_CODE: u32 = 999_999;
/// A code can be charged for this many seconds after it is opened.
pub const CODE_TTL_SECS: u64 = 60;
/// A Bayarin code, opened by someone who is not at the shop, lasts longer so
/// the six digits can be sent by chat to the person at the till.
pub const REMOTE_CODE_TTL_SECS: u64 = 300;
/// After a charge lands, the payer has this many seconds to approve it.
pub const APPROVE_TTL_SECS: u64 = 60;
/// Longest label, in bytes.
pub const MAX_LABEL_BYTES: u32 = 32;

/// Temporary entries are kept for about an hour so a finished session can still
/// be read back (receipts, "already paid" checks). Expiry does not depend on this.
const SESSION_TTL_LEDGERS: u32 = 720;
/// Keep the instance and code alive: when less than ~30 days remain, extend to
/// ~120 days (the network clamps this to its max TTL).
const INSTANCE_BUMP_THRESHOLD: u32 = 518_400;
const INSTANCE_BUMP_TO: u32 = 2_073_600;

#[contracterror]
#[derive(Copy, Clone, Debug, Eq, PartialEq, PartialOrd, Ord)]
#[repr(u32)]
pub enum Error {
    /// The code is larger than 999999.
    CodeOutOfRange = 1,
    /// Someone has this code open right now.
    CodeInUse = 2,
    /// Nobody has opened this code.
    SessionNotFound = 3,
    /// The code is past its time (60 seconds, or 300 for a Bayarin code).
    CodeExpired = 4,
    /// Only the payer who opened the code can do this.
    NotPayer = 5,
    /// A payer cannot charge their own code.
    SelfCharge = 6,
    /// The amount must be greater than zero.
    InvalidAmount = 7,
    /// The label must be 1 to 32 bytes.
    InvalidLabel = 8,
    /// The code already has a charge waiting for approval.
    AlreadyCharged = 9,
    /// There is no charge on this code to approve or reject.
    NotCharged = 10,
    /// The payer did not approve within 60 seconds of the charge.
    ApprovalExpired = 11,
    /// The charge on the code is not the one the payer saw.
    ChargeMismatch = 12,
    /// This code was already paid.
    AlreadyPaid = 13,
    /// The payer cancelled this code.
    SessionClosed = 14,
    /// The payer's balance is lower than the amount.
    InsufficientBalance = 15,
    /// The code already took a charge. A code takes one charge only.
    CodeUsed = 16,
}

/// What is stored.
#[contracttype]
#[derive(Copy, Clone, Debug, Eq, PartialEq)]
#[repr(u32)]
pub enum Status {
    Open = 1,
    Charged = 2,
    Paid = 3,
    Cancelled = 4,
}

/// What a reader should act on, evaluated at the current ledger time.
#[contracttype]
#[derive(Copy, Clone, Debug, Eq, PartialEq)]
#[repr(u32)]
pub enum State {
    /// Waiting for a charge.
    Open = 1,
    /// A charge is waiting for the payer.
    Charged = 2,
    /// Tokens moved. Final.
    Paid = 3,
    /// The payer cancelled. Final.
    Cancelled = 4,
    /// Time ran out, or its one charge was voided. The code can be opened again.
    Expired = 5,
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct Charge {
    pub id: BytesN<32>,
    pub merchant: Address,
    pub amount: i128,
    pub label: String,
    pub reference: u64,
    pub charged_at: u64,
    pub approve_by: u64,
}

/// `Option<Charge>` for contract storage. The SDK cannot nest a custom
/// struct inside `Option` in a struct field, so this enum stands in for it.
#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
#[allow(clippy::large_enum_variant)]
pub enum MaybeCharge {
    None,
    Some(Charge),
}

impl MaybeCharge {
    pub fn get(&self) -> Option<&Charge> {
        match self {
            MaybeCharge::None => None,
            MaybeCharge::Some(c) => Some(c),
        }
    }
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct Session {
    pub payer: Address,
    pub status: Status,
    pub opened_at: u64,
    pub expires_at: u64,
    pub charge: MaybeCharge,
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct SessionView {
    pub code: u32,
    pub payer: Address,
    pub state: State,
    pub opened_at: u64,
    pub expires_at: u64,
    /// The waiting charge when `state` is `Charged`, the paid charge when `Paid`.
    pub charge: MaybeCharge,
    /// Ledger timestamp used to compute `state`.
    pub now: u64,
}

#[contracttype]
#[derive(Clone)]
enum DataKey {
    Token,
    Session(u32),
}

#[contractevent(topics = ["saysix", "opened"])]
pub struct Opened {
    #[topic]
    pub code: u32,
    pub payer: Address,
    pub expires_at: u64,
}

#[contractevent(topics = ["saysix", "charged"])]
pub struct Charged {
    #[topic]
    pub code: u32,
    pub charge_id: BytesN<32>,
    pub merchant: Address,
    pub amount: i128,
    pub label: String,
    pub reference: u64,
    pub approve_by: u64,
}

#[contractevent(topics = ["saysix", "rejected"])]
pub struct Rejected {
    #[topic]
    pub code: u32,
    pub charge_id: BytesN<32>,
}

#[contractevent(topics = ["saysix", "cancelled"])]
pub struct Cancelled {
    #[topic]
    pub code: u32,
}

#[contractevent(topics = ["saysix", "paid"])]
pub struct Paid {
    #[topic]
    pub code: u32,
    pub charge_id: BytesN<32>,
    pub payer: Address,
    pub merchant: Address,
    pub amount: i128,
}

#[contract]
pub struct SaySix;

#[contractimpl]
impl SaySix {
    /// Set the one SEP-41 token this deployment moves. It can never change.
    pub fn __constructor(env: Env, token: Address) {
        env.storage().instance().set(&DataKey::Token, &token);
        bump_instance(&env);
    }

    /// The token this deployment moves.
    pub fn token(env: Env) -> Address {
        read_token(&env)
    }

    /// Open `code` for `payer` for 60 seconds. Fails while the code is live for anyone.
    /// Returns the ledger time at which the code stops accepting charges.
    pub fn open(env: Env, payer: Address, code: u32) -> Result<u64, Error> {
        open_for(env, payer, code, CODE_TTL_SECS)
    }

    /// Bayarin: open `code` for 300 seconds, for a payer who is not at the shop
    /// and gets the shop's details by chat. Everything else works as with `open`.
    pub fn open_remote(env: Env, payer: Address, code: u32) -> Result<u64, Error> {
        open_for(env, payer, code, REMOTE_CODE_TTL_SECS)
    }

    /// Send a charge to an open code. Returns the `charge_id` the payer must approve.
    pub fn charge(
        env: Env,
        merchant: Address,
        code: u32,
        amount: i128,
        label: String,
        reference: u64,
    ) -> Result<BytesN<32>, Error> {
        merchant.require_auth();
        check_code(code)?;
        if amount <= 0 {
            return Err(Error::InvalidAmount);
        }
        if label.is_empty() || label.len() > MAX_LABEL_BYTES {
            return Err(Error::InvalidLabel);
        }
        let now = env.ledger().timestamp();
        let mut session = load(&env, code).ok_or(Error::SessionNotFound)?;
        match state_of(&session, now) {
            State::Open => {}
            State::Charged => return Err(Error::AlreadyCharged),
            State::Paid => return Err(Error::AlreadyPaid),
            // A code that already took a charge (rejected or voided) takes no other.
            _ if session.charge.get().is_some() => return Err(Error::CodeUsed),
            State::Cancelled => return Err(Error::SessionClosed),
            State::Expired => return Err(Error::CodeExpired),
        }
        if merchant == session.payer {
            return Err(Error::SelfCharge);
        }
        let id = charge_id(&env, code, &session, &merchant, amount, &label, reference);
        let approve_by = now + APPROVE_TTL_SECS;
        session.status = Status::Charged;
        session.charge = MaybeCharge::Some(Charge {
            id: id.clone(),
            merchant: merchant.clone(),
            amount,
            label: label.clone(),
            reference,
            charged_at: now,
            approve_by,
        });
        save(&env, code, &session);
        bump_instance(&env);
        Charged {
            code,
            charge_id: id.clone(),
            merchant,
            amount,
            label,
            reference,
            approve_by,
        }
        .publish(&env);
        Ok(id)
    }

    /// Approve the charge the payer saw. Moves `amount` from payer to merchant.
    pub fn approve(
        env: Env,
        payer: Address,
        code: u32,
        charge_id: BytesN<32>,
    ) -> Result<(), Error> {
        payer.require_auth();
        check_code(code)?;
        let now = env.ledger().timestamp();
        let mut session = load(&env, code).ok_or(Error::SessionNotFound)?;
        if session.payer != payer {
            return Err(Error::NotPayer);
        }
        match state_of(&session, now) {
            State::Charged => {}
            State::Paid => return Err(Error::AlreadyPaid),
            State::Cancelled => return Err(Error::SessionClosed),
            // A charge that sat past its 60 seconds is reported as such.
            _ if session.status == Status::Charged => return Err(Error::ApprovalExpired),
            State::Expired => return Err(Error::CodeExpired),
            State::Open => return Err(Error::NotCharged),
        }
        let charge = session.charge.get().cloned().ok_or(Error::NotCharged)?;
        if charge.id != charge_id {
            return Err(Error::ChargeMismatch);
        }
        let token = token::Client::new(&env, &read_token(&env));
        if token.balance(&payer) < charge.amount {
            return Err(Error::InsufficientBalance);
        }
        // Record the payment before calling out to the token.
        session.status = Status::Paid;
        save(&env, code, &session);
        bump_instance(&env);
        token.transfer(&payer, &charge.merchant, &charge.amount);
        Paid {
            code,
            charge_id,
            payer,
            merchant: charge.merchant,
            amount: charge.amount,
        }
        .publish(&env);
        Ok(())
    }

    /// Refuse the waiting charge. The code is closed: a code takes one charge only.
    pub fn reject(env: Env, payer: Address, code: u32) -> Result<(), Error> {
        payer.require_auth();
        check_code(code)?;
        let now = env.ledger().timestamp();
        let mut session = load(&env, code).ok_or(Error::SessionNotFound)?;
        if session.payer != payer {
            return Err(Error::NotPayer);
        }
        match state_of(&session, now) {
            State::Charged => {}
            State::Paid => return Err(Error::AlreadyPaid),
            State::Cancelled => return Err(Error::SessionClosed),
            State::Open => return Err(Error::NotCharged),
            State::Expired => return Err(Error::CodeExpired),
        }
        let charge = session.charge.get().cloned().ok_or(Error::NotCharged)?;
        session.status = Status::Cancelled;
        save(&env, code, &session);
        Rejected {
            code,
            charge_id: charge.id,
        }
        .publish(&env);
        Ok(())
    }

    /// Close the code. Nothing can be charged or paid on it afterwards.
    pub fn cancel(env: Env, payer: Address, code: u32) -> Result<(), Error> {
        payer.require_auth();
        check_code(code)?;
        let now = env.ledger().timestamp();
        let mut session = load(&env, code).ok_or(Error::SessionNotFound)?;
        if session.payer != payer {
            return Err(Error::NotPayer);
        }
        match state_of(&session, now) {
            State::Open | State::Charged => {}
            State::Paid => return Err(Error::AlreadyPaid),
            State::Cancelled => return Err(Error::SessionClosed),
            State::Expired => return Err(Error::CodeExpired),
        }
        session.status = Status::Cancelled;
        save(&env, code, &session);
        Cancelled { code }.publish(&env);
        Ok(())
    }

    /// Read a code, evaluated at the current ledger time. Read only.
    pub fn session(env: Env, code: u32) -> Option<SessionView> {
        if code > MAX_CODE {
            return None;
        }
        let now = env.ledger().timestamp();
        let session = load(&env, code)?;
        let state = state_of(&session, now);
        let charge = match state {
            State::Charged | State::Paid => session.charge.clone(),
            _ => MaybeCharge::None,
        };
        Some(SessionView {
            code,
            payer: session.payer,
            state,
            opened_at: session.opened_at,
            expires_at: session.expires_at,
            charge,
            now,
        })
    }
}

fn check_code(code: u32) -> Result<(), Error> {
    if code > MAX_CODE {
        Err(Error::CodeOutOfRange)
    } else {
        Ok(())
    }
}

fn open_for(env: Env, payer: Address, code: u32, ttl: u64) -> Result<u64, Error> {
    payer.require_auth();
    check_code(code)?;
    let now = env.ledger().timestamp();
    if let Some(existing) = load(&env, code) {
        match state_of(&existing, now) {
            State::Open | State::Charged => return Err(Error::CodeInUse),
            State::Paid | State::Cancelled | State::Expired => {}
        }
    }
    let expires_at = now + ttl;
    let session = Session {
        payer: payer.clone(),
        status: Status::Open,
        opened_at: now,
        expires_at,
        charge: MaybeCharge::None,
    };
    save(&env, code, &session);
    bump_instance(&env);
    Opened {
        code,
        payer,
        expires_at,
    }
    .publish(&env);
    Ok(expires_at)
}

fn read_token(env: &Env) -> Address {
    env.storage().instance().get(&DataKey::Token).unwrap()
}

fn load(env: &Env, code: u32) -> Option<Session> {
    env.storage().temporary().get(&DataKey::Session(code))
}

fn save(env: &Env, code: u32, session: &Session) {
    let key = DataKey::Session(code);
    let store = env.storage().temporary();
    store.set(&key, session);
    store.extend_ttl(&key, SESSION_TTL_LEDGERS, SESSION_TTL_LEDGERS);
}

fn bump_instance(env: &Env) {
    env.storage()
        .instance()
        .extend_ttl(INSTANCE_BUMP_THRESHOLD, INSTANCE_BUMP_TO);
}

/// The state a reader should act on at ledger time `now`.
///
/// A charge whose 60 seconds have passed is void, and so is its code: a code
/// takes one charge only, so it reads as `Expired` and can be opened again.
pub fn state_of(session: &Session, now: u64) -> State {
    match session.status {
        Status::Paid => State::Paid,
        Status::Cancelled => State::Cancelled,
        Status::Charged => {
            let approve_by = session.charge.get().map(|c| c.approve_by).unwrap_or(0);
            if now < approve_by {
                State::Charged
            } else {
                State::Expired
            }
        }
        Status::Open => {
            if now < session.expires_at {
                State::Open
            } else {
                State::Expired
            }
        }
    }
}

/// sha256 over everything that defines this charge, so the payer approves one
/// exact charge and nothing else.
fn charge_id(
    env: &Env,
    code: u32,
    session: &Session,
    merchant: &Address,
    amount: i128,
    label: &String,
    reference: u64,
) -> BytesN<32> {
    let mut buf = Bytes::new(env);
    buf.append(&env.current_contract_address().to_xdr(env));
    buf.extend_from_array(&code.to_be_bytes());
    buf.extend_from_array(&session.opened_at.to_be_bytes());
    buf.append(&session.payer.clone().to_xdr(env));
    buf.append(&merchant.clone().to_xdr(env));
    buf.extend_from_array(&amount.to_be_bytes());
    buf.append(&label.clone().to_xdr(env));
    buf.extend_from_array(&reference.to_be_bytes());
    buf.extend_from_array(&env.ledger().sequence().to_be_bytes());
    env.crypto().sha256(&buf).to_bytes()
}
