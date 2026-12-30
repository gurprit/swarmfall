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
