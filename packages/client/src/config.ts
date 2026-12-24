import { Asset, Networks } from "@stellar/stellar-sdk";
import deployment from "../../../deployments/testnet.json" with { type: "json" };
import usdcDeployment from "../../../deployments/testnet-usdc.json" with { type: "json" };

export interface NetworkConfig {
  /** Soroban RPC endpoint. */
  rpcUrl: string;
  /** Friendbot endpoint that funds new testnet accounts. */
  friendbotUrl: string;
  networkPassphrase: string;
  /** SaySix contract ID (C...). Empty until deployed. */
  contractId: string;
  /** Token the contract moves, as a Stellar Asset Contract ID. */
  tokenId: string;
  /** What people call that token: "XLM" or "USDC". */
  symbol: string;
  /** The classic asset behind tokenId. Accounts need a trustline for anything but XLM. */
  asset: Asset;
  /** Block explorer base for transaction links. */
  explorerTxUrl: string;
}

export const TESTNET: NetworkConfig = {
  rpcUrl: "https://soroban-testnet.stellar.org",
  friendbotUrl: "https://friendbot.stellar.org",
  networkPassphrase: Networks.TESTNET,
  contractId: deployment.contractId,
  tokenId: Asset.native().contractId(Networks.TESTNET),
  symbol: "XLM",
  asset: Asset.native(),
  explorerTxUrl: "https://stellar.expert/explorer/testnet/tx/",
};

/** Circle's USDC on testnet (test dollars with no value). */
export const TESTNET_USDC_ASSET = new Asset(
  "USDC",
  "GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5",
);

/**
 * A second deployment of the same contract that moves testnet USDC instead of
 * XLM. Codes are separate: a code opened here only exists here.
 */
export const USDC_TESTNET: NetworkConfig = {
  ...TESTNET,
  contractId: usdcDeployment.contractId,
  tokenId: TESTNET_USDC_ASSET.contractId(Networks.TESTNET),
  symbol: "USDC",
  asset: TESTNET_USDC_ASSET,
};

export function txUrl(hash: string, config: NetworkConfig = TESTNET): string {
  if (!/^[0-9a-f]{64}$/.test(hash)) throw new Error("Not a transaction hash");
  return config.explorerTxUrl + hash;
}

/** Contract rules mirrored from the contract, for countdowns in the UI. */
export const RULES = {
  codeSeconds: 60,
  /** A Bayarin code, paid by someone far away, stays open longer. */
  remoteCodeSeconds: 300,
  approveSeconds: 60,
  maxCode: 999_999,
  maxLabelBytes: 32,
} as const;
