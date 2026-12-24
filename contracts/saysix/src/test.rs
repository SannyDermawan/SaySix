#![cfg(test)]
extern crate std;

use super::*;
use soroban_sdk::{
    testutils::{Address as _, Events as _, Ledger as _},
    token::{StellarAssetClient, TokenClient},
    Address, BytesN, Env, Event as _, String,
};

const START: u64 = 1_800_000_000;
/// Stroops per XLM.
pub(crate) const XLM: i128 = 10_000_000;

struct Setup<'a> {
    env: Env,
    client: SaySixClient<'a>,
    token: TokenClient<'a>,
    contract: Address,
    payer: Address,
    merchant: Address,
}

fn setup() -> Setup<'static> {
    let env = Env::default();
    env.mock_all_auths();
    env.ledger().with_mut(|l| {
        l.timestamp = START;
        l.sequence_number = 100;
    });
    let issuer = Address::generate(&env);
    let sac = env.register_stellar_asset_contract_v2(issuer);
    let contract = env.register(SaySix, (sac.address(),));
    let client = SaySixClient::new(&env, &contract);
    let token = TokenClient::new(&env, &sac.address());
    let payer = Address::generate(&env);
    let merchant = Address::generate(&env);
    StellarAssetClient::new(&env, &sac.address()).mint(&payer, &(1_000 * XLM));
    Setup {
        env,
        client,
        token,
        contract,
        payer,
        merchant,
    }
}

fn label(env: &Env, s: &str) -> String {
    String::from_str(env, s)
}

fn advance(env: &Env, secs: u64) {
    env.ledger().with_mut(|l| {
        l.timestamp += secs;
        l.sequence_number += 1;
    });
}

#[test]
fn happy_path_moves_exact_amount_once() {
    let s = setup();
    let expires = s.client.open(&s.payer, &424_242);
    assert_eq!(expires, START + CODE_TTL_SECS);

    let view = s.client.session(&424_242).unwrap();
    assert_eq!(view.state, State::Open);
    assert_eq!(view.payer, s.payer);

    let id = s.client.charge(
        &s.merchant,
        &424_242,
        &(5 * XLM),
        &label(&s.env, "Kopi SaySix"),
        &42,
    );
    let view = s.client.session(&424_242).unwrap();
    assert_eq!(view.state, State::Charged);
    let charge = view.charge.get().unwrap().clone();
    assert_eq!(charge.id, id);
    assert_eq!(charge.amount, 5 * XLM);
    assert_eq!(charge.reference, 42);
    assert_eq!(charge.approve_by, START + APPROVE_TTL_SECS);

    let before_payer = s.token.balance(&s.payer);
    s.client.approve(&s.payer, &424_242, &id);
    assert_eq!(s.token.balance(&s.payer), before_payer - 5 * XLM);
    assert_eq!(s.token.balance(&s.merchant), 5 * XLM);
    assert_eq!(
        s.token.balance(&s.contract),
        0,
        "contract never holds funds"
    );
    assert_eq!(s.client.session(&424_242).unwrap().state, State::Paid);

    // Pay twice.
    assert_eq!(
        s.client.try_approve(&s.payer, &424_242, &id),
        Err(Ok(Error::AlreadyPaid))
    );
    assert_eq!(s.token.balance(&s.merchant), 5 * XLM);
}

#[test]
fn approve_requires_payer_auth_and_covers_the_transfer() {
    let s = setup();
    s.client.open(&s.payer, &1);
    let id = s
        .client
        .charge(&s.merchant, &1, &10, &label(&s.env, "A"), &0);
    s.client.approve(&s.payer, &1, &id);
    let auths = s.env.auths();
    assert_eq!(auths.len(), 1);
    assert_eq!(auths[0].0, s.payer);
}

#[test]
fn calls_without_auth_fail() {
    let env = Env::default();
    let issuer = Address::generate(&env);
    let sac = env.register_stellar_asset_contract_v2(issuer);
    let contract = env.register(SaySix, (sac.address(),));
    let client = SaySixClient::new(&env, &contract);
    let payer = Address::generate(&env);
    assert!(client.try_open(&payer, &7).is_err());
}

#[test]
fn code_expires_exactly_at_60_seconds() {
    let s = setup();
    s.client.open(&s.payer, &111);
    advance(&s.env, CODE_TTL_SECS - 1);
    assert_eq!(s.client.session(&111).unwrap().state, State::Open);
    advance(&s.env, 1);
    assert_eq!(s.client.session(&111).unwrap().state, State::Expired);
    assert_eq!(
        s.client
            .try_charge(&s.merchant, &111, &10, &label(&s.env, "x"), &0),
        Err(Ok(Error::CodeExpired))
    );
}

