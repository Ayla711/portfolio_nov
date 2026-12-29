import {
  expect,
  type Page,
  type PageScreenshotOptions,
} from "@playwright/test";
import { PREVIEW_ORIGIN } from "../../playwright.config";

/*
 * Brings a page to a state that renders the same way on every run, so that
 * pages.spec.ts can compare screenshots exactly.
 */

// The homepage footer shows Ann Arbor time and a status line that follows the
// hour. Every run sees 10:00:00 there.
const FROZEN_TIME = new Date("2026-01-15T15:00:00Z");
// How many screenshots a page gets to produce two alike. A settled page needs
// two or three; more than five means something on it keeps moving.
const MAX_SCREENSHOTS = 5;

/*
 * Chromium's full-page capture is not passive. To capture beyond the viewport
 * it sets the viewport to 1x1 for an instant (its workaround for
 * crbug.com/40727379). The page is laid out at that size, its resize handlers
 * may run, and it does not always come back pixel for pixel: left alone, 6 of
 * 320 captures of the unchanged homepage failed to match. The rules below and
 * the steps in settle() remove the causes found. What gets captured is
 * therefore the page after one resize, not its very first paint.
 */
// - Scroll anchoring adjusts scroll offsets when the layout changes at 1x1 and
//   does not always restore them: with it on, 2 of 73 screenshots changed
//   after such a round trip.
// - Nothing is drawn at 1x1, so nothing rendered at that size (an SVG cover's
//   embedded bitmap, for one) carries over into the capture.
const CAPTURE_RULES = `
  html { overflow-anchor: none; }
  @media (max-width: 1px) { html { visibility: hidden; } }
`;
// Keeps the page undrawn until settle() has loaded it.
const HOLD_RULE = "html { visibility: hidden; }";

/**
 * Fixes the time, turns motion off, keeps third-party content out and installs
 * the rules above. Call it before navigating; the page then stays hidden until
 * settle() runs.
 */
export async function freeze(page: Page) {
  await page.clock.setFixedTime(FROZEN_TIME);
  // Turns off the name animation, the Others autoplay and CSS transitions.
  await page.emulateMedia({ reducedMotion: "reduce" });
  // Third-party content (the YouTube embeds) changes with the network. Their
  // frames keep their size and position but stay empty.
  await page.route(
    (url) => url.origin !== PREVIEW_ORIGIN,
    (route) =>
      route.request().resourceType() === "document"
        ? route.fulfill({ contentType: "text/html", body: "" })
        : route.abort(),
  );
  // An init script runs before the document has an element to hold a <style>;
  // an adopted style sheet needs none.
  await page.addInitScript((rules) => {
    const sheet = new CSSStyleSheet();
    sheet.replaceSync(rules);
    document.adoptedStyleSheets = [sheet];
  }, CAPTURE_RULES + HOLD_RULE);
}

/**
 * Loads the fonts and every image, then lets the page be drawn for the first
 * time. Fails the test if an image is broken.
 */
export async function settle(page: Page) {
  const problems = await page.evaluate(async (rules) => {
    // A full-page capture does not scroll, so lazy media would never load.
    const lazy = document.querySelectorAll<
      HTMLImageElement | HTMLIFrameElement
    >("img[loading='lazy'], iframe[loading='lazy']");
    for (const media of lazy) media.loading = "eager";

    const images = [...document.images];
    const loaded = () =>
      Promise.all(
        images.map(async (image) => {
          if (!image.complete) {
            await new Promise((resolve) => {
              image.addEventListener("load", resolve, { once: true });
              image.addEventListener("error", resolve, { once: true });
            });
          }
          // Rejects for a broken image; those are reported below.
          await image.decode().catch(() => undefined);
        }),
      );
    await loaded();
    await document.fonts.ready;

    // At 1x1 every image would pick another srcset candidate and could be
    // captured halfway through the swap. Without srcset, each image stays on
    // the file chosen at the real width.
    const boxes = () =>
      images.map((image) => JSON.stringify(image.getBoundingClientRect()));
    const before = boxes();
    for (const image of images) {
      if (!image.srcset || !image.currentSrc) continue;
      const chosen = image.currentSrc;
      image.removeAttribute("srcset");
      image.removeAttribute("sizes");
      image.src = chosen;
    }
    await loaded();
    const after = boxes();

    // The page is drawn only from here on. The anti-aliased corners of a
    // rounded image frame come out differently when the frame is first drawn
    // before its image is decoded than after: 66 of 240 loads of the video
    // page differed there. With every image decoded first there is one
    // outcome.
    const [captureSheet, ...siteSheets] = document.adoptedStyleSheets;
    captureSheet.replaceSync(rules);

    const source = (image: HTMLImageElement) => image.currentSrc || image.src;
    return {
      broken: images.filter((image) => image.naturalWidth === 0).map(source),
      // Guards the srcset step: it must not change the layout it protects.
      resized: images
        .filter((_, index) => before[index] !== after[index])
        .map(source),
      // freeze() relies on its style sheet being the page's only adopted one.
      siteSheets: siteSheets.length,
    };
  }, CAPTURE_RULES);
  expect(problems.broken, "images that failed to load").toEqual([]);
  expect(problems.resized, "images resized by dropping srcset").toEqual([]);
  expect(problems.siteSheets, "style sheets the page adopts itself").toBe(0);
}

/** A screenshot taken once the page has stopped drawing: two in a row match. */
export async function steadyScreenshot(
  page: Page,
  options: PageScreenshotOptions,
): Promise<Buffer> {
  let previous = await page.screenshot(options);
  for (let retake = 1; retake < MAX_SCREENSHOTS; retake += 1) {
    const current = await page.screenshot(options);
    if (current.equals(previous)) return current;
    previous = current;
  }
  throw new Error(`Still changing after ${MAX_SCREENSHOTS} screenshots.`);
}
