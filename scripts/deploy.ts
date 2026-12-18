/**
 * npm run deploy:testnet            (moves native XLM)
 * npm run deploy:testnet -- --usdc  (moves Circle's testnet USDC)
 * npm run deploy:testnet -- --passkey  (uploads the passkey wallet code only)
 *
 * Builds the contract with stellar-cli, then uploads, deploys and extends the
 * TTL of the instance and code with the JS SDK, and writes
 * deployments/testnet.json (or testnet-usdc.json). Testnet only. The two
 * deployments run the same code; only the token set in the constructor differs.
 *
 * The deployer is a testnet-only key kept outside the repo at
 * ~/.config/saysix/testnet-deployer (created and funded by Friendbot on first
 * run). It is never printed. The contract has no admin, so the key controls
 * nothing after deploy; anyone can extend the TTL later.
 *
 * --passkey uploads contracts/passkey-account and extends its code TTL, and
 * writes deployments/testnet-passkey.json. It deploys no instance: each buyer's
 * browser deploys its own wallet from this code, with its own passkey's key.
 */
import { execFileSync } from "node:child_process";
import { createHash, randomBytes } from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import {
  Address,
  BASE_FEE,
  Contract,
  Keypair,
  Operation,
  SorobanDataBuilder,
  TransactionBuilder,
  rpc,
  scValToNative,
  xdr,
  type Transaction,
} from "@stellar/stellar-sdk";
import { TESTNET, USDC_TESTNET, addr, fundWithFriendbot } from "@saysix/client";

const root = path.resolve(import.meta.dirname, "..");
const passkey = process.argv.includes("--passkey");
const wasmPath = path.join(
  root,
  `target/wasm32v1-none/release/${passkey ? "passkey_account" : "saysix"}.wasm`,
);
const usdc = process.argv.includes("--usdc");
const tokenId = usdc ? USDC_TESTNET.tokenId : TESTNET.tokenId;
const deploymentPath = path.join(root, usdc ? "deployments/testnet-usdc.json" : "deployments/testnet.json");
const keyPath = path.join(os.homedir(), ".config/saysix/testnet-deployer");
const server = new rpc.Server(TESTNET.rpcUrl);

async function deployer(): Promise<Keypair> {
  if (fs.existsSync(keyPath)) return Keypair.fromSecret(fs.readFileSync(keyPath, "utf8").trim());
  const kp = Keypair.random();
  await fundWithFriendbot(kp.publicKey());
  fs.mkdirSync(path.dirname(keyPath), { recursive: true, mode: 0o700 });
  fs.writeFileSync(keyPath, kp.secret(), { mode: 0o600 });
  console.log(`Created testnet deployer ${kp.publicKey()} (key kept outside the repo)`);
  return kp;
}

async function submit(kp: Keypair, build: (tx: TransactionBuilder) => TransactionBuilder) {
  const account = await server.getAccount(kp.publicKey());
  const tx = build(
    new TransactionBuilder(account, { fee: BASE_FEE, networkPassphrase: TESTNET.networkPassphrase }),
  )
    .setTimeout(120)
    .build();
  const sim = await server.simulateTransaction(tx);
  if (rpc.Api.isSimulationError(sim)) throw new Error(`Simulation failed: ${sim.error}`);
  const prepared = rpc.assembleTransaction(tx, sim).build() as Transaction;
  prepared.sign(kp);
  const sent = await server.sendTransaction(prepared);
  if (sent.status === "ERROR") throw new Error(`Send failed: ${sent.hash}`);
  for (let i = 0; i < 60; i++) {
    const got = await server.getTransaction(sent.hash);
    if (got.status === rpc.Api.GetTransactionStatus.SUCCESS) return { hash: sent.hash, result: got };
    if (got.status === rpc.Api.GetTransactionStatus.FAILED) throw new Error(`Failed: ${sent.hash}`);
    await new Promise((r) => setTimeout(r, 1000));
  }
  throw new Error(`Timed out: ${sent.hash}`);
}

