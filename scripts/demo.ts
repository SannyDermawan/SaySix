/**
 * npm run demo
 *
 * Proves the SaySix flow on Stellar testnet with two fresh Friendbot accounts,
 * then tries to cheat and shows the contract refusing. Prints PASS or FAIL for
 * every check and a stellar.expert link for every transaction.
 *
 * Needs only Node 22.12+ and internet. No Rust, wallet, .env or real money.
 * Pass --quick to skip the 60 second wait for the expiry check.
 * Pass --record to save the payments' transaction hashes to
 * deployments/testnet.json and deployments/testnet-usdc.json when every check
 * passes (used by maintainers).
 *
 * Part 4 repeats the payment in testnet USDC on the second deployment: the phone
 * buys test USDC on the testnet exchange with its free XLM, and both sides add a
 * USDC trustline first.
 */
import fs from "node:fs";
import path from "node:path";
import {
  RULES,
  SaySixClient,
  SaySixError,
  TESTNET,
  USDC_TESTNET,
  createTestnetAccount,
  formatAmount,
  formatCode,
  keypairSigner,
  matchMark,
  prepareTestnetUsdc,
  randomCode,
  txUrl,
  type ErrorKind,
} from "@saysix/client";

const quick = process.argv.includes("--quick");
const record = process.argv.includes("--record");
const recorded: { label: string; hash: string }[] = [];
const recordedUsdc: { label: string; hash: string }[] = [];
const color = process.stdout.isTTY && !process.env.NO_COLOR;
const paint = (code: string, text: string) => (color ? `\x1b[${code}m${text}\x1b[0m` : text);
const bold = (t: string) => paint("1", t);
const dim = (t: string) => paint("2", t);
const green = (t: string) => paint("32", t);
const red = (t: string) => paint("31", t);
const yellow = (t: string) => paint("33", t);

const results: { name: string; pass: boolean }[] = [];

function check(name: string, pass: boolean, detail = "") {
  results.push({ name, pass });
  console.log(`  ${pass ? green("PASS") : red("FAIL")} ${name}${detail ? dim("  " + detail) : ""}`);
}

function link(label: string, hash: string) {
  console.log(`       ${dim(label)} ${txUrl(hash)}`);
}

async function expectError(name: string, kind: ErrorKind, attempt: () => Promise<unknown>) {
  try {
    await attempt();
    check(name, false, "the contract accepted it");
  } catch (e) {
    const err = e instanceof SaySixError ? e : null;
    check(name, err?.kind === kind, err ? `${err.kind}: ${err.message}` : String(e));
  }
}

