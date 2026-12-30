import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import test from "node:test";
import matter from "gray-matter";

const home = await readFile(
  new URL("../dist/index.html", import.meta.url),
  "utf8",
);
const canonical = home.match(
  /<link\b[^>]*rel="canonical"[^>]*href="([^"]+)"/,
)?.[1];
assert.ok(canonical, "A canonical home URL must be present");
const base = new URL(canonical).pathname;
const sections = [
  ["about-me", "About Me"],
  ["projects", "Projects"],
  ["others", "Others"],
] as const;
const sourceDirectory = new URL("../src/content/projects/", import.meta.url);
const projects = (await Promise.all(
  (await readdir(sourceDirectory))
    .filter((name) => name.endsWith(".mdx"))
    .map(async (name) => ({
      id: name.replace(/\.mdx$/, ""),
      ...matter(await readFile(new URL(name, sourceDirectory), "utf8")).data,
    })),
)) as Array<{
  id: string;
  status: string;
  featuredOrder?: number;
  detailPage: boolean;
  caseStudyType?: string;
  homeSection?: "projects" | "others";
}>;
const featured = projects
  .filter(
    (project) =>
      project.status === "published" && project.featuredOrder !== undefined,
  )
  .sort((a, b) => a.featuredOrder! - b.featuredOrder!);

function primaryNavigation(html: string) {
  const nav = html.match(
    /<nav\b[^>]*aria-label="Primary navigation"[^>]*>[\s\S]*?<\/nav>/,
  )?.[0];
  assert.ok(nav, "A shared primary navigation must be rendered");
  return [...nav.matchAll(/<a\b[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/g)].map(
    (link) => ({
      href: link[1],
      label: link[2].replace(/<[^>]+>/g, "").trim(),
    }),
  );
}

test("top navigation has the three current homepage destinations without Education", () => {
  assert.deepEqual(
    primaryNavigation(home),
    sections.map(([id, label]) => ({ href: base + "#" + id, label })),
  );
  for (const [id] of sections)
    assert.match(home, new RegExp('<section\\b[^>]*id="' + id + '"'));
  assert.doesNotMatch(
    home,
    /\bid="education(?:-title)?"|href="[^"]*#education"/,
  );
});

test("the profile control belongs to the sidebar, outside the primary navigation", () => {
  const rail = home.match(
    /<aside\b[^>]*id="profile"[^>]*>[\s\S]*?<\/aside>/,
  )?.[0];
  assert.ok(rail);
  assert.match(
    rail,
    /<button\b[^>]*class="profile-toggle"[^>]*aria-controls="profile"[^>]*aria-expanded="true"[^>]*hidden/,
  );
  assert.equal(home.match(/class="profile-toggle"/g)?.length, 1);
});

test("identity uses a portrait and exact name instead of the oversized career heading", () => {
  const rail = home.match(/<aside\b[^>]*>[\s\S]*?<\/aside>/)?.[0];
  assert.ok(rail);
  const heading = rail.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/)?.[1];
  assert.ok(heading);
  assert.equal(
    heading
      .replace(/<[^>]+>/g, "")
      .replace(/\s+/g, " ")
      .trim(),
    "Yuanqian (Ayla) Liu",
  );
  assert.match(rail, /<img\b[^>]*alt="Yuanqian \(Ayla\) Liu(?: [^"]+)?"/);
  assert.match(rail, /<img\b[^>]*src="[^"]*\/headshot\.[^"]+"/);
  assert.doesNotMatch(rail, /\/ayla\./);
  assert.doesNotMatch(rail, /UX Designer|&amp; Design Engineer/);
  assert.match(
    rail,
    /<a\b[^>]*title="Resume"[^>]*href="https:[^"]+"[^>]*target="_blank"[^>]*>(?:(?!<\/a>)[\s\S])*<span[^>]*>Resume</,
  );
  assert.match(rail, /href="https:\/\/www\.linkedin\.com\/in\//);
  assert.match(rail, /href="https:\/\/github\.com\/Ayla711"/);
  assert.match(rail, /href="mailto:/);
});