#[test]
fn charge_one_second_before_expiry_still_lands() {
    let s = setup();
    s.client.open(&s.payer, &112);
    advance(&s.env, CODE_TTL_SECS - 1);
    let id = s
        .client
        .charge(&s.merchant, &112, &10, &label(&s.env, "x"), &0);
    // The payer still gets the full 60 seconds, even past the code's own 60.
    advance(&s.env, APPROVE_TTL_SECS - 1);
    s.client.approve(&s.payer, &112, &id);
}

#[test]
fn approval_expires_exactly_at_60_seconds() {
    let s = setup();
    s.client.open(&s.payer, &222);
    let id = s
        .client
        .charge(&s.merchant, &222, &10, &label(&s.env, "x"), &0);
    advance(&s.env, APPROVE_TTL_SECS);
    assert_eq!(
        s.client.try_approve(&s.payer, &222, &id),
        Err(Ok(Error::ApprovalExpired))
    );
    // The voided charge closes the code: it reads as expired and takes no new charge.
    assert_eq!(s.client.session(&222).unwrap().state, State::Expired);
    assert_eq!(
        s.client
            .try_charge(&s.merchant, &222, &10, &label(&s.env, "x"), &1),
        Err(Ok(Error::CodeUsed))
    );
    assert_eq!(s.token.balance(&s.merchant), 0);
}

#[test]
fn wrong_charge_id_fails() {
    let s = setup();
    s.client.open(&s.payer, &333);
    s.client
        .charge(&s.merchant, &333, &10, &label(&s.env, "x"), &0);
    let fake = BytesN::from_array(&s.env, &[7u8; 32]);
    assert_eq!(
        s.client.try_approve(&s.payer, &333, &fake),
        Err(Ok(Error::ChargeMismatch))
    );
    assert_eq!(s.token.balance(&s.merchant), 0);
}

#[test]
fn no_second_charge_after_reject() {
    // The payer saw charge A and rejected it. Nobody can send another charge to
    // the same code, so a prank or swapped charge cannot follow on it.
    let s = setup();
    s.client.open(&s.payer, &334);
    let a = s
        .client
        .charge(&s.merchant, &334, &10, &label(&s.env, "Shop"), &0);
    s.client.reject(&s.payer, &334);
    assert_eq!(s.client.session(&334).unwrap().state, State::Cancelled);
    let attacker = Address::generate(&s.env);
    advance(&s.env, 5);
    assert_eq!(
        s.client
            .try_charge(&attacker, &334, &10, &label(&s.env, "Shop"), &0),
        Err(Ok(Error::CodeUsed))
    );
    assert_eq!(
        s.client
            .try_charge(&s.merchant, &334, &100, &label(&s.env, "Shop"), &0),
        Err(Ok(Error::CodeUsed))
    );
    assert_eq!(
        s.client.try_approve(&s.payer, &334, &a),
        Err(Ok(Error::SessionClosed))
    );
    assert_eq!(s.token.balance(&attacker), 0);
    assert_eq!(s.token.balance(&s.merchant), 0);
}

#[test]
fn bayarin_code_lasts_300_seconds() {
    let s = setup();
    let expires = s.client.open_remote(&s.payer, &335);
    assert_eq!(expires, s.env.ledger().timestamp() + REMOTE_CODE_TTL_SECS);
    advance(&s.env, REMOTE_CODE_TTL_SECS - 1);
    assert_eq!(s.client.session(&335).unwrap().state, State::Open);
    let id = s
        .client
        .charge(&s.merchant, &335, &10, &label(&s.env, "Warung"), &0);
    advance(&s.env, APPROVE_TTL_SECS - 1);
    s.client.approve(&s.payer, &335, &id);
    assert_eq!(s.token.balance(&s.merchant), 10);
}

#[test]
fn bayarin_code_expires_at_300_seconds() {
    let s = setup();
    s.client.open_remote(&s.payer, &336);
    advance(&s.env, REMOTE_CODE_TTL_SECS);
    assert_eq!(s.client.session(&336).unwrap().state, State::Expired);
    assert_eq!(
        s.client
            .try_charge(&s.merchant, &336, &10, &label(&s.env, "x"), &0),
        Err(Ok(Error::CodeExpired))
    );
}

#[test]
fn a_normal_code_lasts_60_seconds() {
    let s = setup();
    let expires = s.client.open(&s.payer, &337);
    assert_eq!(expires, s.env.ledger().timestamp() + 60);
}

