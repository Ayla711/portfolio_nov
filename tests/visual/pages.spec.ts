import { existsSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { expect, test, type ViewportSize } from "@playwright/test";
import { freeze, settle, steadyScreenshot } from "./steady-page";
import type { Capture } from "./summary-reporter";

/*
 * Visual regression check. Takes a full-page screenshot of every built page at
 * a set of viewport widths and passes only if it is identical to the baseline
 * kept in tmp/visual/. It also measures whether each page is wider than the
 * viewport; summary-reporter.ts turns both results into a short list.
 */

/** A width set; each is a project in playwright.config.ts. */
type WidthSet = "regular" | "dense";

// A phone, a tablet and a laptop, plus widths on both sides of 608, 960 and
// 1184px (38, 60 and 74rem), where the main layout changes.
const REGULAR_WIDTHS = [360, 600, 620, 768, 950, 970, 1180, 1200, 1440];
// Closely spaced widths, for changes that move a breakpoint or a
// container-query threshold, which the regular widths can step over.
const DENSE = { from: 330, to: 1450, step: 20 };
// The three breakpoints (608, 960 and 1184px) and the two window widths where
// the article of a PDF page crosses its container-query thresholds (576 and
// 896px, see src/styles/pdf/shared.css). The 20px grid hits none of them. The
// homepage's container queries switch at other widths; the grid falls on both
// sides of those.
const LAYOUT_SWITCH_WIDTHS = [576, 608, 896, 960, 1184];
const DENSE_WIDTHS = [
  ...Array.from(
    { length: (DENSE.to - DENSE.from) / DENSE.step + 1 },
    (_, index) => DENSE.from + index * DENSE.step,
  ),
  ...LAYOUT_SWITCH_WIDTHS,
];
// A laptop's window height. Only the short homepage window below differs.
const WINDOW_HEIGHT = 900;
// At 38rem (608px) of window height or less the homepage profile rail stops
// being sticky; it is the only media query on height. Sticky and static look
// the same until the page scrolls, so this window is captured one screen down.
const SHORT_HOME = { width: 1440, height: 560 };
// How many loads a baseline gets to produce two alike. Stray renders are a few
// in a thousand, so the second load nearly always matches the first.
const MAX_LOADS = 5;

/** Routes of every page in the build, e.g. "/", "/404.html", "/project/x/". */
function builtRoutes(): string[] {
  const dist = fileURLToPath(new URL("../../dist", import.meta.url));
  if (!existsSync(dist)) {
    throw new Error(
      "dist/ is missing. Use the `visual` npm scripts, which build the site first.",
    );
  }
  const routes = readdirSync(dist, { recursive: true, encoding: "utf8" })
    .filter((file) => file.endsWith(".html"))
    .map(
      (file) =>
        "/" + file.replaceAll("\\", "/").replace(/(^|\/)index\.html$/, "$1"),
    )
    .sort();
  if (!routes.length) throw new Error("dist/ contains no pages.");
  return routes;
}

/**
 * "/" becomes "home", "/project/phagex/" becomes "project-phagex". Anything
 * but letters and digits turns into a hyphen, as Playwright does to the file
 * names it writes.
 */
function slug(route: string): string {
  const name = route.replace(/\.html$/, "").replace(/^\/|\/$/g, "");
  return name.replace(/[^a-z0-9]+/gi, "-") || "home";
}

// Every screenshot declared below: its file name and the sets it belongs to.
const declared = new Map<string, WidthSet[]>();

/**
 * Declares the test for one page at one window size. `scrolled` captures what
 * the window shows one screen down instead of the whole page.
 */
function screenshotTest(
  route: string,
  viewport: ViewportSize,
  sets: WidthSet[],
  { scrolled = false } = {},
) {
  const size =
    viewport.height === WINDOW_HEIGHT
      ? `${viewport.width}`
      : `${viewport.width}x${viewport.height}`;
  const name = `${slug(route)}-${size}.png`;
  if (declared.has(name)) throw new Error(`Two pages would share ${name}.`);
  declared.set(name, sets);
  const title = `${route} at ${size}px${scrolled ? ", one screen down" : ""}`;
  const tag = sets.map((set) => `@${set}`);

  test(title, { tag }, async ({ page }, info) => {
    const recording = info.config.updateSnapshots === "all";
    const baseline = info.snapshotPath(name);
    const capture: Capture = {
      route,
      size,
      verdict: "no baseline",
      setSize: [...declared.values()].filter((declaredSets) =>
        declaredSets.some((set) => set === info.project.name),
      ).length,
    };
    const report = () =>
      info.attach("capture", {
        contentType: "application/json",
        body: JSON.stringify(capture),
      });
    // Without a baseline there is nothing to learn from loading the page.
    if (!recording && !existsSync(baseline)) {
      await report();
      throw new Error(
        "No baseline. Record one with `npm run visual:baseline`.",
      );
    }

    // Errors thrown from timer callbacks are not seen here: the fixed clock
    // runs those callbacks itself.
    const uncaught: string[] = [];
    page.on("pageerror", (error) => uncaught.push(error.message));
    await page.setViewportSize(viewport);
    await freeze(page);

    const screenshot = async () => {
      const response = await page.goto(route);
      // The preview server answers a route it does not have with the 404 page.
      expect(response?.status(), `status of ${route}`).toBe(200);
      await settle(page);
      if (scrolled) {
        await page.evaluate(
          (top) => window.scrollTo({ top, behavior: "instant" }),
          viewport.height,
        );
      }
      return steadyScreenshot(page, {
        fullPage: !scrolled,
        animations: "disabled",
      });
    };
    let actual = await screenshot();

    if (recording) {
      // A few loads in a thousand draw something a shade off: the video page's
      // blended grain texture by 2 levels out of 255, three edge pixels of an
      // icon on the homepage. A baseline must not be one of those, so it is
      // what two loads in a row agree on.
      for (let load = 2; ; load += 1) {
        const again = await screenshot();
        if (again.equals(actual)) break;
        if (load === MAX_LOADS) {
          throw new Error(`No two of ${load} loads in a row rendered alike.`);
        }
        actual = again;
      }
    }

    // The verdict is whether the screenshot and the baseline are the same,
    // byte for byte. Playwright's comparison is used for what it writes: the
    // baseline in a recording run, otherwise the expected, actual and diff
    // images for the report. Its own verdict lets through differences in
    // pixels it takes for anti-aliasing.
    const expected = existsSync(baseline) ? readFileSync(baseline) : undefined;
    if (expected?.equals(actual)) {
      capture.verdict = "identical";
    } else {
      expect.soft(actual).toMatchSnapshot(name);
      if (recording) {
        capture.verdict = "identical";
      } else {
        capture.verdict = "different";
        if (!info.errors.length) {
          // Playwright saw only anti-aliasing and drew nothing. Under these
          // names its report still shows the two images side by side.
          const stem = name.replace(/\.png$/, "");
          await info.attach(`${stem}-expected.png`, { path: baseline });
          await info.attach(`${stem}-actual.png`, {
            body: actual,
            contentType: "image/png",
          });
        }
      }
    }

    capture.overflow = await page.evaluate(() => {
      const { scrollWidth, clientWidth } = document.documentElement;
      return Math.max(0, scrollWidth - clientWidth);
    });
    await report();
    expect.soft(uncaught, "uncaught errors in the page").toEqual([]);
    expect(capture.verdict, `${name} against the baseline`).toBe("identical");
  });
}

// The two width sets share 768, 950 and 970; a shared width is one test in both.
for (const route of builtRoutes()) {
  for (const width of new Set([...REGULAR_WIDTHS, ...DENSE_WIDTHS])) {
    screenshotTest(route, { width, height: WINDOW_HEIGHT }, [
      ...(REGULAR_WIDTHS.includes(width) ? (["regular"] as const) : []),
      ...(DENSE_WIDTHS.includes(width) ? (["dense"] as const) : []),
    ]);
  }
}
screenshotTest("/", SHORT_HOME, ["regular", "dense"], { scrolled: true });

// A page that drops out of the build takes its tests with it, and would
// otherwise go unnoticed.
test(
  "every baseline screenshot still has a page",
  { tag: ["@regular", "@dense"] },
  async ({}, info) => {
    // Playwright adjusts some characters in a file name; ask it for the result.
    const expected = [...declared]
      .filter(([, sets]) => sets.some((set) => set === info.project.name))
      .map(([name]) => basename(info.snapshotPath(name)));
    const folder = dirname(info.snapshotPath("any.png"));
    const stale = existsSync(folder)
      ? readdirSync(folder).filter(
          (file) => file.endsWith(".png") && !expected.includes(file),
        )
      : [];
    if (info.config.updateSnapshots === "all") {
      for (const file of stale) rmSync(join(folder, file));
    } else {
      expect(stale, "baseline screenshots without a page").toEqual([]);
    }
  },
);
