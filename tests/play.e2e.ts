import { Perspective } from "../src/projection";
import { Game, type Point } from "../src/game";
import { test, expect, type Page } from "@playwright/test";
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
      if (mobile) await page.touchscreen.tap(90, 385);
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
          .locator("#world canvas")
          .evaluate((c) => [
            (c as HTMLCanvasElement).width,
            (c as HTMLCanvasElement).height,
          ]),
      )
      .toEqual([width, height]);
    await expect(page.locator("#stick")).toBeHidden();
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

test("wave 10 reward rotation paints both far edges and keeps the hero centered", async ({
  browser,
}) => {
  const g = new Game(10);
  g.n = 10;
  g.level = 17;
  g.offer(true);
  const page = await browser.newPage({
    isMobile: true,
    hasTouch: true,
    viewport: { width: 384, height: 680 },
  });
  await page.addInitScript((run) => (localStorage.run = run), g.save());
  await page.goto(url);
  await page.tap("#continue");
  await expect(page.locator("h2")).toHaveText("Wave 10 clear");
  async function checkField(width: number, height: number) {
    await expect
      .poll(() =>
        page.locator("#world canvas").evaluate(
          (node, [w, h]) => {
            const c = node as HTMLCanvasElement;
            const bounds = c.getBoundingClientRect();
            if (
              c.width !== w ||
              c.height !== h ||
              bounds.width !== w ||
              bounds.height !== h
            )
              return false;
            const ctx = c.getContext("2d")!;
            // A stale portrait or landscape drawing surface leaves a uniform blank strip.
            const textured = (x: number, y: number) =>
              new Set(
                new Uint32Array(ctx.getImageData(x, y, 40, 40).data.buffer),
              ).size > 3;
            const center = ctx.getImageData(
              w / 2 - 20,
              h / 2 - 20,
              40,
              40,
            ).data;
            let mint = 0;
            for (let i = 0; i < center.length; i += 4)
              if (
                center[i] === 39 &&
                center[i + 1] === 229 &&
                center[i + 2] === 191
              )
                mint++;
            return (
              textured(w - 55, h / 2) && textured(w / 2, h - 55) && mint > 0
            );
          },
          [width, height],
        ),
      )
      .toBe(true);
  }
  await page.setViewportSize({ width: 772, height: 292 });
  await checkField(772, 292);
  await page.tap("#pick0");
  await expect(page.locator("#wave")).toContainText("Wave 11");
  await checkField(772, 292);
  await page.setViewportSize({ width: 384, height: 680 });
  await checkField(384, 680);
  await page.tap("#start");
  await expect(page.locator("#wave")).toContainText("left");
  await checkField(384, 680);
  await page.close();
});

test("projected tower placement and inspection stay aligned after rotation", async ({
  browser,
}) => {
  const page = await browser.newPage({
    isMobile: true,
    hasTouch: true,
    viewport: { width: 390, height: 844 },
  });
  await page.goto(url);
  await page.tap("#play");
  await page.tap("#tower0");
  await page.touchscreen.tap(45, 125);
  await expect(page.locator(".info")).toContainText("Tap terrain");
  await page.touchscreen.tap(103, 378);
  await page.tap("#build");
  const run = await page.evaluate(() => JSON.parse(localStorage.run));
  const view = new Perspective();
  view.follow(390, 844, run.hero.x, run.hero.y);
  const tower = run.towers[0];
  const base = view.project(tower.x, tower.y);
  expect(base.x).toBeCloseTo(103);
  expect(base.y).toBeCloseTo(378);
  await page.setViewportSize({ width: 844, height: 390 });
  await expect(page.locator("#world canvas")).toHaveAttribute("width", "844");
  view.follow(844, 390, run.hero.x, run.hero.y);
  const top = view.project(tower.x, tower.y, 40);
  await page.touchscreen.tap(top.x, top.y);
  await expect(page.locator("#up")).toBeVisible();
  await page.tap("#up");
  await expect(page.locator("#scrap")).toContainText("51");
  await page.close();
});