test("the introduction highlights UX and development while education stays in the sidebar", () => {
  const intro = home.match(
    /<section\b[^>]*id="about-me"[^>]*>[\s\S]*?<\/section>/,
  )?.[0];
  assert.ok(intro);
  const copy = intro.replace(/<[^>]+>/g, "").replace(/\s+/g, " ");
  assert.match(copy, /I focus on UX design and full-stack development\./);
  assert.doesNotMatch(copy, /\bHCI\b/);
  assert.match(
    intro,
    /<a\b[^>]*class="availability"[^>]*href="#contact"[^>]*>\s*<span[^>]*>Open to Work</,
  );
  const withoutContact = intro.replace(
    /<a\b[^>]*class="availability"[^>]*>[\s\S]*?<\/a>/,
    "",
  );
  // The one drawing allowed here is the name loop: the wordmark morphing into the cat signature.
  const withoutNameLoop = withoutContact.replace(
    /<svg\b[^>]*class="name-morph"[^>]*>[\s\S]*?<\/svg>/,
    "",
  );
  assert.notEqual(withoutNameLoop, withoutContact);
  assert.match(copy, /Hi, I’m Ayla\./);
  const visibleIntro = withoutNameLoop.replace(
    /<span\b[^>]*class="visually-hidden"[^>]*>[\s\S]*?<\/span>/g,
    "",
  );
  assert.match(visibleIntro, /Hi, I’m/, "Only the animated name may be hidden");
  assert.doesNotMatch(
    withoutNameLoop,
    /<svg\b/,
    "Keep the greeting and background free of other decorative icons",
  );
  const sidebar = home.match(/<aside\b[^>]*>[\s\S]*?<\/aside>/)?.[0];
  assert.ok(sidebar);
  assert.match(sidebar, /HCI &amp; Information Science/);
});

test("the intro has one looping Ayla signature with a pause control", () => {
  const intro = home.match(
    /<section\b[^>]*id="about-me"[^>]*>[\s\S]*?<\/section>/,
  )?.[0];
  assert.ok(intro);
  assert.equal(home.match(/class="name-morph"/g)?.length, 1);
  assert.ok(/<animate\b[^>]*dur="8s"[^>]*repeatCount="indefinite"/.test(intro));
  assert.ok(/<button\b[^>]*aria-label="Pause Ayla animation"/.test(intro));
});

test("the static cat sits between education and the profile links", () => {
  const rail = home.match(/<aside\b[^>]*>[\s\S]*?<\/aside>/)?.[0];
  assert.ok(rail);
  const signature = rail.match(/<img\b[^>]*\/ayla-signature\.[^>]*>/g);
  assert.equal(signature?.length, 1, "Show the original cat exactly once");
  assert.match(signature[0], /\salt(?:="")?(?=\s|>)/);
  const position = rail.indexOf(signature[0]);
  assert.ok(position > rail.indexOf("</p>"));
  assert.ok(position < rail.indexOf('<nav class="profile-links"'));
  assert.doesNotMatch(rail, /name-morph/);
});

test("contact links have decorative leading icons without replacing their labels", () => {
  const nav = home.match(
    /<nav\b[^>]*aria-label="Resume and contact"[^>]*>[\s\S]*?<\/nav>/,
  )?.[0];
  assert.ok(nav);
  const links = [...nav.matchAll(/<a\b[^>]*>([\s\S]*?)<\/a>/g)];
  assert.equal(links.length, 4);
  for (const [index, label] of [
    "Resume",
    "LinkedIn",
    "GitHub",
    "Email",
  ].entries()) {
    const content = links[index][1];
    assert.match(content, /^\s*<svg\b/);
    const icon = content.match(/<svg\b[^>]*>/)?.[0];
    assert.ok(icon);
    assert.match(icon, /aria-hidden="true"/);
    assert.match(icon, /focusable="false"/);
    assert.equal(
      content
        .replace(/<svg\b[\s\S]*?<\/svg>/, "")
        .replace(/<[^>]+>/g, "")
        .replace(/↗/g, "")
        .trim(),
      label,
    );
  }
});

test("about precedes projects and legacy anchors remain available exactly once", () => {
  const positions = sections.map(([id]) => home.indexOf('id="' + id + '"'));
  assert.ok(
    positions.every(
      (position, index) => index === 0 || position > positions[index - 1],
    ),
  );
  for (const id of ["about", "work", ...sections.map(([id]) => id)]) {
    assert.equal(
      [...home.matchAll(new RegExp('\\bid="' + id + '"', "g"))].length,
      1,
      id,
    );
  }
  const about = home.match(
    /<section\b[^>]*id="about-me"[^>]*>[\s\S]*?<\/section>/,
  )?.[0];
  assert.ok(about);
  assert.match(about, /aria-labelledby="about-title"/);
  assert.match(
    about,
    /<h2\b[^>]*id="about-title"[^>]*class="visually-hidden"[^>]*>About Me<\/h2>/,
    "The introduction keeps an accessible section heading without a visible title",
  );
  assert.doesNotMatch(about, /<img\b/);
  assert.ok(about.includes('id="about"'));
});

