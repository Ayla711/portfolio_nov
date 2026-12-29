import { fileURLToPath } from "node:url";
import type { FullConfig } from "@playwright/test";
import { preview } from "astro";
import { PREVIEW_ORIGIN } from "../../playwright.config";

/*
 * Serves the built site (dist/) with Astro's preview server for one run of the
 * visual check, then stops it.
 *
 * The server is started through Astro's JavaScript API, in this process. The
 * `astro preview` command can hand the server to a background process (Astro
 * does so when it detects an automated tool running it), which Playwright's
 * `webServer` option reads as a server that exited. Started here, it behaves
 * the same everywhere and reports the port it really bound.
 */
export default async function startPreviewServer(config: FullConfig) {
  // A bare `-u` means "changed" to Playwright: it would overwrite every
  // baseline that differs, from a single load, and report a pass.
  if (!["none", "all"].includes(config.updateSnapshots)) {
    throw new Error(
      "Record a baseline with `npm run visual:baseline` (or :dense); other --update-snapshots modes are not supported.",
    );
  }

  // The same setting the npm scripts give every other Astro command.
  process.env.ASTRO_TELEMETRY_DISABLED ??= "1";

  const port = Number(new URL(PREVIEW_ORIGIN).port);
  const server = await preview({
    root: fileURLToPath(new URL("../../", import.meta.url)),
    server: { port },
    logLevel: "warn",
  });
  // A busy port makes the server move to the next free one. The screenshots
  // would then be of whatever is already answering on the expected port.
  if (server.port !== port) {
    await server.stop();
    throw new Error(
      `Port ${port} is in use, so the preview server could not start on it. Stop the other server and run again.`,
    );
  }
  return () => server.stop();
}
