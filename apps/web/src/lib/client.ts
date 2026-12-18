import { SaySixClient, TESTNET, USDC_TESTNET, type NetworkConfig } from "@saysix/client";

/** The token a sale is paid in. Each one is its own deployment of the same contract. */
export type Currency = "USDC" | "XLM";
export const CURRENCIES: readonly Currency[] = ["USDC", "XLM"];

const CONFIGS: Record<Currency, NetworkConfig> = { USDC: USDC_TESTNET, XLM: TESTNET };

/** True once deployments/testnet.json names a contract. */
export const isDeployed = TESTNET.contractId !== "";

const clients: Partial<Record<Currency, SaySixClient>> = {};

/** The contract client for one currency. XLM unless asked otherwise. */
export function getClient(currency: Currency = "XLM"): SaySixClient {
  clients[currency] ??= new SaySixClient(CONFIGS[currency]);
  return clients[currency];
}

/** The network settings (contract, token) for one currency. */
export function getConfig(currency: Currency): NetworkConfig {
  return CONFIGS[currency];
}

/** The other currency, for "this code was opened in XLM" messages. */
export function otherCurrency(currency: Currency): Currency {
  return currency === "USDC" ? "XLM" : "USDC";
}

export function shortAddress(address: string): string {
  return `${address.slice(0, 4)}…${address.slice(-4)}`;
}
