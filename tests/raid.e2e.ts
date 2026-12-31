import { test, expect } from "@playwright/test";

test("Multiplayer joins one live raid, shares kills, preserves solo saves and rehosts", async ({
  browser,
}) => {
  test.setTimeout(60000);
  const host = await browser.newPage({ viewport: { width: 844, height: 390 } });
  const guest = await browser.newPage({
    viewport: { width: 360, height: 640 },
    isMobile: true,
    hasTouch: true,
  });
  const errors: string[] = [];
  for (const p of [host, guest]) {
    // Managed Chromium may require a TCP relay even for loopback.
    if (process.env.RAID_TEST_TURN)
      await p.addInitScript(() => {
        window.RTCPeerConnection = class extends RTCPeerConnection {
          constructor(config?: RTCConfiguration) {
            super({
              ...config,
              iceTransportPolicy: "relay",
              iceServers: [
                {
                  urls: "turn:127.0.0.1:4203?transport=tcp",
                  username: "arena",
                  credential: "localtest",
                },
              ],
            });
          }
        };
      });
    p.on("pageerror", (e) => errors.push(e.message));
    await p.goto("http://127.0.0.1:4201/?localRaid");
  }
  await guest.click("#play");
  await guest.click("#pause");
  await guest.click("#menu");
  const save = await guest.evaluate(() => localStorage.run);
  await guest.screenshot({ path: test.info().outputPath("menu.png") });
  await host.click("#multiplayer");
  await expect(host.locator("#scrap")).toContainText("1 online", {
    timeout: 10000,
  });
  await guest.tap("#multiplayer");
  await expect(guest.locator("#scrap")).toContainText("2 online", {
    timeout: 15000,
  });
  await expect(host.locator("#scrap")).toContainText("2 online");
  await expect(guest.locator("#scrap b")).toHaveText("P2");
  await guest.screenshot({ path: test.info().outputPath("field.png") });
  await host.screenshot({ path: test.info().outputPath("battle.png") });
  await expect
    .poll(
      async () => {
        const [a, b] = await Promise.all(
          [host, guest].map(async (p) =>
            parseInt((await p.locator("#xp").innerText()).split("\n")[1]),
          ),
        );
        return a > 0 && a === b;
      },
      { timeout: 10000 },
    )
    .toBeTruthy();
  await guest.setViewportSize({ width: 640, height: 360 });
  await guest.keyboard.down("KeyD");
  await guest.waitForTimeout(700);
  await guest.keyboard.up("KeyD");
  await guest.tap("#pause");
  await guest.tap("#menu");
  await expect(host.locator("#scrap")).toContainText("1 online");
  expect(await guest.evaluate(() => localStorage.run)).toEqual(save);
  await guest.tap("#multiplayer");
  await expect(guest.locator("#scrap")).toContainText("2 online", {
    timeout: 10000,
  });
  await host.close();
  await expect(guest.locator("#scrap")).toContainText("1 online", {
    timeout: 15000,
  });
  await expect(guest.locator("#scrap b")).toHaveText("P1");
  await guest.tap("#pause");
  await guest.tap("#menu");
  await guest.tap("#continue");
  await expect(guest.locator("#start")).toBeVisible();
  await guest.close();
  expect(errors).toEqual([]);
});

test("Multiplayer connection failures allow retry and offline solo play", async ({
  browser,
}) => {
  const page = await browser.newPage({
    viewport: { width: 320, height: 568 },
    isMobile: true,
    hasTouch: true,
  });
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("http://127.0.0.1:4201/?localRaid");
  await page.context().setOffline(true);
  await page.tap("#multiplayer");
  await expect(page.getByRole("button", { name: "Retry" })).toBeVisible({
    timeout: 18000,
  });
  await page.tap("#menu");
  await page.tap("#play");
  await page.tap("#start");
  await expect(page.locator("#wave")).toContainText("left");
  expect(errors).toEqual([]);
  await page.close();
});
