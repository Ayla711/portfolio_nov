import { mkdirSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import type {
  FullConfig,
  Reporter,
  TestCase,
  TestResult,
} from "@playwright/test/reporter";
import { OUTPUT_DIR } from "../../playwright.config";

/*
 * Ends a visual-check run with the lists the check exists for: which pages
 * differ from the baseline, at which widths, and which pages are wider than
 * the viewport. The second list is also saved, one file per width set.
 */

const VERDICTS = ["identical", "different", "no baseline"] as const;

/** What pages.spec.ts attaches to each screenshot test. */
export interface Capture {
  route: string;
  /** The viewport width, or "width x height" for the short window. */
  size: string;
  verdict: (typeof VERDICTS)[number];
  /** Pixels by which the page is wider than the viewport; unset if not loaded. */
  overflow?: number;
  /** Screenshots in this width set, to tell a partial run from a full one. */
  setSize: number;
}

function isCapture(value: unknown): value is Capture {
  if (typeof value !== "object" || value === null) return false;
  const { route, size, verdict, overflow, setSize } = value as Record<
    string,
    unknown
  >;
  return (
    typeof route === "string" &&
    typeof size === "string" &&
    VERDICTS.some((known) => known === verdict) &&
    (overflow === undefined || typeof overflow === "number") &&
    typeof setSize === "number"
  );
}

/** How the last attempt at one test ended. */
interface Outcome {
  title: string;
  capture?: Capture;
  passed: boolean;
  retried: boolean;
}

/** One line per page: the route, then its sizes from narrow to wide. */
function byPage(
  captures: Capture[],
  label: (capture: Capture) => string = ({ size }) => size,
): string[] {
  const width = ({ size }: Capture) => Number(size.split("x")[0]);
  const pages = new Map<string, Capture[]>();
  for (const capture of captures) {
    pages.set(capture.route, [...(pages.get(capture.route) ?? []), capture]);
  }
  return [...pages]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(
      ([route, sizes]) =>
        `${route}  ${sizes
          .sort((a, b) => width(a) - width(b))
          .map(label)
          .join(", ")}`,
    );
}

const indent = (lines: string[]) => lines.map((line) => `    ${line}`);

export default class SummaryReporter implements Reporter {
  private recording = false;
  // By width set, then by test title: a retried test keeps its last attempt.
  private outcomes = new Map<string, Map<string, Outcome>>();

  onBegin(config: FullConfig) {
    this.recording = config.updateSnapshots === "all";
  }

  onTestEnd(test: TestCase, result: TestResult) {
    if (result.status === "skipped") return;
    const attached = result.attachments.find(({ name }) => name === "capture");
    const parsed: unknown = attached?.body
      ? JSON.parse(attached.body.toString())
      : undefined;

    const set = test.parent.project()?.name ?? "";
    const outcomes = this.outcomes.get(set) ?? new Map<string, Outcome>();
    this.outcomes.set(set, outcomes);
    outcomes.set(test.title, {
      title: test.title,
      capture: isCapture(parsed) ? parsed : undefined,
      passed: result.status === "passed",
      retried: result.retry > 0,
    });
  }

  onEnd() {
    for (const [set, outcomes] of this.outcomes) {
      const all = [...outcomes.values()];
      const captures = all.flatMap(({ capture }) => capture ?? []);
      const measured = captures.filter(
        ({ overflow }) => overflow !== undefined,
      );
      // A filtered run measures part of the set and must not replace the list.
      const complete = measured.length === captures[0]?.setSize;
      if (complete) this.saveOverflow(set, measured);
      const lines = [
        `Visual check, ${set} widths`,
        ...this.comparison(all, captures),
        ...this.overflow(set, measured, complete),
      ];
      console.log(["", ...lines, ""].join("\n"));
    }
  }

  private comparison(outcomes: Outcome[], captures: Capture[]): string[] {
    const withVerdict = (verdict: Capture["verdict"]) =>
      captures.filter((capture) => capture.verdict === verdict);
    const identical = withVerdict("identical");
    const different = withVerdict("different");
    const withoutBaseline = withVerdict("no baseline");
    // Whatever else failed: a page that would not load, a broken image.
    const failed = outcomes.filter(
      ({ passed, capture }) =>
        !passed && (capture?.verdict ?? "identical") === "identical",
    );
    const retried = outcomes.flatMap(({ passed, retried, capture }) =>
      passed && retried && capture ? capture : [],
    );
    const setSize = captures[0]?.setSize ?? 0;
    const lines: string[] = [];

    if (this.recording) {
      lines.push(
        `  Baseline recorded: ${identical.length} of ${setSize} screenshots. Nothing was compared.`,
      );
    } else {
      const clean =
        different.length +
          withoutBaseline.length +
          failed.length +
          retried.length ===
        0;
      lines.push(
        `  ${identical.length + different.length} of ${setSize} screenshots compared with the baseline.${
          clean && identical.length ? " No differences." : ""
        }`,
      );
    }
    if (different.length) {
      lines.push(
        "  Differs from the baseline (page, then viewport widths):",
        ...indent(byPage(different)),
        "  Expected and actual images, with a diff where Playwright draws one: tmp/visual/report/index.html",
      );
    }
    if (withoutBaseline.length) {
      lines.push(
        `  No baseline for ${withoutBaseline.length} screenshot(s). Record one with the matching visual:baseline script before changing anything.`,
      );
    }
    if (failed.length) {
      lines.push(
        "  Failed for another reason (see the errors above):",
        ...indent(failed.map(({ title }) => title)),
      );
    }
    if (retried.length) {
      lines.push(
        this.recording
          ? "  Recorded only on a second or third attempt:"
          : "  Identical only on a second or third load. The first attempt is in the report; look at these by hand if the change touches them:",
        ...indent(byPage(retried)),
      );
    }
    return lines;
  }

  private overflow(
    set: string,
    measured: Capture[],
    complete: boolean,
  ): string[] {
    const wide = measured.filter(({ overflow = 0 }) => overflow > 0);
    return [
      `  Wider than the viewport: ${wide.length} of ${measured.length} (${
        complete
          ? `${OUTPUT_DIR}/overflow-${set}.md`
          : "partial run, list not saved"
      })`,
      ...indent(
        byPage(wide, ({ size, overflow }) => `${size} (+${overflow}px)`),
      ),
    ];
  }

  private saveOverflow(set: string, measured: Capture[]) {
    const wide = measured.filter(({ overflow = 0 }) => overflow > 0);
    const directory = fileURLToPath(
      new URL(`../../${OUTPUT_DIR}/`, import.meta.url),
    );
    mkdirSync(directory, { recursive: true });
    writeFileSync(
      `${directory}overflow-${set}.md`,
      [
        `# Horizontal overflow, ${set} widths`,
        "",
        `${wide.length} of ${measured.length} page and width combinations are wider than the viewport`,
        "(`document.documentElement.scrollWidth` greater than `clientWidth`).",
        "",
        ...(wide.length
          ? [
              "Page, then each viewport width with its overflow in pixels:",
              "",
              ...byPage(
                wide,
                ({ size, overflow }) => `${size} (+${overflow})`,
              ).map((line) => `- ${line}`),
              "",
            ]
          : []),
      ].join("\n"),
    );
  }
}