test("the personal mark is a base-aware favicon on every page, not a sidebar decoration", async () => {
  const rail = home.match(/<aside\b[^>]*>[\s\S]*?<\/aside>/)?.[0];
  assert.ok(rail);
  assert.doesNotMatch(rail, /images\/personal-mark\./);

  const pages = [
    "index.html",
    "404.html",
    ...projects
      .filter((project) => project.status === "published" && project.detailPage)
      .map((project) => `project/${project.id}/index.html`),
  ];
  for (const page of pages) {
    const html = await readFile(
      new URL(`../dist/${page}`, import.meta.url),
      "utf8",
    );
    const head = html.match(/<head>[\s\S]*?<\/head>/)?.[0];
    assert.ok(head);
    const icons = [...head.matchAll(/<link\b[^>]*rel="icon"[^>]*>/g)];
    assert.equal(icons.length, 1, `${page} must declare one site icon`);
    const href = icons[0][0].match(/href="([^"]+)"/)?.[1];
    assert.ok(href, `${page} favicon must have a URL`);
    assert.ok(
      href.startsWith(base),
      `${page} favicon must respect the site base`,
    );
    const path = href.slice(base.length);
    assert.match(path, /^images\/personal-mark\.(svg|png)\?v=[a-f0-9]+$/);
    const asset = path.split("?")[0];
    assert.deepEqual(
      await readFile(new URL(`../dist/${asset}`, import.meta.url)),
      await readFile(new URL(`../public/${asset}`, import.meta.url)),
      "The favicon must reuse the supplied personal mark",
    );
  }
});

test("the project grid retains every featured project with a single image and valid detail link", () => {
  assert.match(home, /class="project-grid"/);
  const cards = [
    ...home.matchAll(
      /<article\b[^>]*data-project-card[^>]*>[\s\S]*?<\/article>/g,
    ),
  ].map((match) => match[0]);
  assert.equal(cards.length, featured.length);
  assert.deepEqual(
    cards.map((card) => card.match(/data-project-id="([^"]+)"/)?.[1]),
    featured.map((project) => project.id),
  );
  cards.forEach((card, index) => {
    assert.equal([...card.matchAll(/<img\b/g)].length, 1);
    assert.match(card, /<h3\b/);
    assert.doesNotMatch(
      card,
      /Challenge|My contribution|Outcome|<video\b|<iframe\b|<dl\b/,
    );
    if (featured[index].detailPage)
      assert.ok(
        card.includes('href="' + base + "project/" + featured[index].id + '/"'),
      );
  });
});

test("Others lists its five projects in the chosen order, none of them among the four selected projects", async () => {
  const others = home.match(
    /<section\b[^>]*id="others"[^>]*>[\s\S]*?<\/section>/,
  )?.[0];
  const selected = home.match(
    /<section\b[^>]*id="projects"[^>]*>[\s\S]*?<\/section>/,
  )?.[0];
  assert.ok(others);
  assert.ok(selected);
  // Transport controls precede the filmstrip and position buttons follow it.
  assert.match(others, /class="project-rail"[^>]*tabindex="0"/);
  assert.match(
    others,
    /<div[^>]*data-rail-controls[\s\S]*?<\/header>[\s\S]*?id="others-rail"[\s\S]*?<div[^>]*data-rail-dots/,
  );
  assert.doesNotMatch(others.split("</header>")[0], /data-rail-dots/);
  assert.match(
    others,
    /<button[^>]*data-rail-playback[^>]*aria-label="Pause autoplay"[^>]*aria-controls="others-rail"/,
  );
  assert.doesNotMatch(others, /data-rail-step/);
  assert.doesNotMatch(others, /Draft section|Content to be added/);
  assert.deepEqual(
    [...others.matchAll(/data-project-id="([^"]+)"/g)].map((match) => match[1]),
    // newest first, except that Tutela comes before the Dec 2025 essay
    [
      "evolution-of-commemoration",
      "tutela",
      "following-to-discovery",
      "linggou-edubot",
      "where-is-my-body",
    ],
  );
  assert.equal([...selected.matchAll(/data-project-card\b/g)].length, 4);
  assert.doesNotMatch(
    selected,
    /tutela|following-to-discovery|evolution-of-commemoration|where-is-my-body|linggou-edubot/,
  );
  for (const id of [
    "tutela",
    "following-to-discovery",
    "evolution-of-commemoration",
    "where-is-my-body",
  ]) {
    assert.ok(others.includes(`href="${base}project/${id}/"`));
  }
  // LingGou EduBot has no detail page: its card opens the PDF on Google Drive.
  assert.doesNotMatch(others, /href="[^"]*project\/linggou-edubot\/"/);
  const linggou = others.match(
    /<a\b[^>]*href="https:\/\/drive\.google\.com\/[^"]+"[^>]*aria-labelledby="project-title-linggou-edubot"[^>]*>/,
  )?.[0];
  assert.ok(linggou, "LingGou EduBot must link to its Google Drive PDF");
  assert.match(linggou, /target="_blank"/);
  assert.match(linggou, /rel="noopener"/);
  const built = await readdir(new URL("../dist/project/", import.meta.url));
  assert.ok(!built.includes("linggou-edubot"));
  assert.ok(!built.includes("reading-pensieve"));
});