#[test]
fn only_the_payer_can_approve_reject_or_cancel() {
    let s = setup();
    s.client.open(&s.payer, &444);
    let id = s
        .client
        .charge(&s.merchant, &444, &10, &label(&s.env, "x"), &0);
    let other = Address::generate(&s.env);
    assert_eq!(
        s.client.try_approve(&other, &444, &id),
        Err(Ok(Error::NotPayer))
    );
    assert_eq!(s.client.try_reject(&other, &444), Err(Ok(Error::NotPayer)));
    assert_eq!(s.client.try_cancel(&other, &444), Err(Ok(Error::NotPayer)));
}

#[test]
fn code_out_of_range_is_rejected() {
    let s = setup();
    assert_eq!(
        s.client.try_open(&s.payer, &1_000_000),
        Err(Ok(Error::CodeOutOfRange))
    );
    assert_eq!(
        s.client
            .try_charge(&s.merchant, &u32::MAX, &10, &label(&s.env, "x"), &0),
        Err(Ok(Error::CodeOutOfRange))
    );
    assert!(s.client.session(&1_000_000).is_none());
    // Edges are fine.
    s.client.open(&s.payer, &0);
    s.client.open(&s.payer, &MAX_CODE);
}

#[test]
fn live_code_cannot_be_taken_by_someone_else() {
    let s = setup();
    s.client.open(&s.payer, &555);
    let other = Address::generate(&s.env);
    assert_eq!(s.client.try_open(&other, &555), Err(Ok(Error::CodeInUse)));
    // Not even by the same payer.
    assert_eq!(s.client.try_open(&s.payer, &555), Err(Ok(Error::CodeInUse)));
    // A charged code is also live.
    s.client
        .charge(&s.merchant, &555, &10, &label(&s.env, "x"), &0);
    assert_eq!(s.client.try_open(&other, &555), Err(Ok(Error::CodeInUse)));
}

#[test]
fn code_can_be_reused_after_paid_cancelled_or_expired() {
    let s = setup();
    let other = Address::generate(&s.env);
    // Paid.
    s.client.open(&s.payer, &666);
    let id = s
        .client
        .charge(&s.merchant, &666, &10, &label(&s.env, "x"), &0);
    s.client.approve(&s.payer, &666, &id);
    s.client.open(&other, &666);
    assert_eq!(s.client.session(&666).unwrap().payer, other);
    // Cancelled.
    s.client.cancel(&other, &666);
    assert_eq!(s.client.session(&666).unwrap().state, State::Cancelled);
    s.client.open(&s.payer, &666);
    // Expired.
    advance(&s.env, CODE_TTL_SECS);
    s.client.open(&other, &666);
    assert_eq!(s.client.session(&666).unwrap().state, State::Open);
}

#[test]
fn reject_closes_the_code_and_a_new_code_works() {
    let s = setup();
    s.client.open(&s.payer, &777);
    let first = s
        .client
        .charge(&s.merchant, &777, &99, &label(&s.env, "x"), &1);
    s.client.reject(&s.payer, &777);
    assert_eq!(s.client.session(&777).unwrap().state, State::Cancelled);
    assert_eq!(
        s.client.try_approve(&s.payer, &777, &first),
        Err(Ok(Error::SessionClosed))
    );
    // The payer opens the same code again and pays the right amount.
    s.client.open(&s.payer, &777);
    advance(&s.env, 5);
    let second = s
        .client
        .charge(&s.merchant, &777, &10, &label(&s.env, "x"), &1);
    assert_ne!(first, second);
    s.client.approve(&s.payer, &777, &second);
    assert_eq!(s.token.balance(&s.merchant), 10);
}

#[test]
fn reject_without_charge_fails() {
    let s = setup();
    s.client.open(&s.payer, &778);
    assert_eq!(
        s.client.try_reject(&s.payer, &778),
        Err(Ok(Error::NotCharged))
    );
}

#[test]
fn second_charge_while_waiting_fails() {
    let s = setup();
    s.client.open(&s.payer, &779);
    s.client
        .charge(&s.merchant, &779, &10, &label(&s.env, "x"), &0);
    let other_till = Address::generate(&s.env);
    assert_eq!(
        s.client
            .try_charge(&other_till, &779, &10, &label(&s.env, "x"), &0),
        Err(Ok(Error::AlreadyCharged))
    );
}

