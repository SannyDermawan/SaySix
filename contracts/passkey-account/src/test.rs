extern crate std;

use super::*;
use base64::{engine::general_purpose::URL_SAFE_NO_PAD, Engine};
use p256::ecdsa::{signature::Signer, Signature as P256Signature, SigningKey};
use sha2::{Digest, Sha256};
use soroban_sdk::{
    auth::{ContractContext, ContractExecutable, CreateContractHostFnContext},
    symbol_short,
    testutils::{Address as _, BytesN as _},
    vec, Address, IntoVal,
};
use std::{format, string::String, vec::Vec as StdVec};

const SECRET: [u8; 32] = [7u8; 32];

struct Wallet {
    env: Env,
    address: Address,
    key: SigningKey,
}

fn setup() -> Wallet {
    let env = Env::default();
    let key = SigningKey::from_bytes(&SECRET.into()).unwrap();
    let point = key.verifying_key().to_encoded_point(false);
    let public_key = BytesN::<65>::from_array(&env, point.as_bytes().try_into().unwrap());
    let address = env.register(PasskeyAccount, (public_key,));
    Wallet { env, address, key }
}

fn auth_data(flags: u8) -> StdVec<u8> {
    let mut d = StdVec::from([0x49u8; 32]); // rpIdHash stand-in
    d.push(flags);
    d.extend_from_slice(&[0, 0, 0, 1]); // sign count
    d
}

fn client_data(kind: &str, challenge: &[u8]) -> String {
    format!(
        r#"{{"type":"{kind}","challenge":"{}","origin":"https://saysix.vercel.app","crossOrigin":false}}"#,
        URL_SAFE_NO_PAD.encode(challenge)
    )
}

/// Signs the way a browser does: ECDSA-SHA256 over authData || sha256(clientDataJSON).
fn sign(w: &Wallet, auth_data: &[u8], client_json: &str, low_s: bool) -> Signature {
    let mut message = auth_data.to_vec();
    message.extend_from_slice(&Sha256::digest(client_json.as_bytes()));
    let sig: P256Signature = w.key.sign(&message);
    let sig = match (low_s, sig.normalize_s()) {
        (true, Some(n)) => n,
        (true, None) => sig,
        (false, Some(_)) => sig,
        (false, None) => high_s(sig),
    };
    Signature {
        authenticator_data: Bytes::from_slice(&w.env, auth_data),
        client_data_json: Bytes::from_slice(&w.env, client_json.as_bytes()),
        signature: BytesN::from_array(&w.env, &sig.to_bytes().into()),
    }
}

fn high_s(sig: P256Signature) -> P256Signature {
    let (r, s) = sig.split_scalars();
    P256Signature::from_scalars(r, -*s.as_ref()).unwrap()
}

fn call_context(w: &Wallet) -> Vec<Context> {
    vec![
        &w.env,
        Context::Contract(ContractContext {
            contract: Address::generate(&w.env),
            fn_name: symbol_short!("approve"),
            args: vec![&w.env, 1u32.into_val(&w.env)],
        }),
    ]
}

fn check(
    w: &Wallet,
    payload: &BytesN<32>,
    sig: Signature,
    ctx: Vec<Context>,
) -> Result<(), Result<Error, soroban_sdk::InvokeError>> {
    w.env
        .try_invoke_contract_check_auth::<Error>(&w.address, payload, sig.into_val(&w.env), &ctx)
}

#[test]
fn accepts_a_passkey_signature_over_the_payload() {
    let w = setup();
    let payload = BytesN::<32>::random(&w.env);
    let json = client_data("webauthn.get", &payload.to_array());
    let sig = sign(&w, &auth_data(0x05), &json, true);
    assert_eq!(check(&w, &payload, sig, call_context(&w)), Ok(()));
}

#[test]
fn stores_the_public_key() {
    let w = setup();
    let client = PasskeyAccountClient::new(&w.env, &w.address);
    let point = w.key.verifying_key().to_encoded_point(false);
    assert_eq!(client.public_key().to_array().as_slice(), point.as_bytes());
}