test("film frames and playback controls only appear in Others", () => {
  const others = home.match(
    /<section\b[^>]*id="others"[^>]*>[\s\S]*?<\/section>/,
  )?.[0];
  assert.ok(others);
  const captions = [
    ...others.matchAll(
      /<div\b[^>]*class="project-card-film-code"[^>]*>\s*<span[^>]*>(\d+)<\/span>\s*<span[^>]*>(\d{4})<\/span>/g,
    ),
  ];
  const projectsInRail = featured.filter(
    (project) => project.homeSection === "others",
  );
  assert.equal(captions.length, projectsInRail.length);
  assert.equal(
    [...home.matchAll(/class="project-card-cover project-card-cover--film"/g)]
      .length,
    captions.length,
  );
  for (const [i, caption] of captions.entries())
    assert.equal(caption[1], String(i + 1).padStart(2, "0"));
  for (const direction of ["Previous", "Next"])
    assert.ok(others.includes('aria-label="' + direction + ' frame"'));
});

test("a separate contact footer follows the filmstrip and shows the local clock", () => {
  const footer = home.match(
    /<footer class="site-footer"[^>]*>[\s\S]+?<\/footer>/,
  )?.[0];
  assert.ok(footer);
  assert.ok(home.indexOf(footer) > home.indexOf('id="others-rail"'));
  const contact = footer.match(
    /<a\b[^>]*class="site-footer-cta"[^>]*id="contact"[^>]*href="mailto:([^"]+)"[^>]*>([\s\S]*?)<\/a>/,
  );
  assert.ok(contact);
  assert.match(contact[2], /Say hello/);
  const email = footer.match(
    /<span[^>]*id="contact-email"[^>]*>([^<]+)<\/span>/,
  );
  assert.equal(email?.[1], contact[1]);
  assert.match(footer, /<button[^>]*data-copy-email/);
  assert.match(footer, /<svg[^>]*data-clock-face/);
  assert.match(footer, /data-time-zone="America\/Detroit"/);
  assert.match(footer, /<span[^>]*data-footer-status/);
});

