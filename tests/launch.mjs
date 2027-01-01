import { chromium, firefox, webkit } from "playwright-core";
import { cp, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { tmpdir } from "node:os";

export async function launch(engine) {
  if (engine === "chrome") return chromium.launch({ channel: "chrome" });
  if (engine === "webkit") return webkit.launch();
  if (engine !== "firefox") throw new Error("Unknown test browser");
  if (process.platform !== "darwin") return firefox.launch();

  // Keep the macOS test bundle and its app-data identity separate from a
  // personal Firefox install. See microsoft/playwright#42768.
  const dir = await mkdtemp(resolve(tmpdir(), "portfolio-firefox-"));
  const app = resolve(dir, "Nightly.app");
  const resources = resolve(app, "Contents/Resources");
  const config = resolve(resources, "browser/application.ini");
  const cleanup = () => rm(dir, { recursive: true, force: true });
  try {
    await cp(resolve(firefox.executablePath(), "../../.."), app, {
      recursive: true,
    });
    const ini = await readFile(resolve(resources, "application.ini"), "utf8");
    await writeFile(
      config,
      ini
        .replace(/^Name=Firefox$/m, "Name=PortfolioPlaywright")
        .replace(/^Vendor=Mozilla$/m, "Vendor=LocalTests")
        .replace(/^EnableProfileMigrator=1$/m, "EnableProfileMigrator=0"),
    );
    const browser = await firefox.launch({
      executablePath: resolve(app, "Contents/MacOS/firefox"),
      env: { ...process.env, XUL_APP_FILE: config },
    });
    browser.once("disconnected", cleanup);
    return browser;
  } catch (error) {
    await cleanup();
    throw error;
  }
}