test("reduced motion keeps attack poses, projectile hits and saved progress", async ({
  browser,
}) => {
  const g = new Game(34);
  g.start();
  g.timer = 7;
  g.spawn(2, { x: g.hero.x + 148, y: g.hero.y });
  const page = await browser.newPage({
    isMobile: true,
    hasTouch: true,
    reducedMotion: "reduce",
    viewport: { width: 390, height: 844 },
  });
  const errors: string[] = [];
  page.on("pageerror", (err) => errors.push(err.message));
  await page.addInitScript((run) => (localStorage.run = run), g.save());
  await page.goto(url);
  await page.tap("#continue");
  await expect(page.locator("#portrait")).toHaveAttribute(
    "data-mood",
    "focused",
  );
  await page.waitForTimeout(540);
  await page.tap("#pause");
  const saved = Game.load(await page.evaluate(() => localStorage.run));
  expect(saved.mobs[0].hp).toBeLessThan(g.mobs[0].hp);
  expect(errors).toEqual([]);
  await page.close();
});

// Playwright's touchscreen.tap() cannot keep a finger down between events.
async function touchInput(page: Page) {
  const session = await page.context().newCDPSession(page);
  return (
    type: "touchStart" | "touchMove" | "touchEnd" | "touchCancel",
    ...touchPoints: Point[]
  ) => session.send("Input.dispatchTouchEvent", { type, touchPoints });
}

async function expectStickAt(page: Page, x: number, y: number) {
  const stick = page.locator("#stick");
  await expect(stick).toBeVisible();
  const box = (await stick.boundingBox())!;
  expect(box.x + box.width / 2).toBeCloseTo(x, 0);
  expect(box.y + box.height / 2).toBeCloseTo(y, 0);
}

test("floating stick separates dragging and cancellation from tower taps", async ({
  browser,
}) => {
  const page = await browser.newPage({
    isMobile: true,
    hasTouch: true,
    viewport: { width: 390, height: 844 },
  });
  const touch = await touchInput(page);
  const stick = page.locator("#stick");
  await page.goto(url);
  await page.tap("#play");
  await page.tap("#tower0");
  await expect(stick).toBeHidden();
  await touch("touchStart", { x: 100, y: 378 });
  await expectStickAt(page, 100, 378);
  await touch("touchMove", { x: 160, y: 378 });
  await touch("touchEnd");
  await expect(stick).toBeHidden();
  await expect(page.locator(".info")).toContainText("Tap terrain");

  await touch("touchStart", { x: 290, y: 400 });
  await expectStickAt(page, 290, 400);
  await touch("touchCancel");
  await expect(stick).toBeHidden();
  await expect(page.locator(".info")).toContainText("Tap terrain");
  await touch("touchStart", { x: 290, y: 400 });
  await expectStickAt(page, 290, 400);
  await page.evaluate(() => window.dispatchEvent(new Event("blur")));
  await expect(stick).toBeHidden();
  await touch("touchEnd");
  await expect(page.locator(".info")).toContainText("Tap terrain");
  await page.touchscreen.tap(290, 400);
  await expect(page.locator("#build")).toBeVisible();
  await expect(stick).toBeHidden();
  await page.close();
});

test("floating stick steers through turns in combat and clears on rotation", async ({
  browser,
}) => {
  const page = await browser.newPage({
    isMobile: true,
    hasTouch: true,
    viewport: { width: 844, height: 390 },
  });
  const touch = await touchInput(page);
  const hero = () => page.evaluate(() => JSON.parse(localStorage.run).hero);
  await page.goto(url);
  await page.tap("#play");
  await page.tap("#start");
  const before = await hero();
  await touch("touchStart", { x: 620, y: 210 });
  await expectStickAt(page, 620, 210);
  await touch("touchMove", { x: 660, y: 210 });
  await page.waitForTimeout(200);
  await touch("touchMove", { x: 620, y: 170 });
  await page.waitForTimeout(200);
  await touch("touchEnd");
  await expect(page.locator("#stick")).toBeHidden();
  await page.tap("#pause");
  const after = await hero();
  expect(after.x).toBeGreaterThan(before.x);
  expect(after.y).toBeLessThan(before.y);

  await page.tap("#resume");
  await touch("touchStart", { x: 130, y: 190 });
  await expectStickAt(page, 130, 190);
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.locator("#stick")).toBeHidden();
  await touch("touchEnd");
  await page.close();
});

