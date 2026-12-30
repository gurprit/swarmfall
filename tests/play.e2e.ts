import { test, expect } from "@playwright/test";
const url = "http://127.0.0.1:4201";
for (const mobile of [false, true])
  test(
    "play, build, fight and resume " + (mobile ? "touch" : "mouse"),
    async ({ browser }) => {
      const page = await browser.newPage({
        hasTouch: mobile,
        viewport: mobile
          ? { width: 390, height: 844 }
          : { width: 1100, height: 680 },
      });
      const click = (id: string) => (mobile ? page.tap(id) : page.click(id));
      await page.goto(url);
      await click("#play");
      await click("#tower0");
      if (mobile) await page.touchscreen.tap(300, 385);
      else await page.mouse.click(720, 300);
      await click("#build");
      await expect(page.locator("#scrap")).toContainText("90");
      await click("#start");
      if (!mobile) {
        await page.keyboard.down("d");
        await page.waitForTimeout(400);
        await page.keyboard.up("d");
      }
      await click("#pause");
      await click("#menu");
      await click("#continue");
      await expect(page.locator("#wave")).toContainText("left");
      await click("#pause");
      await click("#restart");
      await expect(page.locator("#start")).toBeVisible();
      await page.close();
    },
  );
test("rotate while placing towers and fighting", async ({ browser }) => {
  const page = await browser.newPage({
    isMobile: true,
    hasTouch: true,
    viewport: { width: 390, height: 844 },
  });
  await page.goto(url);
  await page.tap("#play");
  await page.tap("#tower0");
  async function rotate(width: number, height: number) {
    await page.setViewportSize({ width, height });
    await expect
      .poll(() =>
        page
          .locator("canvas")
          .evaluate((c) => [
            (c as HTMLCanvasElement).width,
            (c as HTMLCanvasElement).height,
          ]),
      )
      .toEqual([width, height]);
    await expect(page.locator("#stick")).toBeInViewport({ ratio: 1 });
  }
  await rotate(844, 390);
  await page.touchscreen.tap(542, 151);
  await page.tap("#build", { timeout: 4000 });
  await expect(page.locator("#scrap")).toContainText("90");
  await page.tap("#start");
  await rotate(390, 844);
  await rotate(667, 375);
  await page.tap("#pause");
  await page.tap("#resume");
  await expect(page.locator("#wave")).toContainText("Wave 1");
  await page.close();
});