#[test]
fn insufficient_balance_fails_without_moving_anything() {
    let s = setup();
    s.client.open(&s.payer, &888);
    let id = s
        .client
        .charge(&s.merchant, &888, &(2_000 * XLM), &label(&s.env, "x"), &0);
    let before = s.token.balance(&s.payer);
    assert_eq!(
        s.client.try_approve(&s.payer, &888, &id),
        Err(Ok(Error::InsufficientBalance))
    );
    assert_eq!(s.token.balance(&s.payer), before);
    assert_eq!(s.client.session(&888).unwrap().state, State::Charged);
}

#[test]
fn label_must_be_1_to_32_bytes() {
    let s = setup();
    s.client.open(&s.payer, &901);
    assert_eq!(
        s.client
            .try_charge(&s.merchant, &901, &10, &label(&s.env, ""), &0),
        Err(Ok(Error::InvalidLabel))
    );
    let long = "x".repeat(33);
    assert_eq!(
        s.client
            .try_charge(&s.merchant, &901, &10, &label(&s.env, &long), &0),
        Err(Ok(Error::InvalidLabel))
    );
    let max = "y".repeat(32);
    s.client
        .charge(&s.merchant, &901, &10, &label(&s.env, &max), &0);
}

#[test]
fn amount_must_be_positive() {
    let s = setup();
    s.client.open(&s.payer, &902);
    for bad in [0i128, -1, i128::MIN] {
        assert_eq!(
            s.client
                .try_charge(&s.merchant, &902, &bad, &label(&s.env, "x"), &0),
            Err(Ok(Error::InvalidAmount))
        );
    }
}

#[test]
fn payer_cannot_charge_own_code() {
    let s = setup();
    s.client.open(&s.payer, &903);
    assert_eq!(
        s.client
            .try_charge(&s.payer, &903, &10, &label(&s.env, "x"), &0),
        Err(Ok(Error::SelfCharge))
    );
}

#[test]
fn unknown_code_fails() {
    let s = setup();
    assert_eq!(
        s.client
            .try_charge(&s.merchant, &904, &10, &label(&s.env, "x"), &0),
        Err(Ok(Error::SessionNotFound))
    );
    assert!(s.client.session(&904).is_none());
}

#[test]
fn cancelled_code_takes_no_charge() {
    let s = setup();
    s.client.open(&s.payer, &905);
    s.client.cancel(&s.payer, &905);
    assert_eq!(
        s.client
            .try_charge(&s.merchant, &905, &10, &label(&s.env, "x"), &0),
        Err(Ok(Error::SessionClosed))
    );
    assert_eq!(
        s.client.try_cancel(&s.payer, &905),
        Err(Ok(Error::SessionClosed))
    );
}

#[test]
fn cancel_a_waiting_charge_blocks_approval() {
    let s = setup();
    s.client.open(&s.payer, &906);
    let id = s
        .client
        .charge(&s.merchant, &906, &10, &label(&s.env, "x"), &0);
    s.client.cancel(&s.payer, &906);
    assert_eq!(
        s.client.try_approve(&s.payer, &906, &id),
        Err(Ok(Error::SessionClosed))
    );
}

#[test]
fn charge_id_binds_every_field() {
    // Two charges that differ only in one field must have different ids.
    let s = setup();
    let mut ids = std::vec::Vec::new();
    let variants: [(i128, &str, u64); 4] = [(10, "a", 1), (11, "a", 1), (10, "b", 1), (10, "a", 2)];
    for (i, (amount, l, reference)) in variants.iter().enumerate() {
        let code = 910 + i as u32;
        // Same opened_at and sequence for each code.
        s.client.open(&s.payer, &code);
        ids.push(
            s.client
                .charge(&s.merchant, &code, amount, &label(&s.env, l), reference),
        );
    }
    for i in 0..ids.len() {
        for j in (i + 1)..ids.len() {
            assert_ne!(ids[i], ids[j]);
        }
    }
}

#[test]
fn events_are_published() {
    let s = setup();
    s.client.open(&s.payer, &920);
    let id = s
        .client
        .charge(&s.merchant, &920, &10, &label(&s.env, "x"), &0);
    s.client.approve(&s.payer, &920, &id);
    let paid = Paid {
        code: 920,
        charge_id: id,
        payer: s.payer.clone(),
        merchant: s.merchant.clone(),
        amount: 10,
    };
    // The test host keeps the last invocation's events. The token's own
    // transfer event is filtered out by contract address.
    assert_eq!(
        s.env.events().all().filter_by_contract(&s.contract),
        soroban_sdk::vec![
            &s.env,
            (s.contract.clone(), paid.topics(&s.env), paid.data(&s.env))
        ]
    );
}

#[test]
fn constructor_sets_token_forever() {
    let s = setup();
    assert_eq!(s.client.token(), s.token.address);
}

mod fuzz;
mod props;
