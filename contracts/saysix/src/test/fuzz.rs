//! Property-based fuzz test, in the style of Stellar's fuzzing guide: proptest
//! generates random sequences of every call and of time passing, and after
//! each step the test checks the contract's promises against a simple model.
//!
//! Run more cases locally with `PROPTEST_CASES=5000 cargo test -p saysix fuzz`.
use super::*;
use proptest::prelude::*;
use std::collections::HashMap;

#[derive(Clone, Debug)]
enum Op {
    Open {
        who: usize,
        code: u32,
    },
    OpenRemote {
        who: usize,
        code: u32,
    },
    Charge {
        till: usize,
        code: u32,
        amount: i128,
        reference: u64,
    },
    Approve {
        who: usize,
        code: u32,
        real_id: bool,
    },
    Reject {
        who: usize,
        code: u32,
    },
    Cancel {
        who: usize,
        code: u32,
    },
    Wait {
        secs: u64,
    },
}

fn op() -> impl Strategy<Value = Op> {
    let who = 0usize..2;
    let code = 0u32..3;
    prop_oneof![
        (who.clone(), code.clone()).prop_map(|(who, code)| Op::Open { who, code }),
        (who.clone(), code.clone()).prop_map(|(who, code)| Op::OpenRemote { who, code }),
        (0usize..2, code.clone(), -20i128..400, any::<u64>()).prop_map(
            |(till, code, amount, reference)| Op::Charge {
                till,
                code,
                amount,
                reference
            }
        ),
        (who.clone(), code.clone(), any::<bool>()).prop_map(|(who, code, real_id)| Op::Approve {
            who,
            code,
            real_id
        }),
        (who.clone(), code.clone()).prop_map(|(who, code)| Op::Reject { who, code }),
        (who, code).prop_map(|(who, code)| Op::Cancel { who, code }),
        (0u64..400).prop_map(|secs| Op::Wait { secs }),
    ]
}

/// What the test remembers about one code since it was last opened.
#[derive(Default)]
struct Model {
    payer: Option<usize>,
    expires_at: u64,
    charges: u32,
    last_charge: Option<(BytesN<32>, usize, i128, u64)>,
}

proptest! {
    #![proptest_config(ProptestConfig {
        cases: std::env::var("PROPTEST_CASES").ok().and_then(|v| v.parse().ok()).unwrap_or(48),
        ..ProptestConfig::default()
    })]

    #[test]
    fn fuzz_random_call_sequences_keep_every_promise(ops in prop::collection::vec(op(), 1..70)) {
        let s = setup();
        let sac = StellarAssetClient::new(&s.env, &s.token.address);
        let payers = [s.payer.clone(), Address::generate(&s.env)];
        let tills = [s.merchant.clone(), Address::generate(&s.env)];
        sac.mint(&payers[1], &(1_000 * XLM));
        let everyone: std::vec::Vec<Address> = payers.iter().chain(tills.iter()).cloned().collect();
        let mut models: HashMap<u32, Model> = HashMap::new();
        let mut paid: std::vec::Vec<BytesN<32>> = std::vec::Vec::new();

        for op in ops {
            let before: std::vec::Vec<i128> = everyone.iter().map(|a| s.token.balance(a)).collect();
            let now = s.env.ledger().timestamp();
            let mut moved: Option<(usize, usize, i128)> = None;
            match op {
                Op::Open { who, code } | Op::OpenRemote { who, code } => {
                    let remote = matches!(op, Op::OpenRemote { .. });
                    let res = if remote {
                        s.client.try_open_remote(&payers[who], &code)
                    } else {
                        s.client.try_open(&payers[who], &code)
                    };
                    if let Ok(Ok(expires)) = res {
                        let ttl = if remote { REMOTE_CODE_TTL_SECS } else { CODE_TTL_SECS };
                        prop_assert_eq!(expires, now + ttl);
                        models.insert(code, Model { payer: Some(who), expires_at: expires, ..Model::default() });
                    }
                }
                Op::Charge { till, code, amount, reference } => {
                    let res = s.client.try_charge(&tills[till], &code, &amount, &label(&s.env, "Shop"), &reference);
                    if let Ok(Ok(id)) = res {
                        let m = models.get_mut(&code).expect("charge landed on a code nobody opened");
                        prop_assert!(amount > 0, "a charge of {} was accepted", amount);
                        prop_assert!(now < m.expires_at, "a charge landed after the code expired");
                        prop_assert_eq!(m.charges, 0, "a code took a second charge");
                        m.charges += 1;
                        m.last_charge = Some((id, till, amount, now + APPROVE_TTL_SECS));
                    }
                }
                Op::Approve { who, code, real_id } => {
                    let id = match models.get(&code).and_then(|m| m.last_charge.clone()) {
                        Some((id, ..)) if real_id => id,
                        _ => BytesN::from_array(&s.env, &[7u8; 32]),
                    };
                    if let Ok(Ok(())) = s.client.try_approve(&payers[who], &code, &id) {
                        let m = models.get(&code).expect("approve on a code nobody opened");
                        let (cid, till, amount, approve_by) = m.last_charge.clone().expect("approve without a charge");
                        prop_assert_eq!(&cid, &id, "approve paid a charge other than the one seen");
                        prop_assert_eq!(m.payer, Some(who), "someone other than the payer approved");
                        prop_assert!(now < approve_by, "approve after the 60 seconds went through");
                        prop_assert!(!paid.contains(&id), "the same charge was paid twice");
                        paid.push(id);
                        moved = Some((who, 2 + till, amount));
                    }
                }
                Op::Reject { who, code } => {
                    let _ = s.client.try_reject(&payers[who], &code);
                }
                Op::Cancel { who, code } => {
                    let _ = s.client.try_cancel(&payers[who], &code);
                }
                Op::Wait { secs } => advance(&s.env, secs),
            }
            for (i, a) in everyone.iter().enumerate() {
                let mut want = before[i];
                if let Some((from, to, amount)) = moved {
                    if i == from { want -= amount; }
                    if i == to { want += amount; }
                }
                prop_assert_eq!(s.token.balance(a), want, "a balance moved outside an approve");
            }
            prop_assert_eq!(s.token.balance(&s.contract), 0, "the contract held money");
        }
    }
}
