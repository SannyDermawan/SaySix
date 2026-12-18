import type { Page } from "@playwright/test";

/**
 * With E2E_FETCH_VIA_NODE=1, sends the page's Stellar RPC and Horizon calls
 * through Node, for sandboxes where the browser itself cannot reach them.
 */
export async function viaNode(page: Page) {
  if (!process.env.E2E_FETCH_VIA_NODE) return;
  await page.route(/stellar\.org/, async (route) => {
    const req = route.request();
    const sent = req.postDataBuffer();
    const res = await fetch(req.url(), {
      method: req.method(),
      headers: req.headers(),
      body: sent ? new Uint8Array(sent) : undefined,
    });
    const headers = Object.fromEntries(res.headers.entries());
    delete headers["content-encoding"];
    delete headers["content-length"];
    headers["access-control-allow-origin"] = "*";
    await route.fulfill({ status: res.status, headers, body: Buffer.from(await res.arrayBuffer()) });
  });
}
