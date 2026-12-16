//! Randomized property test: balances move only through `approve`,
//! by exactly the charged amount, and at most once per charge.
use super::*;

struct Rng(u64);
impl Rng {
    fn next(&mut self) -> u64 {
        // xorshift64*
        self.0 ^= self.0 >> 12;
        self.0 ^= self.0 << 25;
        self.0 ^= self.0 >> 27;
        self.0.wrapping_mul(0x2545_F491_4F6C_DD1D)
    }
    fn below(&mut self, n: u64) -> u64 {
        self.next() % n
    }
}

#[test]
fn balances_change_only_on_approve() {
    for seed in 1..=40u64 {
        let s = setup();
        let mut rng = Rng(seed.wrapping_mul(0x9E37_79B9_7F4A_7C15) | 1);
        let payers = [s.payer.clone(), Address::generate(&s.env)];
        let tills = [s.merchant.clone(), Address::generate(&s.env)];
        let sac = StellarAssetClient::new(&s.env, &s.token.address);
        sac.mint(&payers[1], &(1_000 * XLM));
        let codes = [5u32, 6, 7];
        let mut last_ids: std::vec::Vec<Option<BytesN<32>>> = std::vec![None; codes.len()];
        let mut paid_ids: std::vec::Vec<BytesN<32>> = std::vec::Vec::new();

        for _ in 0..60 {
            let total_before: std::vec::Vec<i128> = payers
                .iter()
                .chain(tills.iter())
                .map(|a| s.token.balance(a))
                .collect();
            let ci = rng.below(codes.len() as u64) as usize;
            let code = codes[ci];
            let p = &payers[rng.below(2) as usize];
            let t = &tills[rng.below(2) as usize];
            let op = rng.below(6);
            let mut paid: Option<(Address, Address, i128)> = None;
            match op {
                0 => {
                    let _ = s.client.try_open(p, &code);
                }
                1 => {
                    let amount = rng.below(300) as i128 - 50;
                    if let Ok(Ok(id)) =
                        s.client
                            .try_charge(t, &code, &amount, &label(&s.env, "x"), &rng.next())
                    {
                        last_ids[ci] = Some(id);
                    }
                }
                2 => {
                    // Approve with the last id we saw, or a random one.
                    let id = match (&last_ids[ci], rng.below(4)) {
                        (Some(id), 0..=2) => id.clone(),
                        _ => BytesN::from_array(&s.env, &[rng.below(256) as u8; 32]),
                    };
                    let view = s.client.session(&code);
                    if s.client.try_approve(p, &code, &id).is_ok() {
                        let v = view.expect("approve succeeded on a missing session");
                        let c = v
                            .charge
                            .get()
                            .cloned()
                            .expect("approve succeeded without a charge");
                        assert_eq!(c.id, id);
                        assert_eq!(&v.payer, p);
                        assert!(!paid_ids.contains(&id), "same charge paid twice");
                        paid_ids.push(id);
                        paid = Some((p.clone(), c.merchant, c.amount));
                    }
                }
                3 => {
                    let _ = s.client.try_reject(p, &code);
                }
                4 => {
                    let _ = s.client.try_cancel(p, &code);
                }
                _ => advance(&s.env, rng.below(70)),
            }
            let after: std::vec::Vec<i128> = payers
                .iter()
                .chain(tills.iter())
                .map(|a| s.token.balance(a))
                .collect();
            let everyone: std::vec::Vec<Address> =
                payers.iter().chain(tills.iter()).cloned().collect();
            for (i, a) in everyone.iter().enumerate() {
                let mut expected = total_before[i];
                if let Some((from, to, amount)) = &paid {
                    if a == from {
                        expected -= amount;
                    }
                    if a == to {
                        expected += amount;
                    }
                }
                assert_eq!(after[i], expected, "seed {seed} op {op}");
            }
            assert_eq!(s.token.balance(&s.contract), 0);
        }
    }
}
