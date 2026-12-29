import { defineConfig } from "@playwright/test";

// Visual regression check for the built site; the tests are in tests/visual/.
// Run it through the `visual*` npm scripts, which build the site first.

// Where tests/visual/preview-server.ts serves dist/. Not Astro's default 4321,
// so a running `npm run dev` is never captured by mistake.
export const PREVIEW_ORIGIN = "http://localhost:4399";
// Baselines, results and reports are local working files; tmp/ is git-ignored.
export const OUTPUT_DIR = "tmp/visual";

export default defineConfig({
  testDir: "tests/visual",
  globalSetup: "./tests/visual/preview-server.ts",
  // Each width set keeps its own baseline, so recording one never touches the
  // other.
  snapshotPathTemplate: `${OUTPUT_DIR}/baseline/{projectName}/{arg}{ext}`,
  outputDir: `${OUTPUT_DIR}/results`,
  // A compare run never writes a baseline; the `visual:baseline*` scripts
  // pass `all`. preview-server.ts refuses the modes in between.
  updateSnapshots: "none",
  fullyParallel: true,
  // A screenshot that differs is taken again from a fresh page. A real
  // difference fails every time; a stray render (see pages.spec.ts) is rare
  // enough that three in a row does not happen. The summary names every
  // screenshot that needed a second or third load.
  retries: 2,
  // A test normally takes under 10 seconds. The worst case, five loads of the
  // longest page with five screenshots each, takes about a minute.
  timeout: 120_000,
  reporter: [
    ["list"],
    ["html", { outputFolder: `${OUTPUT_DIR}/report`, open: "never" }],
    ["./tests/visual/summary-reporter.ts"],
  ],
  use: {
    baseURL: PREVIEW_ORIGIN,
    browserName: "chromium",
    deviceScaleFactor: 1,
  },
  expect: {
    // Used only to draw the diff images; pages.spec.ts decides pass or fail.
    toMatchSnapshot: { threshold: 0, maxDiffPixels: 0 },
  },
  // Each screenshot test is tagged with the width sets it belongs to.
  projects: [
    { name: "regular", grep: /@regular/ },
    { name: "dense", grep: /@dense/ },
  ],
});
