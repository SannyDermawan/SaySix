/**
 * Prints how long the deployed contract instance and its wasm code stay live
 * on testnet, read straight from the network. Exits 1 if either is under 90
 * days, so the README's claim can be checked by anyone.
 */
import { Address, rpc, xdr } from "@stellar/stellar-sdk";
import { TESTNET } from "@saysix/client";
import deployment from "../deployments/testnet.json" with { type: "json" };

const SECONDS_PER_LEDGER = 5;
const MIN_DAYS = 90;

const server = new rpc.Server(TESTNET.rpcUrl);
const contract = new Address(TESTNET.contractId);
const instanceKey = xdr.LedgerKey.contractData(
  new xdr.LedgerKeyContractData({
    contract: contract.toScAddress(),
    key: xdr.ScVal.scvLedgerKeyContractInstance(),
    durability: xdr.ContractDataDurability.persistent,
  }),
);
const codeKey = xdr.LedgerKey.contractCode(
  new xdr.LedgerKeyContractCode({ hash: Buffer.from(deployment.wasmHash, "hex") }),
);

const { entries, latestLedger } = await server.getLedgerEntries(instanceKey, codeKey);
let ok = entries.length === 2;
for (const [name, key] of [
  ["Contract instance", instanceKey],
  ["Contract code", codeKey],
] as const) {
  const entry = entries.find((e) => e.key.toXDR("base64") === key.toXDR("base64"));
  if (!entry?.liveUntilLedgerSeq) {
    console.log(`${name}: not found`);
    ok = false;
    continue;
  }
  const days = ((entry.liveUntilLedgerSeq - latestLedger) * SECONDS_PER_LEDGER) / 86_400;
  const pass = days >= MIN_DAYS;
  ok &&= pass;
  console.log(
    `${pass ? "PASS" : "FAIL"} ${name}: live until ledger ${entry.liveUntilLedgerSeq} ` +
      `(about ${days.toFixed(0)} days from ledger ${latestLedger})`,
  );
}
process.exit(ok ? 0 : 1);