test("fixed touch stick remembers its side across reload and rotation", async ({
  browser,
}) => {
  const page = await browser.newPage({
    isMobile: true,
    hasTouch: true,
    viewport: { width: 390, height: 844 },
  });
  await page.addInitScript(() => {
    localStorage.settings ??= JSON.stringify({
      shake: false,
      volume: 10,
      stickSide: "left",
    });
  });
  async function checkLayout(side: "left" | "right") {
    const stick = page.locator("#stick");
    await expect(stick).toBeInViewport({ ratio: 1 });
    const box = (await stick.boundingBox())!;
    const { width, height } = page.viewportSize()!;
    const middle = width / 2;
    expect(box.y + box.height / 2).toBeCloseTo(height * 0.46, 1);
    const camera = new Perspective();
    camera.follow(width, height, 0, 0);
    const { y, size } = camera.map;
    expect(y + size + 3).toBeLessThan(box.y);
    if (side === "left") expect(box.x + box.width).toBeLessThan(middle);
    else expect(box.x).toBeGreaterThan(middle);
    for (const selector of [".dock", "#start"]) {
      const other = page.locator(selector);
      await expect(other).toBeInViewport({ ratio: 1 });
      const rect = (await other.boundingBox())!;
      expect(
        box.x + box.width <= rect.x ||
          rect.x + rect.width <= box.x ||
          box.y + box.height <= rect.y ||
          rect.y + rect.height <= box.y,
        `stick overlaps ${selector}`,
      ).toBe(true);
    }
  }
  async function switchSide(selector: string) {
    await page.tap("#pause");
    await page.tap("#settings");
    await page.tap(selector);
    await expect(page.locator(selector)).toBeChecked();
    await page.tap("#back");
    await page.tap("#resume");
  }
  await page.goto(url);
  await page.tap("#settings");
  await expect(page.locator("#stickFloating")).toBeChecked();
  await expect(page.locator("#shake")).not.toBeChecked();
  await page.tap("#stickRight");
  await page.tap("#back");
  await page.tap("#play");
  await checkLayout("right");
  await switchSide("#stickLeft");
  await checkLayout("left");
  await page.reload();
  await page.tap("#continue");
  await checkLayout("left");
  await page.setViewportSize({ width: 844, height: 390 });
  await expect(page.locator("#world canvas")).toHaveAttribute("width", "844");
  await checkLayout("left");
  await switchSide("#stickRight");
  await checkLayout("right");
  await page.setViewportSize({ width: 568, height: 320 });
  await expect(page.locator("#world canvas")).toHaveAttribute("width", "568");
  await checkLayout("right");
  await page.close();
});

test("Arcane Forge crafts powers, saves them, and launches Granny Lodge on mobile", async ({
  browser,
}) => {
  const page = await browser.newPage({
    hasTouch: true,
    isMobile: true,
    viewport: { width: 390, height: 844 },
  });
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(url);
  await page.tap("#play");
  await page.tap("#forge");
  for (const id of [11, 12, 13, 14, 15, 16, 10]) {
    await page.tap("#power" + id);
    await expect(page.locator("#power" + id)).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  }
  await page.tap("#power13");
  await page.tap("#temper");
  await page.setViewportSize({ width: 844, height: 390 });
  await page.tap("#power16");
  await page.tap("#temper");
  await page.tap("#forgeReturn");
  await expect(page.locator("#start")).toBeVisible();
  await page.reload();
  await page.tap("#continue");
  await page.tap("#tower7");
  await page.touchscreen.tap(542, 151);
  await page.tap("#build");
  await page.tap("#start");
  await expect(page.locator("#cd3")).toBeVisible();
  await page.waitForTimeout(3200);
  await page.tap("#pause");
  const g = Game.load(await page.evaluate(() => localStorage.run));
  expect(g.forge.ranks).toEqual([1, 0, 0, 1, 1, 0, 1]);
  expect(g.towers[0].k).toBe(7);
  expect(errors).toEqual([]);
  await page.close();
});

