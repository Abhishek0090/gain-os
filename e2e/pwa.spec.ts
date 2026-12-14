import { expect, test } from "@playwright/test";

test.describe("PWA", () => {
  test("serves a valid manifest whose icons load without signing in", async ({ request }) => {
    const res = await request.get("/manifest.webmanifest");
    expect(res.ok()).toBe(true);
    const manifest = await res.json();
    expect(manifest).toMatchObject({ name: "GainOS", display: "standalone", start_url: "/dashboard" });

    const sizes = manifest.icons.map((i: { sizes: string }) => i.sizes);
    expect(sizes).toEqual(expect.arrayContaining(["192x192", "512x512"]));
    expect(manifest.icons.some((i: { purpose?: string }) => i.purpose === "maskable")).toBe(true);

    for (const icon of manifest.icons as { src: string }[]) {
      const img = await request.get(icon.src);
      expect(img.ok(), icon.src).toBe(true);
      expect(img.headers()["content-type"]).toContain("image/png");
    }
  });

  test("serves the service worker uncached and the offline page publicly", async ({ request }) => {
    const sw = await request.get("/sw.js");
    expect(sw.ok()).toBe(true);
    expect(sw.headers()["content-type"]).toContain("javascript");
    expect(sw.headers()["cache-control"]).toContain("no-store");

    const offline = await request.get("/offline.html", { maxRedirects: 0 });
    expect(offline.status()).toBe(200);
    expect(await offline.text()).toContain("You're offline");
  });

  test("links the manifest and registers the service worker", async ({ page }) => {
    await page.goto("/login");
    await expect(page.locator('link[rel="manifest"]')).toHaveAttribute("href", /manifest\.webmanifest/);
    await expect(page.locator('link[rel="apple-touch-icon"]')).toHaveCount(1);

    const scope = await page.evaluate(async () => (await navigator.serviceWorker.ready).scope);
    expect(new URL(scope).pathname).toBe("/");
  });

  test("shows the offline page when the network is down", async ({ page, context }) => {
    await page.goto("/login");
    await page.evaluate(() => navigator.serviceWorker.ready);
    // A reload makes sure this page is controlled by the worker before going offline.
    await page.reload();
    await expect.poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller))).toBe(true);

    await context.setOffline(true);
    await page.goto("/register").catch(() => {});
    await expect(page.getByRole("heading", { name: "You're offline" })).toBeVisible();
    await context.setOffline(false);
  });
});

test.describe("Install app button", () => {
  test("stays hidden until the browser offers installation, then opens the prompt", async ({ page }) => {
    await page.goto("/login");
    const button = page.getByRole("button", { name: "Install app" }).filter({ visible: true });
    await expect(button).toHaveCount(0);

    // Stand in for Chrome's install event; a headless browser never fires the real one.
    await page.evaluate(() => {
      const event = new Event("beforeinstallprompt") as Event & Record<string, unknown>;
      event.prompt = async () => { (window as unknown as Record<string, boolean>).__prompted = true; };
      event.userChoice = Promise.resolve({ outcome: "accepted" });
      window.dispatchEvent(event);
    });
    await expect(button).toBeVisible();
    await button.click();
    await expect.poll(() => page.evaluate(() => (window as unknown as Record<string, boolean>).__prompted)).toBe(true);
    await expect(page.getByText("GainOS is installed")).toBeVisible();
  });

  test("explains Add to Home Screen on iPhone", async ({ browser, baseURL }) => {
    const context = await browser.newContext({
      baseURL,
      userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1",
      viewport: { width: 390, height: 844 },
    });
    const page = await context.newPage();
    await page.goto("/login");
    await page.getByRole("button", { name: "Install app" }).filter({ visible: true }).click();
    await expect(page.getByRole("dialog", { name: /Install GainOS/ })).toContainText("Add to Home Screen");
    await context.close();
  });
});
