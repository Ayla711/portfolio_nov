# Yuanqian (Ayla) Liu Portfolio

Content-driven Astro portfolio for UX design, design engineering and research work, live at https://yuanqianayla.com/.

Pushing to `main` runs `.github/workflows/deploy.yml`, which builds the site and publishes `dist` to GitHub Pages. The custom domain is set in GitHub (Settings → Pages → Custom domain, with Enforce HTTPS) and DNS; `site` in `astro.config.mjs` must match it.

## Toolchain and commands

Astro + TypeScript, build-time Content Collections, MDX, Astro Assets, minimal vanilla JavaScript. Node 24 (`.nvmrc`); commit `package-lock.json`.

```sh
npm ci
npm run dev   # http://localhost:4321/
npm run ci    # Astro check, content validation, formatting, build, tests
```

Some tests read `dist`, so run the full `npm run ci` on a fresh checkout.

### Visual check

A Playwright script takes a full-page screenshot of every built page at a set of viewport widths and passes only if each one is identical to a recorded baseline. It lists the pages and widths where a change altered how a page looks at rest. Hover and focus states, motion, other browsers and, apart from one homepage shot, scrolled pages are outside what it covers.

```sh
npm run visual:install    # once: download the Chromium build Playwright drives
npm run visual:baseline   # before a change: record the baseline
npm run visual            # after it: compare with the baseline
```

`visual:baseline:dense` and `visual:dense` do the same at 62 widths, every 20px from 330 to 1450 plus the three breakpoints and the two widths where the PDF pages switch between stacked and side-by-side, for changes to breakpoints or container queries. The four capture scripts build the site first. The baseline, the diff images, an HTML report and a list of pages that overflow sideways go to `tmp/visual/`, which is not committed. The check is separate from `npm run ci`.

## Where things live

| What                                              | File                                                                       |
| ------------------------------------------------- | -------------------------------------------------------------------------- |
| Name, About text, portrait                        | `src/data/profile.ts`                                                      |
| Email, LinkedIn, GitHub, Resume URL, footer lines | `src/data/site.ts`                                                         |
| Link-preview (share) image, 1200×630              | `public/images/og.jpg` (path set in `site.ts`)                             |
| Browser-tab icon                                  | `public/images/personal-mark.svg` (or `.png`)                              |
| Projects                                          | `src/content/projects/<id>.mdx`                                            |
| Project images                                    | `src/assets/projects/<id>/`                                                |
| Project field rules                               | `src/content.config.ts`, `scripts/validate-content.ts`                     |
| Homepage                                          | `src/pages/index.astro`; its sections are in `src/components/home/`        |
| Detail pages                                      | `src/pages/project/[id].astro`; its parts are in `src/components/project/` |
| PDF-page styles                                   | `src/styles/pdf/`                                                          |
| Design and technical plans                        | `docs/PORTFOLIO_WEBSITE_PLAN.md`, `docs/TECHNICAL_IMPLEMENTATION_PLAN.md`  |

## Homepage

The left rail shows the circular portrait, name, education, a small static cat signature, and Resume / LinkedIn / GitHub / Email. A button collapses it to the portrait, the short name and the icons. The About Me introduction uses `src/components/home/AylaLoop.astro` for the eight-second Ayla-to-cat animation. Click to pause or resume; reduced motion keeps the name still. The main column continues with **Selected Projects**, **Others**, and a footer (Say hello, the email address with a Copy button, and a live Ann Arbor clock with a status line that follows the hour).

- Section: `homeSection: projects` (default) or `others`. Selected Projects is a two-column grid, one column where space is short. Others is a filmstrip: one row of numbered frames that scrolls sideways by swipe, trackpad, the playback buttons beside the heading or the position buttons under the row. It advances every five seconds, pauses while the mouse or keyboard focus is on it, and does not start by itself when reduced motion is on. Its cards run roughly newest first (Tutela is moved up to second).
- Order: `featuredOrder`, unique across both sections; lower comes first. Remove it to keep a project off the homepage.
- Card text: `title`, `year` and `summary`, plus `role` in Selected Projects. `capabilities` are not on the cards; they show in the header of `coursework`, `design` and `research` pages. Image: `cover` (cropped 16:9) with `coverAlt`.

## Project types

`caseStudyType` picks the detail page:

- `pdf` — rebuilt from the project's PDF (PhageX, EchoBloom, Tutela). Needs `pdfPage` with `rail` (the sticky chapter rail; each stop is a `<section id="…" class="pdf-chapter">` in the MDX body). Its optional `tagline` and `facts` replace the summary and the default facts in the header. `pdfPage.hideHeroMedia: true` drops the hero image or video. Shared and per-project styles live in `src/styles/pdf/` (`shared.css` plus one file per project); see design plan §7.1–7.2.
- `coursework` — past assignments reproduced as written (From Following to Discovery, The Evolution of Commemoration): a `CaseSection` Overview, then `CourseworkContent id="original"` with the original text, figures and references. Keep the original wording; only remove page headers and student IDs. Copy an existing coursework MDX to start one.
- `video` — a minimal page with a click-to-play YouTube player (`heroVideo`); any MDX body text is shown under the title (Where Is My Body?).
- `design` / `research` (default `design`) — five `CaseSection`s, each with a matching `id` and `kind`: overview, insight, decisions, prototype, reflection. `templates/project.mdx` is a starting point.

For a card that opens a link instead of a page, set `detailPage: false` and `externalUrl`. The Reader's Atlas opens its live site (https://ayla711.github.io/readers-atlas/, built from the separate `readers-atlas` repository, so its updates need no change here) and its card reads "Visit site"; The Reading Pensieve and LingGou EduBot open PDFs on Google Drive and read "View PDF".

## Add or edit a project

1. Copy an existing MDX of the same type (or `templates/project.mdx`) into `src/content/projects/`; the filename is the URL (`/project/<id>/`).
2. Put images in `src/assets/projects/<id>/`. To swap an image, replace the file at the same path.
3. Give 3–5 `capabilities`, most important first.
4. Set `status: published` and a `featuredOrder` when ready. To hide a project, set `status: draft` or `archived` and remove `featuredOrder`.
5. Run `npm run ci` and check both the card and the detail page at desktop and phone widths.

## Profile details

- Portrait: replace `src/assets/projects/profile/headshot.png`; adjust `about.portraitAlt` and `about.portraitPosition` in `profile.ts`.
- Resume: change `resumeUrl` in `site.ts` (it updates every Resume link). Use a view-only link shared with "Anyone with the link".
- Local dev image URLs carry a content hash, so replaced images show after a refresh.

## Media rules

- Images go in `src/assets/` so Astro optimizes them (webp, responsive sizes). Prefer webp/jpg over large SVGs with embedded photos.
- YouTube videos load from `youtube-nocookie.com`. On `video` pages (Where Is My Body? `uyxzaYrkF1g`) nothing loads until Play. PhageX's hero video (`rArbDeBju0M`) and the demo in Tutela's MDX (`JR25iHxkywU`) are embedded players with `loading="lazy"`. The first two are set in `heroVideo`.
- Source PDFs and other large originals do not belong in Git.