test("the film shows its local cover and play control before loading YouTube", async () => {
  const html = await readFile(
    new URL("../dist/project/where-is-my-body/index.html", import.meta.url),
    "utf8",
  );
  assert.equal([...html.matchAll(/<iframe\b/g)].length, 0);
  const playButton = html.match(
    /<button\b[^>]*aria-label="Play Where Is My Body\?"[^>]*>[\s\S]*?<\/button>/,
  )?.[0];
  assert.ok(playButton, "The cover must offer an accessible play control");
  assert.match(playButton, /<img\b[^>]*src="[^\"]+"/);
  const poster = playButton.match(/<img\b[^>]*src="([^\"]+)"/)?.[1];
  assert.ok(
    poster?.startsWith(base),
    "The poster must be a local, base-aware asset",
  );
  assert.match(playButton, /alt="Title card for Where Is My Body\?/);
  assert.match(
    html,
    /data-src="https:\/\/www.youtube-nocookie.com\/embed\/uyxzaYrkF1g\?rel=0"/,
  );
  assert.match(html, /<h1\b[^>]*>Where Is My Body\?<\/h1>/);
  assert.ok(html.includes(`href="${base}#others"`));
  assert.ok(
    html.includes('href="https://www.youtube.com/watch?v=uyxzaYrkF1g"'),
  );
  assert.doesNotMatch(
    html,
    /Case study chapters|id="overview"|case-content|project-facts|Thanks for passing by/,
  );
  assert.doesNotMatch(html, /[?&]autoplay=1/);
});

test("coursework detail pages keep Overview then the original assignment with all figures and references", async () => {
  for (const id of ["following-to-discovery", "evolution-of-commemoration"]) {
    const html = await readFile(
      new URL(`../dist/project/${id}/index.html`, import.meta.url),
      "utf8",
    );
    assert.match(html, /Coursework/);
    const chapterNav = html.match(
      /<nav\b[^>]*aria-label="Case study chapters"[^>]*>[\s\S]*?<\/nav>/,
    )?.[0];
    assert.ok(chapterNav);
    assert.deepEqual(
      [...chapterNav.matchAll(/href="([^"]+)"/g)].map((match) => match[1]),
      ["#overview", "#original"],
    );
    assert.ok(html.indexOf('id="original"') > html.indexOf('id="overview"'));
    const original = html.match(
      /<section\b[^>]*id="original"[^>]*>[\s\S]*?<\/section>/,
    )?.[0];
    assert.ok(original);
    assert.equal(
      [...original.matchAll(/<img\b/g)].length,
      id === "following-to-discovery" ? 2 : 19,
    );
    assert.match(
      original,
      id === "following-to-discovery"
        ? /The Shift from Following to Discovery/
        : /Discussion and Interpretation/,
    );
    assert.match(original, /Reference(?: List|s)/);
    assert.doesNotMatch(html, /14335905|<a[^>]*>Prototype<\/a>/);
    assert.ok(html.includes(`href="${base}#others"`));
    const bar = html.match(
      /<nav\b[^>]*aria-label="Project navigation"[^>]*>[\s\S]*?<\/nav>/,
    )?.[0];
    assert.ok(bar?.includes(`href="${base}#others"`));
    assert.match(html, /Back to others/);
  }
});

test("case footers link directly to adjacent work, the original section and contact options", async () => {
  const cases = featured.filter((entry) => entry.detailPage);
  for (const [index, entry] of cases.entries()) {
    const html = await readFile(
      new URL(`../dist/project/${entry.id}/index.html`, import.meta.url),
      "utf8",
    );
    const footer = html.match(
      /<footer class="project-navigation"[^>]*>[\s\S]*?<\/footer>/,
    )?.[0];
    if (entry.caseStudyType === "video") {
      assert.equal(footer, undefined);
      continue;
    }
    assert.ok(footer, entry.id);
    assert.doesNotMatch(footer, /End of case study|Thanks for passing by|<h2/);
    assert.ok(
      footer.includes(`href="${base}#${entry.homeSection ?? "projects"}"`),
    );
    assert.match(footer, /href="mailto:/);
    assert.match(footer, /<a [^>]*href="https:[^"]+"[^>]*>Resume/);
    for (const [rel, neighbor] of [
      ["prev", cases[index - 1]],
      ["next", cases[index + 1]],
    ] as const) {
      const href: string | undefined = footer.match(
        new RegExp(`<a rel="${rel}" href="([^"]+)"`),
      )?.[1];
      assert.equal(
        href,
        neighbor ? `${base}project/${neighbor.id}/` : undefined,
      );
    }
  }
});

test("each existing case retains its route and the shared homepage navigation", async () => {
  for (const project of projects.filter(
    (entry) => entry.status === "published" && entry.detailPage,
  )) {
    const html = await readFile(
      new URL("../dist/project/" + project.id + "/index.html", import.meta.url),
      "utf8",
    );
    assert.deepEqual(
      primaryNavigation(html),
      sections.map(([id, label]) => ({ href: base + "#" + id, label })),
    );
    assert.ok(html.includes('href="' + base + '#projects"'));
    assert.match(html, /id="main-content"/);
  }
});

test("The Reader's Atlas leads Selected Projects and opens its live site", () => {
  const selected = home.match(
    /<section\b[^>]*id="projects"[^>]*>[\s\S]*?<\/section>/,
  )?.[0];
  assert.ok(selected);
  assert.equal(
    selected.match(/data-project-id="([^"]+)"/)?.[1],
    "readers-atlas",
  );
  const card = selected.match(
    /<a\b[^>]*href="https:\/\/ayla711\.github\.io\/readers-atlas\/"[^>]*>[\s\S]*?<\/a>/,
  )?.[0];
  assert.ok(card, "The Reader's Atlas must link to its live site");
  assert.match(card, /target="_blank"/);
  assert.match(card, /Visit site/);
  assert.doesNotMatch(card, /View PDF/);
});