test("Arcane Forge exits keep a zero-ember run intact on small phones", async ({
  browser,
}) => {
  const page = await browser.newPage({
    hasTouch: true,
    isMobile: true,
    viewport: { width: 360, height: 640 },
  });
  const game = new Game();
  game.forge.ranks[1] = 1;
  await page.addInitScript((run) => (localStorage.run = run), game.save());
  await page.goto(url);
  for (const id of ["continue", "forge", "power11", "temper", "temper"])
    await page.tap("#" + id);
  await expect(page.locator("#forgeReturn")).toBeInViewport({ ratio: 1 });
  await page.tap("#power15");
  await expect(page.locator(".workshop strong")).toContainText("0 embers");
  await expect(page.locator("#forgeReturn")).toBeInViewport({ ratio: 1 });
  await page.tap("#forgeReturn");
  await expect(page.locator("#start")).toBeVisible();
  await page.tap("#forge");
  await page.setViewportSize({ width: 568, height: 320 });
  const close = page.getByRole("button", { name: "Close Arcane Forge" });
  await expect(close).toBeInViewport({ ratio: 1 });
  await close.tap();
  await expect(page.locator("#start")).toBeVisible();
  await page.tap("#forge");
  await page.tap("#resume img");
  await expect(page.locator("#start")).toBeVisible();
  const saved = Game.load(await page.evaluate(() => localStorage.run));
  expect(saved.forge.embers).toBe(0);
  expect(saved.forge.ranks).toEqual([1, 3, 0, 0, 1, 0, 0]);
  await page.close();
});

test("touch play and in-page continue work with storage blocked", async ({
  browser,
}) => {
  const page = await browser.newPage({
    hasTouch: true,
    isMobile: true,
    viewport: { width: 390, height: 844 },
  });
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.addInitScript(() => {
    Object.defineProperty(window, "localStorage", {
      get() {
        throw new DOMException("Storage unavailable", "SecurityError");
      },
    });
  });
  await page.goto(url);
  await expect(page.locator(".menu")).toContainText("Progress lasts");
  for (const id of ["play", "start", "pause", "menu", "continue"])
    await page.tap("#" + id);
  await expect(page.locator("#wave")).toContainText("left");
  expect(errors).toEqual([]);
  await page.close();
});

test("Tower Range lets a phone try both new dock slots without changing the campaign", async ({
  browser,
}) => {
  const page = await browser.newPage({
    isMobile: true,
    hasTouch: true,
    viewport: { width: 390, height: 844 },
  });
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const run = new Game(932).save();
  await page.addInitScript((saved) => (localStorage.run = saved), run);
  await page.goto(url + "/?arsenal");
  await expect(page.locator("#tip")).toContainText("Tower Range");
  for (const [k, title] of [
    [8, "Gloop"],
    [9, "Sunfall"],
    [17, "Ripper"],
    [18, "Prism"],
  ] as const) {
    await page.tap("#tower" + k);
    await expect(page.locator(".info")).toContainText(title);
  }
  await page.touchscreen.tap(103, 378);
  await page.tap("#build");
  const view = new Perspective();
  view.follow(390, 844, 0, 176);
  const world = view.unproject(103, 378)!;
  const top = view.project(world.x, world.y, 30);
  await page.touchscreen.tap(top.x, top.y);
  for (let l = 2; l <= 5; l++) {
    await page.tap("#up");
    await expect(page.locator(".info")).toContainText("Lv " + l + " / 5");
  }
  await expect(page.locator("#up")).toHaveCount(0);
  await page.tap("#cancel");
  await page.tap("#start");
  await page.waitForTimeout(2200);
  await page.tap("#pause");
  await page.tap("#menu");
  expect(await page.evaluate(() => localStorage.run)).toBe(run);
  await page.tap("#continue");
  await expect(page.locator("#wave")).toContainText("Wave 1");
  expect(errors).toEqual([]);
  await page.close();
});