#[test]
fn rejects_a_signature_for_another_payload() {
    let w = setup();
    let payload = BytesN::<32>::random(&w.env);
    let other = BytesN::<32>::random(&w.env);
    let json = client_data("webauthn.get", &other.to_array());
    let sig = sign(&w, &auth_data(0x05), &json, true);
    assert_eq!(
        check(&w, &payload, sig, call_context(&w)),
        Err(Ok(Error::WrongChallenge))
    );
}

#[test]
fn rejects_a_registration_instead_of_a_sign_in() {
    let w = setup();
    let payload = BytesN::<32>::random(&w.env);
    let json = client_data("webauthn.create", &payload.to_array());
    let sig = sign(&w, &auth_data(0x05), &json, true);
    assert_eq!(
        check(&w, &payload, sig, call_context(&w)),
        Err(Ok(Error::WrongType))
    );
}

#[test]
fn rejects_when_the_user_was_not_present() {
    let w = setup();
    let payload = BytesN::<32>::random(&w.env);
    let json = client_data("webauthn.get", &payload.to_array());
    let sig = sign(&w, &auth_data(0x04), &json, true);
    assert_eq!(
        check(&w, &payload, sig, call_context(&w)),
        Err(Ok(Error::UserNotPresent))
    );
}

#[test]
fn rejects_a_tampered_client_data() {
    let w = setup();
    let payload = BytesN::<32>::random(&w.env);
    let json = client_data("webauthn.get", &payload.to_array());
    let mut sig = sign(&w, &auth_data(0x05), &json, true);
    let tampered = json.replace("saysix.vercel.app", "evil.example.com");
    sig.client_data_json = Bytes::from_slice(&w.env, tampered.as_bytes());
    assert!(check(&w, &payload, sig, call_context(&w)).is_err());
}

#[test]
fn rejects_another_key() {
    let w = setup();
    let payload = BytesN::<32>::random(&w.env);
    let json = client_data("webauthn.get", &payload.to_array());
    let other = Wallet {
        env: w.env.clone(),
        address: w.address.clone(),
        key: SigningKey::from_bytes(&[9u8; 32].into()).unwrap(),
    };
    let sig = sign(&other, &auth_data(0x05), &json, true);
    assert!(check(&w, &payload, sig, call_context(&w)).is_err());
}

#[test]
fn rejects_a_high_s_signature() {
    let w = setup();
    let payload = BytesN::<32>::random(&w.env);
    let json = client_data("webauthn.get", &payload.to_array());
    let sig = sign(&w, &auth_data(0x05), &json, false);
    assert!(check(&w, &payload, sig, call_context(&w)).is_err());
}

#[test]
fn never_authorizes_deploying_a_contract() {
    let w = setup();
    let payload = BytesN::<32>::random(&w.env);
    let json = client_data("webauthn.get", &payload.to_array());
    let sig = sign(&w, &auth_data(0x05), &json, true);
    let ctx = vec![
        &w.env,
        Context::CreateContractHostFn(CreateContractHostFnContext {
            executable: ContractExecutable::Wasm(BytesN::random(&w.env)),
            salt: BytesN::random(&w.env),
        }),
    ];
    assert_eq!(
        check(&w, &payload, sig, ctx),
        Err(Ok(Error::UnsupportedContext))
    );
}

#[test]
fn rejects_an_oversized_client_data() {
    let w = setup();
    let payload = BytesN::<32>::random(&w.env);
    let mut json = client_data("webauthn.get", &payload.to_array());
    json.push_str(&" ".repeat(1100));
    let sig = sign(&w, &auth_data(0x05), &json, true);
    assert_eq!(
        check(&w, &payload, sig, call_context(&w)),
        Err(Ok(Error::ClientDataTooLong))
    );
}

#[test]
fn base64url_matches_the_standard_encoder() {
    for seed in 0u8..32 {
        let input: [u8; 32] =
            core::array::from_fn(|i| (i as u8).wrapping_mul(37).wrapping_add(seed));
        let mut out = [0u8; 43];
        base64url_32(&input, &mut out);
        assert_eq!(
            core::str::from_utf8(&out).unwrap(),
            URL_SAFE_NO_PAD.encode(input)
        );
    }
}