async function maxEntryTtl(): Promise<number> {
  const key = xdr.LedgerKey.configSetting(
    new xdr.LedgerKeyConfigSetting({
      configSettingId: xdr.ConfigSettingId.configSettingStateArchival,
    }),
  );
  const { entries } = await server.getLedgerEntries(key);
  const val = entries[0]?.val as unknown as {
    configSetting: { stateArchivalSettings: { maxEntryTtl: number } };
  };
  return val.configSetting.stateArchivalSettings.maxEntryTtl;
}

async function main() {
  console.log("Building contract");
  execFileSync("stellar", ["contract", "build", "--package", passkey ? "passkey-account" : "saysix"], {
    cwd: root,
    stdio: "inherit",
  });
  const wasm = fs.readFileSync(wasmPath);
  const wasmHash = createHash("sha256").update(wasm).digest();

  const kp = await deployer();

  console.log("Uploading wasm");
  const upload = await submit(kp, (b) => b.addOperation(Operation.uploadContractWasm({ wasm })));
  console.log(`  ${upload.hash}`);

  if (passkey) {
    const extendTo = (await maxEntryTtl()) - 1;
    console.log(`Extending code TTL to ${extendTo} ledgers`);
    const codeKey = xdr.LedgerKey.contractCode(new xdr.LedgerKeyContractCode({ hash: wasmHash }));
    const extended = await submit(kp, (b) =>
      b
        .setSorobanData(new SorobanDataBuilder().setReadOnly([codeKey]).build())
        .addOperation(Operation.extendFootprintTtl({ extendTo })),
    );
    console.log(`  ${extended.hash}`);
    const file = path.join(root, "deployments/testnet-passkey.json");
    const record = {
      network: "testnet",
      wasmHash: wasmHash.toString("hex"),
      uploadTx: upload.hash,
      extendTx: extended.hash,
      uploadedAt: new Date().toISOString(),
      demoTxs: [] as { label: string; hash: string }[],
    };
    fs.writeFileSync(file, JSON.stringify(record, null, 2) + "\n");
    console.log(`Wrote ${path.relative(root, file)}`);
    return;
  }

  console.log("Deploying with token", tokenId);
  const created = await submit(kp, (b) =>
    b.addOperation(
      Operation.createCustomContract({
        address: new Address(kp.publicKey()),
        wasmHash,
        salt: randomBytes(32),
        constructorArgs: [addr(tokenId)],
      }),
    ),
  );
  const contractId = scValToNative(created.result.returnValue!) as string;
  console.log(`  ${contractId} in ${created.hash}`);

  const extendTo = (await maxEntryTtl()) - 1;
  console.log(`Extending instance and code TTL to ${extendTo} ledgers`);
  const codeKey = xdr.LedgerKey.contractCode(new xdr.LedgerKeyContractCode({ hash: wasmHash }));
  const instanceKey = new Contract(contractId).getFootprint();
  const extended = await submit(kp, (b) =>
    b
      .setSorobanData(new SorobanDataBuilder().setReadOnly([instanceKey, codeKey]).build())
      .addOperation(Operation.extendFootprintTtl({ extendTo })),
  );
  console.log(`  ${extended.hash}`);

  const deployment = {
    network: "testnet",
    contractId,
    wasmHash: wasmHash.toString("hex"),
    token: tokenId,
    uploadTx: upload.hash,
    deployTx: created.hash,
    extendTx: extended.hash,
    deployedAt: new Date().toISOString(),
    demoTxs: [] as { label: string; hash: string }[],
  };
  fs.writeFileSync(deploymentPath, JSON.stringify(deployment, null, 2) + "\n");
  console.log(`Wrote ${path.relative(root, deploymentPath)}. Check the TTL with: npm run verify:ttl`);
}

main().catch((e: unknown) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
