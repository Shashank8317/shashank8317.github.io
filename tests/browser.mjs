import { readFile } from "node:fs/promises";
import { notes } from "../src/data/notes.ts";
import { profile } from "../src/data/profile.ts";
import { launch } from "./launch.mjs";
import terraform from "../labs/terraform-aws/evidence/verified.json" with { type: "json" };
import assert from "node:assert/strict";
import { simulate } from "../src/data/simulate.ts";

const root = new URL(process.argv[2] || "http://127.0.0.1:4321/");
assert(
  ["127.0.0.1", "localhost"].includes(root.hostname),
  "Local previews only",
);
const repos = new Map([
  ["terraform-aws", "https://github.com/Shashank8317/terraform-aws-infrastructure-platform"],
  ["devsecops", "https://github.com/Shashank8317/devsecops-pipeline"],
  ["gitops", "https://github.com/Shashank8317/kubernetes-gitops-platform"],
  ["observability", "https://github.com/Shashank8317/kubernetes-observability-stack"],
  ["automation", "https://github.com/Shashank8317/python-cloud-automation-toolkit"],
  ["developer-platform", "https://github.com/Shashank8317/internal-developer-platform"],
]);
const widths = [
  320, 360, 390, 720, 721, 768, 930, 931, 940, 941, 1024, 1280, 1440, 1920,
];
const examples = {
  devsecops: [
    [0, "Scan passed"],
    [1, "blocked"],
    [10, "blocked"],
  ],
  gitops: [
    [0, "Add 3 replicas"],
    [2, "Add 1 replica "],
    [3, "In sync"],
    [4, "Remove 1 replica "],
    [10, "Remove 7 replicas"],
  ],
  observability: [
    [0, "0.0%"],
    [10, "Within threshold"],
    [11, "Alert firing"],
    [100, "10.0%"],
  ],
  automation: [
    [0, "1 request · 0 records"],
    [1, "1 request · 1 record "],
    [50, "1 request · 50 records"],
    [51, "2 requests · 1 record "],
    [250, "5 requests · 50 records"],
  ],
  "developer-platform": [
    [0, "2000 remaining"],
    [8, "0 remaining"],
    [9, "Over quota by 250"],
    [12, "Over quota by 1000"],
  ],
};
for (const [slug, cases] of Object.entries(examples)) {
  for (const [value, expected] of cases)
    assert(simulate(slug, value).includes(expected), slug + " " + value);
}
assert.throws(() => simulate("unknown", 0));
const engine = process.env.TEST_BROWSER || "chrome";
assert(["chrome", "firefox", "webkit"].includes(engine));
const browser = await launch(engine);
const errors = [];
const context = await browser.newContext({ reducedMotion: "reduce" });
const page = await context.newPage();
page.setDefaultTimeout(4000);
page.on("pageerror", (e) => errors.push(e.message));
page.on("response", (r) => {
  if (r.status() >= 400 && !r.url().includes("missing-test-page"))
    errors.push(r.status() + " " + r.url());
});
page.on("request", (r) => {
  if (new URL(r.url()).origin !== root.origin)
    errors.push("Unexpected request " + r.url());
});
await page.addInitScript({ path: "node_modules/axe-core/axe.min.js" });
// Exercise both clipboard paths without accessing the system clipboard.
await page.addInitScript(() => {
  Object.defineProperty(navigator, "clipboard", {
    value: {
      writeText: async (text) => {
        if (window.denyCopy) throw new Error("Denied");
        window.copied = text;
      },
    },
  });
  window.print = () => {
    window.printRequested = true;
  };
});
const resize = (width, height = 860) => page.setViewportSize({ width, height });
const open = async (path = "") => {
  const response = await page.goto(new URL(path, root).href);
  await page.evaluate(() => document.fonts.ready);
  assert.equal(
    response.status(),
    path.includes("missing-test-page") ? 404 : 200,
  );
};
const layout = async () => {
  const overflow = await page.evaluate(() =>
    [
      ...document.querySelectorAll(
        "body, main, section, article, nav, pre, dialog, h1, h2, h3, .actions, .facts, .simulation",
      ),
    ]
      .filter((el) => el.clientWidth && el.scrollWidth > el.clientWidth + 1)
      .map((el) => [
        el.id || el.className || el.tagName,
        el.scrollWidth,
        el.clientWidth,
      ]),
  );
  assert.deepEqual(
    overflow,
    [],
    page.url() +
      " " +
      page.viewportSize().width +
      " overflow " +
      JSON.stringify(overflow),
  );
};
const accessibility = async () => {
  const issues = await page.evaluate(async () =>
    (await axe.run()).violations.map((v) => [
      v.id,
      v.nodes[0].target,
      v.nodes[0].failureSummary,
    ]),
  );
  assert.deepEqual(issues, [], page.url() + " " + JSON.stringify(issues));
};
const checkPage = async () => {
  const wrongTargets = await page.locator("a[href]").evaluateAll(links =>
    links.filter(link => {
      const url = new URL(link.href);
      const external = url.protocol === "https:" && url.origin !== location.origin;
      return external
        ? link.target !== "_blank" || !link.relList.contains("noopener") || !link.relList.contains("noreferrer")
        : Boolean(link.target);
    }).map(link => link.href)
  );
  assert.deepEqual(wrongTargets, [], "Unexpected link tab behavior");
  assert.equal(await page.locator("h1").count(), 1, page.url());
  assert(await page.locator("meta[name=description]").getAttribute("content"));
  const expected = new URL(page.url()).pathname;
  const canonical = await page.evaluate(
    () => document.querySelector('link[rel="canonical"]')?.href,
  );
  if (canonical) {
    assert.equal(new URL(canonical).pathname, expected);
    if (process.env.PAGES_URL)
      assert.equal(canonical, new URL(expected, process.env.PAGES_URL).href);
  } else
    assert.equal(
      await page.locator("meta[name=robots]").getAttribute("content"),
      "noindex",
    );
  assert.deepEqual(
    await page.evaluate(() => {
      const ids = [...document.querySelectorAll("[id]")].map((e) => e.id);
      return ids.filter((id, i) => ids.indexOf(id) !== i);
    }),
    [],
  );
};
async function checkCredentials() {
  const links = page.locator("#certifications a");
  assert.equal(await links.count(), profile.certifications.length);
  for (const [index, cert] of profile.certifications.entries()) {
    const link = links.nth(index);
    assert.equal(await link.getAttribute("href"), cert.url);
    assert.equal(new URL(cert.url).protocol, "https:");
    const text = (await link.textContent()).replace(/\s+/g, " ");
    for (const value of [cert.name, cert.issuer, cert.issued, cert.expires].filter(Boolean))
      assert(text.includes(value), "Missing credential detail: " + value);
  }
}
try {
  await open();
  await checkCredentials();
  console.log("Testing", engine, root.pathname);
  await checkPage();
  const email = await page.locator("#contact .email a").getAttribute("href");
  const linkedin = await page
    .locator('#contact a[href^="https://www.linkedin.com/"]')
    .getAttribute("href");
  assert.match(email, /^mailto:[^@]+@[^@]+\.[^@]+$/);
  assert.match(linkedin, /^https:\/\/www\.linkedin\.com\/in\//);
  if (engine === "webkit") await page.locator(".skip").focus();
  else await page.keyboard.press("Tab");
  assert(
    await page.locator(".skip").evaluate((el) => el === document.activeElement),
  );
  await page.keyboard.press("Enter");
  assert(
    await page.locator("#home").evaluate((el) => el === document.activeElement),
  );
  for (const width of widths) {
    await resize(width);
    await layout();
    const mobile = width <= 930;
    assert.equal(await page.isVisible("#menu"), mobile);
    if ([320, 390, 768, 1440].includes(width)) await accessibility();
    if (mobile) {
      await page.click("#menu");
      assert.equal(await page.getAttribute("#menu", "aria-expanded"), "true");
      await page.keyboard.press("Escape");
      assert.equal(await page.isVisible("nav"), false);
      assert(
        await page
          .locator("#menu")
          .evaluate((el) => el === document.activeElement),
      );
    }
  }
  // Intercept the new tab before navigation so CI never contacts LinkedIn.
  await context.route(profile.linkedin, route => route.fulfill({
    contentType: "text/html", body: "<title>Mock profile</title>",
  }));
  for (const width of [320, 390, 940, 1440]) {
    await resize(width);
    const before = page.url();
    const icon = page.locator('.socials a[aria-label="LinkedIn profile"] svg');
    const [tab] = await Promise.all([page.waitForEvent("popup"), icon.click()]);
    await tab.waitForLoadState("domcontentloaded");
    assert.equal(tab.url(), profile.linkedin);
    assert.equal(await tab.title(), "Mock profile");
    assert(await tab.evaluate(() => window.opener === null));
    assert.equal(page.url(), before);
    await tab.close();
  }
  await context.unroute(profile.linkedin);
  console.log("LinkedIn icon opens a separate tab on desktop and mobile");
  assert.equal(await page.getAttribute(".socials a[aria-label='GitHub profile']", "href"), profile.github);
  assert.equal(await page.isVisible("#motion"), false);
  const animation = () => page.locator(".satellite").first().evaluate(el => getComputedStyle(el).animationName);
  assert.equal(await animation(), "none");
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.waitForSelector("#motion");
  assert.equal(await animation(), "drift");
  await page.click("#motion");
  assert.equal(await page.getAttribute("#motion", "aria-label"), "Play animation");
  assert.equal(await page.locator(".satellite").first().evaluate(el => getComputedStyle(el).animationPlayState), "paused");
  await page.click("#motion");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.waitForSelector("#motion", { state: "hidden" });
  for (const width of [320, 1440]) {
    await resize(width);
    if (width === 320) await page.click("#find");
    else await page.keyboard.press("Control+k");
    const input = page.locator("#search input");
    await input.fill("not-a-real-project");
    assert(await page.isVisible(".results p"));
    await input.press("Escape");
    assert(!(await page.isVisible("#search")));
    await page.click("#find");
    await input.fill("TeRRaForm AWS");
    const first = page.locator(".results a:visible").first();
    assert.equal(await first.getAttribute("href"), root.pathname + "terraform-aws/");
    await layout();
    await accessibility();
    await page.keyboard.press("ArrowDown");
    assert(await first.evaluate(el => document.activeElement === el));
    await page.keyboard.press("Escape");
    assert(!(await page.isVisible("#search")));
  }
  await page.click("#find");
  await page.fill("#search input", "certifications");
  await page.press("#search input", "Enter");
  await page.waitForURL("**/#certifications");
  assert(!(await page.isVisible("#search")));
  console.log("Motion preferences, pause and keyboard search passed");
  await resize(800, 360);
  await page.click("#menu");
  await page.click('nav a[href="#contact"]');
  assert.equal(await page.getAttribute("#menu", "aria-expanded"), "false");
  await resize(390);
  for (const hash of [
    "home",
    "projects",
    "skills",
    "experience",
    "blog",
    "contact",
  ]) {
    await page.click("#menu");
    await page.click(`nav a[href="#${hash}"]`);
    await page.waitForURL("**/#" + hash);
    await page.waitForSelector(`nav a[href="#${hash}"][aria-current]`, {
      state: "attached",
    });
    assert(
      await page
        .locator("#" + hash)
        .evaluate((el) => el.getBoundingClientRect().top >= 0),
    );
  }
  await page.click("#copy");
  await page.waitForFunction(() => window.copied);
  assert.equal(await page.evaluate(() => window.copied), email.slice(7));
  await page.evaluate(() => {
    window.denyCopy = true;
  });
  await page.click("#copy");
  await page.waitForFunction(() =>
    document.querySelector("#copy-status").textContent.includes("manually"),
  );
  assert.equal(
    (await page.evaluate(() => getSelection().toString())).trim(),
    email.slice(7),
  );
  await page.click("footer a:last-child");
  await page.waitForURL("**/#home");
  console.log("Navigation, clipboard fallback and 14 responsive widths passed");
  for (const [w, h] of [
    [320, 600],
    [844, 390],
    [1440, 900],
  ]) {
    await resize(w, h);
    await page.click("#terminal");
    assert(
      await page
        .locator("#cmd")
        .evaluate((el) => el === document.activeElement),
    );
    for (const command of [
      "whoami",
      "education",
      "experience",
      "contact",
      "skills",
      "projects",
      "help",
    ]) {
      await page.click(`[data-run="${command}"]`);
      assert((await page.innerText("#output")).includes("~ $ " + command));
    }
    const log = await page.innerText("#output");
    assert.equal(log.split("— In progress").length - 1, 0);
    assert.equal(log.split("— Verified locally").length - 1, 6);
    assert(log.includes(email.slice(7)) && log.includes(linkedin));
    await page.fill("#cmd", "  WhoAMi  ");
    await page.press("#cmd", "Enter");
    await page.press("#cmd", "ArrowUp");
    assert.equal(await page.inputValue("#cmd"), "whoami");
    await page.press("#cmd", "ArrowDown");
    assert.equal(await page.inputValue("#cmd"), "");
    for (const text of [
      "__proto__",
      "constructor",
      "<img src=x>",
      "x".repeat(100),
    ]) {
      await page.fill("#cmd", text);
      await page.press("#cmd", "Enter");
      assert.match(await page.innerText("#output"), /Unknown command/);
      assert.equal(await page.locator("#output img").count(), 0);
    }
    await layout();
    if (w === 320) await accessibility();
    await page.click("[data-run=clear]");
    assert.equal(await page.innerText("#output"), "");
    await page.keyboard.press("Escape");
    assert(!(await page.isVisible("dialog")));
    assert(
      await page
        .locator("#terminal")
        .evaluate((el) => el === document.activeElement),
    );
  }
  console.log("Terminal history, command handling, keyboard and focus passed");
  await page.click(".actions .primary");
  assert.equal(await page.locator(".card:visible").count(), 3);
  await page.click('[data-view="all"]');
  assert.equal(await page.locator(".card:visible").count(), 8);
  assert.equal(
    await page
      .locator(".card:visible .project-kind")
      .filter({ hasText: "Verified locally" })
      .count(),
    6,
  );
  await page.reload();
  await page.waitForSelector(".card:nth-child(8):visible");
  assert.equal(await page.locator(".card .repo-link").count(), repos.size);
  for (const [slug, url] of repos) {
    const card = page.locator(".card").filter({
      has: page.locator('h3 a[href$="/' + slug + '/"]'),
    });
    const link = card.locator(".repo-link");
    assert.equal(await link.getAttribute("href"), url);
    // Check hit testing against the card's full-size overlay without leaving the site.
    await link.click({ trial: true });
  }
  const summary = page.locator(".run-summary");
  assert.match(await summary.innerText(), /6 labs passed end to end/);
  await summary.locator("summary").click();
  assert.match(await summary.innerText(), /122 tests/);
  await resize(320);
  await layout();
  await accessibility();
  await summary.locator("summary").click();
  const hrefs = await page
    .locator("main a")
    .evaluateAll((links) => [...new Set(links.map((a) => a.href))]);
  const routes = hrefs.filter(
    (a) => a.startsWith(root.origin) && !a.includes("#"),
  );
  assert.equal(routes.length, 8 + 1 + notes.length);
  assert.equal(new Set(notes.map(note => note.project)).size, 8);
  for (const width of [320, 720, 768, 931, 960, 1280]) {
    await resize(width);
    await layout();
  }
  await accessibility();
  await page.click('[data-view="featured"]');
  assert.equal(await page.locator(".card:visible").count(), 3);
  for (const url of routes) {
    assert(url.startsWith(root.href), url);
    const slug = url.slice(root.href.length, -1);
    await open(url);
    await checkPage();
    if (slug.startsWith("blog/")) {
      const note = notes.find(n => "blog/" + n.slug === slug);
      assert(note);
      assert.equal(await page.getAttribute(".project-back", "href"), root.pathname + note.project + "/");
      assert(routes.includes(root.href + note.project + "/"));
    } else if (slug !== "resume") {
      assert.deepEqual(await page.locator(".case-study h2").allTextContents()
        .then(texts => texts.map(text => text.trim())), ["Tech stack", "Problem", "Solution", "From the blog"]);
      const related = notes.filter(n => n.project === slug);
      assert(related.length > 0);
      const urls = await page.locator(".related a").evaluateAll(links => links.map(a => a.href));
      assert.deepEqual(urls, related.map(note => root.href + "blog/" + note.slug + "/"));
      for (const href of urls) assert(routes.includes(href));
    }
    const sourceLink = page.locator("main .repo-link");
    if (repos.has(slug)) {
      assert.equal(await sourceLink.getAttribute("href"), repos.get(slug));
      await sourceLink.click({ trial: true });
      const run = page.locator(".verified-run");
      assert.equal(await run.count(), 1);
      const href = await run.locator("a").getAttribute("href");
      assert(href.startsWith(repos.get(slug) + "/commit/"));
      assert.match(href, /\/commit\/[a-f0-9]{40}$/);
      assert.match(await run.innerText(), /End-to-end test passed/);
    } else {
      assert.equal(await sourceLink.count(), 0);
      assert.equal(await page.locator(".verified-run").count(), 0);
    }
    for (const width of [320, 390, 768, 1440]) {
      await resize(width);
      await layout();
      if (width === 320 || width === 1440) await accessibility();
    }
    if (examples[slug]) {
      assert.equal(await page.locator(".readings dd").count(), 3);
      assert.match(await page.innerText("main"), /Verified locally/i);
      assert(
        !/undefined|NaN|Incomplete/.test(await page.innerText(".readings")),
      );
      await page.click(".lab-report summary");
      assert.match(
        await page.innerText(".lab-report pre"),
        slug === "automation" ? /inventory\.py --mock-write/ : /\.\/lab bootstrap/,
      );
      await resize(320);
      await layout();
      await accessibility();
      const start = await page.innerText("output");
      for (const [n, expected] of examples[slug]) {
        await page.locator("#input").evaluate((el, v) => {
          el.value = String(v);
          el.dispatchEvent(new Event("input"));
        }, n);
        assert(
          (await page.innerText("output")).includes(expected),
          slug + " " + n,
        );
        assert.equal(await page.innerText("#value"), String(n));
      }
      await page.click(".simulation button");
      assert.equal(await page.innerText("output"), start);
      await page.press("#input", "Home");
      assert.equal(await page.inputValue("#input"), "0");
      assert(
        (
          await page.locator("header a:last-child").getAttribute("href")
        ).includes("?view=all#projects"),
      );
    } else if (slug === "terraform-aws") {
      assert.match(await page.innerText("main"), /Verified locally/i);
      assert.deepEqual(await page.locator(".readings dd").allTextContents(), [
        `${terraform.passed} passed`,
        `${terraform.trivyChecks} passed`,
        `${terraform.mutations} of ${terraform.mutations}`,
      ]);
      assert.match(await page.innerText("#reproduce pre code"), /check\.sh/);
      for (const section of ["security", "evidence"])
        await page.click("#" + section + " summary");
      assert.match(
        await page.innerText("#evidence pre"),
        /Success! \d+ passed, 0 failed/,
      );
      const scan = await page.innerText("#security");
      assert(scan.includes(`${terraform.trivyChecks} passed, 0 findings`));
      assert.equal(
        scan.match(/Rejected by Terraform:/g)?.length,
        terraform.mutations,
      );
      const mockOutput = await page.innerText("#evidence pre");
      assert.equal(mockOutput.match(/\.\.\. pass/g)?.length, terraform.passed);
      assert.equal(
        mockOutput.match(/run "reject_/g)?.length,
        terraform.rejected,
      );
      await resize(320);
      await layout();
    } else if (slug === "resume") {
      await checkCredentials();
      const resumeText = (await page.innerText(".paper")).replace(/\s+/g, " ");
      for (const fact of [
        profile.resumeRole,
        profile.resumeSummary,
        profile.email,
        ...profile.employment.flatMap((job) => [
          job.company,
          job.title,
          job.dates,
          ...job.points,
          ...job.work.flatMap((w) => [w.name, w.detail]),
        ]),
        ...profile.education.flatMap((item) => [
          item.degree,
          item.school,
          item.status,
        ]),
        ...Object.values(profile.skills).flat(),
      ])
        assert(
          resumeText.includes(fact),
          "Résumé content missing from the web page",
        );
      assert.equal(
        await page
          .locator(".print-contact a[href^='https:']")
          .getAttribute("href"),
        profile.linkedin,
      );
      assert.equal(await page.locator("a[href^='tel:']").count(), 0);
      assert.equal(await page.locator("a[download]").count(), 2);
      for (const ext of ["docx", "pdf"]) {
        const name = "ShashankM-Resume." + ext;
        const link = page.locator('a[download][href$=".' + ext + '"]');
        assert.equal(await link.getAttribute("href"), root.pathname + "downloads/" + name);
        const [download] = await Promise.all([
          page.waitForEvent("download"),
          link.click(),
        ]);
        assert.equal(download.suggestedFilename(), name);
        const expected = await readFile("public/downloads/" + name);
        assert(expected.equals(await readFile(await download.path())), "Unexpected " + ext);
        await download.delete();
      }
      const sheets = page.locator(".print-pages img");
      assert.equal(await sheets.count(), 2);
      assert(await sheets.first().isHidden());
      await page.click("#print");
      assert(await page.evaluate(() => window.printRequested));
      assert.equal(
        await page.locator(".print-contact a").first().getAttribute("href"),
        email,
      );
      await page.emulateMedia({ media: "print" });
      assert(await page.locator(".paper").isHidden());
      for (const i of [0, 1]) {
        const sheet = sheets.nth(i);
        assert(await sheet.isVisible());
        assert.equal(await sheet.getAttribute("src"), root.pathname + "downloads/resume-page-" + (i + 1) + ".png");
        assert(await sheet.evaluate((img) => img.naturalWidth === 1870 && img.naturalHeight === 2420));
      }
      if (engine === "chrome")
        for (const format of ["A4", "Letter"]) {
          const pdf = await page.pdf({ format });
          assert.equal(
            pdf.toString("latin1").match(/\/Type\s*\/Page\b/g)?.length,
            2,
            format,
          );
        }
      await page.emulateMedia({ media: "screen" });
    }
    await Promise.all([
      page.waitForURL((url) => url.pathname === root.pathname),
      page.click("footer a:first-child"),
    ]);
    assert(
      page.url().startsWith(root.href + "?") ||
        page.url().startsWith(root.href + "#"),
    );
    console.log("Passed", slug);
  }
  await open("missing-test-page/");
  assert.match(await page.innerText("h1"), /not found/i);
  await accessibility();
  await page.click("main a");
  await page.waitForURL("**/#projects");
  const sitemap = await (
    await page.request.get(root.href + "sitemap-0.xml")
  ).text();
  assert(!sitemap.includes("/resume/"));
  for (const url of routes.filter((r) => !r.endsWith("resume/")))
    assert(sitemap.includes(new URL(url).pathname + "</loc>"), url);
  const staticPage = await browser.newPage({
    javaScriptEnabled: false,
    viewport: { width: 360, height: 760 },
  });
  await staticPage.goto(root.href);
  assert(await staticPage.isVisible("nav"));
  assert(!(await staticPage.isVisible("#terminal")));
  assert.equal(await staticPage.locator(".card:visible").count(), 8);
  await staticPage.click('nav a[href="#contact"]');
  await staticPage.waitForURL("**/#contact");
  assert.equal(await staticPage.getAttribute(".email a", "href"), email);
  await staticPage.close();
  assert.deepEqual(errors, []);
  console.log(
    "All routes, metadata, 404, print, interactions and accessibility checks passed",
  );
} finally {
  await browser.close();
}
