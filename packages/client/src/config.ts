import { Asset, Networks } from "@stellar/stellar-sdk";
import deployment from "../../../deployments/testnet.json" with { type: "json" };

export interface NetworkConfig {
  /** Soroban RPC endpoint. */
  rpcUrl: string;
  /** Friendbot endpoint that funds new testnet accounts. */
  friendbotUrl: string;
  networkPassphrase: string;
  /** SaySix contract ID (C...). Empty until deployed. */
  contractId: string;
  /** Token the contract moves: the native XLM asset contract. */
  tokenId: string;
  /** Block explorer base for transaction links. */
  explorerTxUrl: string;
}

export const TESTNET: NetworkConfig = {
  rpcUrl: "https://soroban-testnet.stellar.org",
  friendbotUrl: "https://friendbot.stellar.org",
  networkPassphrase: Networks.TESTNET,
  contractId: deployment.contractId,
  tokenId: Asset.native().contractId(Networks.TESTNET),
  explorerTxUrl: "https://stellar.expert/explorer/testnet/tx/",
};

export function txUrl(hash: string, config: NetworkConfig = TESTNET): string {
  if (!/^[0-9a-f]{64}$/.test(hash)) throw new Error("Not a transaction hash");
  return config.explorerTxUrl + hash;
}

/** Contract rules mirrored from the contract, for countdowns in the UI. */
export const RULES = {
  codeSeconds: 120,
  approveSeconds: 60,
  maxCode: 999_999,
  maxLabelBytes: 32,
} as const;
