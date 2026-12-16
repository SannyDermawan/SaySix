import { SaySixClient, TESTNET } from "@saysix/client";

/** True once deployments/testnet.json names a contract. */
export const isDeployed = TESTNET.contractId !== "";

let client: SaySixClient | null = null;

/** The one contract client the whole site uses. */
export function getClient(): SaySixClient {
  client ??= new SaySixClient(TESTNET);
  return client;
}

export function shortAddress(address: string): string {
  return `${address.slice(0, 4)}…${address.slice(-4)}`;
}
