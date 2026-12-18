//! A minimal passkey wallet for SaySix buyers.
//!
//! The wallet is a Soroban custom account. It stores one P-256 (secp256r1) public
//! key, made by the buyer's device as a WebAuthn passkey. Any call that needs this
//! wallet's authorization, such as SaySix `open` or `approve` and the token
//! transfer inside `approve`, is only allowed when the passkey signed the exact
//! Soroban authorization payload.
//!
//! What `__check_auth` checks, in order:
//! 1. `client_data_json` says `"type":"webauthn.get"`.
//! 2. Its `"challenge"` is the base64url form of the Soroban signature payload,
//!    so the passkey signed this authorization and nothing else.
//! 3. The authenticator data has the user-present flag set.
//! 4. The secp256r1 signature over `sha256(authenticator_data || sha256(client_data_json))`
//!    verifies against the stored key. The host rejects high-S signatures.
//! 5. Every authorized context is a contract call. The wallet never authorizes
//!    deploying contracts.
//!
//! There is no admin and no way to change the key. Testnet only, not audited.
#![no_std]

use soroban_sdk::{
    auth::{Context, CustomAccountInterface},
    contract, contracterror, contractimpl, contracttype,
    crypto::Hash,
    Bytes, BytesN, Env, Vec,
};

#[contracterror]
#[derive(Copy, Clone, Debug, Eq, PartialEq, PartialOrd, Ord)]
#[repr(u32)]
pub enum Error {
    NotInitialized = 1,
    WrongType = 2,
    WrongChallenge = 3,
    UserNotPresent = 4,
    ClientDataTooLong = 5,
    UnsupportedContext = 6,
}

#[contracttype]
#[derive(Clone)]
pub struct Signature {
    pub authenticator_data: Bytes,
    pub client_data_json: Bytes,
    pub signature: BytesN<64>,
}

#[contracttype]
enum DataKey {
    PublicKey,
}

/// Longest client data JSON accepted. Browsers send about 150 to 250 bytes.
const MAX_CLIENT_DATA: usize = 1024;
/// Instance storage TTL: keep the wallet alive for about 30 days after each use.
const TTL_THRESHOLD: u32 = 17_280 * 7;
const TTL_EXTEND: u32 = 17_280 * 30;

#[contract]
pub struct PasskeyAccount;

#[contractimpl]
impl PasskeyAccount {
    /// Stores the passkey's uncompressed SEC-1 public key (0x04 || x || y).
    pub fn __constructor(env: Env, public_key: BytesN<65>) {
        env.storage()
            .instance()
            .set(&DataKey::PublicKey, &public_key);
        env.storage()
            .instance()
            .extend_ttl(TTL_THRESHOLD, TTL_EXTEND);
    }

    /// The passkey's public key.
    pub fn public_key(env: Env) -> Result<BytesN<65>, Error> {
        env.storage()
            .instance()
            .get(&DataKey::PublicKey)
            .ok_or(Error::NotInitialized)
    }
}

#[contractimpl]
impl CustomAccountInterface for PasskeyAccount {
    type Signature = Signature;
    type Error = Error;

    fn __check_auth(
        env: Env,
        signature_payload: Hash<32>,
        signature: Signature,
        auth_contexts: Vec<Context>,
    ) -> Result<(), Error> {
        let public_key: BytesN<65> = env
            .storage()
            .instance()
            .get(&DataKey::PublicKey)
            .ok_or(Error::NotInitialized)?;

        let len = signature.client_data_json.len() as usize;
        if len > MAX_CLIENT_DATA {
            return Err(Error::ClientDataTooLong);
        }
        let mut buf = [0u8; MAX_CLIENT_DATA];
        signature.client_data_json.copy_into_slice(&mut buf[..len]);
        let json = &buf[..len];

        if !contains(json, b"\"type\":\"webauthn.get\"") {
            return Err(Error::WrongType);
        }

        let mut challenge = [0u8; 13 + 43 + 1];
        challenge[..13].copy_from_slice(b"\"challenge\":\"");
        base64url_32(&signature_payload.to_array(), &mut challenge[13..56]);
        challenge[56] = b'"';
        if !contains(json, &challenge) {
            return Err(Error::WrongChallenge);
        }

        // Byte 32 of authenticator data holds the flags; bit 0 is user present.
        let auth_data = &signature.authenticator_data;
        if auth_data.len() < 37 || auth_data.get_unchecked(32) & 0x01 == 0 {
            return Err(Error::UserNotPresent);
        }

        let client_hash = env.crypto().sha256(&signature.client_data_json);
        let mut message = auth_data.clone();
        message.extend_from_array(&client_hash.to_array());
        let digest = env.crypto().sha256(&message);
        env.crypto()
            .secp256r1_verify(&public_key, &digest, &signature.signature);

        for context in auth_contexts.iter() {
            match context {
                Context::Contract(_) => {}
                _ => return Err(Error::UnsupportedContext),
            }
        }

        env.storage()
            .instance()
            .extend_ttl(TTL_THRESHOLD, TTL_EXTEND);
        Ok(())
    }
}

fn contains(haystack: &[u8], needle: &[u8]) -> bool {
    haystack.windows(needle.len()).any(|w| w == needle)
}

/// Base64url without padding: 32 bytes become exactly 43 characters.
fn base64url_32(input: &[u8; 32], out: &mut [u8]) {
    const ALPHABET: &[u8; 64] = b"ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
    let mut o = 0;
    let mut i = 0;
    while i + 3 <= 30 {
        let n = (input[i] as u32) << 16 | (input[i + 1] as u32) << 8 | input[i + 2] as u32;
        out[o] = ALPHABET[(n >> 18) as usize & 63];
        out[o + 1] = ALPHABET[(n >> 12) as usize & 63];
        out[o + 2] = ALPHABET[(n >> 6) as usize & 63];
        out[o + 3] = ALPHABET[n as usize & 63];
        o += 4;
        i += 3;
    }
    // Last two bytes give three characters.
    let n = (input[30] as u32) << 16 | (input[31] as u32) << 8;
    out[o] = ALPHABET[(n >> 18) as usize & 63];
    out[o + 1] = ALPHABET[(n >> 12) as usize & 63];
    out[o + 2] = ALPHABET[(n >> 6) as usize & 63];
}

#[cfg(test)]
mod test;