async function main() {
  console.log(bold("\nSaySix demo on Stellar testnet\n"));
  if (!TESTNET.contractId) {
    console.log(red("The contract is not deployed yet: deployments/testnet.json has no contractId."));
    process.exit(1);
  }
  const client = new SaySixClient();
  console.log(`Contract  ${TESTNET.contractId}`);
  console.log(`RPC       ${TESTNET.rpcUrl}\n`);

  try {
    await client.server.getHealth();
  } catch {
    console.log(red("Could not reach the Stellar testnet RPC. Nothing was sent. Try again later."));
    process.exit(1);
  }

  console.log(bold("1. Two fresh testnet accounts from Friendbot"));
  const [payerKey, merchantKey] = await Promise.all([createTestnetAccount(), createTestnetAccount()]);
  const payer = keypairSigner(payerKey);
  const merchant = keypairSigner(merchantKey);
  console.log(`  Phone (payer)   ${payer.address}`);
  console.log(`  Till (merchant) ${merchant.address}\n`);

  const amount = 5n * 10_000_000n;
  const label = "SaySix demo";

  console.log(bold("2. Pay with six digits"));
  const code = randomCode();
  const opened = await client.openCode(payer, code);
  check(`Phone opens code ${formatCode(code)}`, true, `valid ${RULES.codeSeconds}s`);
  link("open", opened.hash);
  recorded.push({ label: "Phone opens a code", hash: opened.hash });

  const charged = await client.charge(merchant, { code, amount, label, reference: 42n });
  const mark = matchMark(charged.value);
  check(`Till charges ${formatAmount(amount)} XLM to ${formatCode(code)}`, true);
  link("charge", charged.hash);
  recorded.push({ label: "Till charges 5 XLM", hash: charged.hash });

  const session = await client.readSession(code);
  check(
    "Phone sees the same charge",
    session?.state === "Charged" && session.charge?.id === charged.value,
    `match mark ${mark.shape} ${mark.number}`,
  );

  const payerBefore = await client.balance(payer.address);
  const merchantBefore = await client.balance(merchant.address);
  const approved = await client.approve(payer, code, charged.value);
  link("approve", approved.hash);
  recorded.push({ label: "Phone approves, XLM moves", hash: approved.hash });
  const payerAfter = await client.balance(payer.address);
  const merchantAfter = await client.balance(merchant.address);
  check(
    `Till received exactly ${formatAmount(amount)} XLM`,
    merchantAfter - merchantBefore === amount,
    `${formatAmount(merchantBefore)} → ${formatAmount(merchantAfter)}`,
  );
  const fee = payerBefore - payerAfter - amount;
  check(
    "Phone paid the amount plus a network fee",
    fee >= 0n && fee < 10_000_000n,
    `fee ${formatAmount(fee)} XLM`,
  );
  check("Session shows Paid", (await client.readSession(code))?.state === "Paid");

  console.log(bold("\n3. Try to cheat (checked against the live contract, not submitted)"));
  await expectError("Pay the same charge twice", "AlreadyPaid", () =>
    client.approve(payer, code, charged.value),
  );

  const code2 = randomCode();
  const opened2 = await client.openCode(payer, code2);
  link("open", opened2.hash);
  const charged2 = await client.charge(merchant, { code: code2, amount, label, reference: 43n });
  link("charge", charged2.hash);
  const swapped = (charged2.value.slice(0, 63) + (charged2.value.endsWith("0") ? "1" : "0")).toLowerCase();
  await expectError("Approve a charge with a different ID", "ChargeMismatch", () =>
    client.approve(payer, code2, swapped),
  );
  await expectError("Someone else approves the payer's code", "NotPayer", () =>
    client.approve(merchant, code2, charged2.value),
  );
  await expectError("Take a code that is still live", "CodeInUse", () => client.openCode(merchant, code2));

  if (quick) {
    console.log(dim("  Skipped the expiry check (--quick)."));
  } else {
    const session2 = await client.readSession(code2);
    const waitFor = Math.max(0, (session2?.charge?.approveBy ?? 0) - (session2?.now ?? 0)) + 6;
    process.stdout.write(`  Waiting ${waitFor}s for the charge's 60 seconds to run out `);
    for (let s = 0; s < waitFor; s++) {
      await new Promise((r) => setTimeout(r, 1000));
      if (s % 5 === 4) process.stdout.write(".");
    }
    process.stdout.write("\n");
    await expectError("Approve after 60 seconds", "ApprovalExpired", () =>
      client.approve(payer, code2, charged2.value),
    );
  }
  const merchantFinal = await client.balance(merchant.address);
  const payerFinal = await client.balance(payer.address);
  // The only change allowed is the network fee each side paid to set up the second code.
  check(
    "No cheat moved any XLM, only network fees",
    merchantFinal === merchantAfter - charged2.fee && payerFinal === payerAfter - opened2.fee,
    `fees ${formatAmount(opened2.fee)} + ${formatAmount(charged2.fee)} XLM`,
  );

  console.log(bold("\n4. The same payment in testnet USDC"));
  const usdc = new SaySixClient(USDC_TESTNET);
  console.log(`  Contract ${USDC_TESTNET.contractId}`);
  await Promise.all([prepareTestnetUsdc(payerKey, { buy: "10" }), prepareTestnetUsdc(merchantKey)]);
  const payerUsdc = await usdc.balance(payer.address);
  check(
    "Phone bought test USDC on the testnet exchange",
    payerUsdc >= 10n * 10_000_000n,
    `${formatAmount(payerUsdc)} USDC`,
  );
  const usdcAmount = 2n * 10_000_000n;
  const code3 = randomCode();
  const opened3 = await usdc.openCode(payer, code3);
  link("open", opened3.hash);
  recordedUsdc.push({ label: "Phone opens a code", hash: opened3.hash });
  const charged3 = await usdc.charge(merchant, { code: code3, amount: usdcAmount, label, reference: 43n });
  link("charge", charged3.hash);
  recordedUsdc.push({ label: "Till charges 2 USDC", hash: charged3.hash });
  const merchantUsdcBefore = await usdc.balance(merchant.address);
  const approved3 = await usdc.approve(payer, code3, charged3.value);
  link("approve", approved3.hash);
  recordedUsdc.push({ label: "Phone approves, USDC moves", hash: approved3.hash });
  const merchantUsdcAfter = await usdc.balance(merchant.address);
  const payerUsdcAfter = await usdc.balance(payer.address);
  check(
    `Till received exactly ${formatAmount(usdcAmount)} USDC`,
    merchantUsdcAfter - merchantUsdcBefore === usdcAmount,
    `${formatAmount(merchantUsdcBefore)} → ${formatAmount(merchantUsdcAfter)}`,
  );
  check(
    "Phone's USDC went down by the amount only; the fee was paid in XLM",
    payerUsdc - payerUsdcAfter === usdcAmount,
    `fee ${formatAmount(approved3.fee)} XLM`,
  );
  check("USDC session shows Paid", (await usdc.readSession(code3))?.state === "Paid");

  const failed = results.filter((r) => !r.pass);
  console.log(
    "\n" +
      (failed.length === 0
        ? green(bold(`All ${results.length} checks passed.`))
        : red(bold(`${failed.length} of ${results.length} checks failed.`))),
  );
  console.log(yellow("Testnet only. Test XLM and test USDC have no value.\n"));
  if (record && failed.length === 0) {
    const file = path.resolve(import.meta.dirname, "../deployments/testnet.json");
    const deployment = JSON.parse(fs.readFileSync(file, "utf8")) as Record<string, unknown>;
    deployment.demoTxs = recorded;
    fs.writeFileSync(file, JSON.stringify(deployment, null, 2) + "\n");
    const usdcFile = path.resolve(import.meta.dirname, "../deployments/testnet-usdc.json");
    const usdcDeployment = JSON.parse(fs.readFileSync(usdcFile, "utf8")) as Record<string, unknown>;
    usdcDeployment.demoTxs = recordedUsdc;
    fs.writeFileSync(usdcFile, JSON.stringify(usdcDeployment, null, 2) + "\n");
    console.log(dim("Saved the payments' transactions to deployments/testnet.json and testnet-usdc.json"));
  }
  process.exit(failed.length === 0 ? 0 : 1);
}

main().catch((e: unknown) => {
  const err = e instanceof SaySixError ? e : null;
  console.error(red(`\nStopped: ${err ? err.message : String(e)}`));
  if (err?.txHash) console.error(`Transaction: ${txUrl(err.txHash)}`);
  if (!err) console.error(e);
  process.exit(1);
});
