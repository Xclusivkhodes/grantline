import { chromium } from "/usr/local/lib/pnpm/5/.pnpm/playwright-core@1.59.1/node_modules/playwright-core/index.mjs";
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const outDir = "/workspace/grantline/docs/screenshots";
fs.mkdirSync(outDir, { recursive: true });

// Start vite preview serving the production dist/ bundle
const server = spawn("npx", ["vite", "preview", "--port", "4279", "--strictPort", "--host", "127.0.0.1"], {
  cwd: "/workspace/grantline",
  stdio: "pipe",
});

async function waitForServer(url, timeoutMs = 15000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {}
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error("Preview server did not start in time");
}

const baseUrl = "http://127.0.0.1:4279/grantline/";
const consoleErrors = [];
const pageErrors = [];
const assertions = [];

function check(label, cond) {
  assertions.push({ label, pass: Boolean(cond) });
  if (!cond) throw new Error("Assertion failed: " + label);
}

try {
  await waitForServer(baseUrl);

  const browser = await chromium.launch({
    executablePath: "/usr/bin/google-chrome",
    headless: true,
    args: ["--no-sandbox", "--disable-gpu"],
  });

  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();

  page.on("console", (msg) => {
    if (msg.type() === "error") consoleErrors.push(msg.text());
  });
  page.on("pageerror", (err) => pageErrors.push(String(err)));

  // 1. Load app in Light mode
  await page.goto(baseUrl, { waitUntil: "networkidle" });
  await page.click('button[title="Use light theme"]');
  await page.waitForTimeout(300);

  // Switch to University at Buffalo (has Parent PLUS + front-loaded grant red flags)
  await page.click('button[role="tab"]:has-text("University at Buffalo")');
  await page.waitForTimeout(250);

  const hasRedFlags = await page.locator("text=Parent PLUS loan packaged as aid").isVisible();
  check("Red flag auditor detects Parent PLUS on University at Buffalo", hasRedFlags);
  const hasFrontLoaded = await page.locator("text=Front-loaded Year-1-only grant").isVisible();
  check("Red flag auditor detects Front-loaded Year-1 grant", hasFrontLoaded);

  await page.screenshot({ path: path.join(outDir, "01-ledger-light-desktop.png"), fullPage: false });

  // Test What-If slider & 15-yr toggle
  await page.click('button:has-text("15-yr ext")');
  await page.waitForTimeout(150);
  check("15-yr repayment toggle activates", (await page.locator('button:has-text("15-yr ext")').getAttribute("aria-pressed")) === "true");
  await page.click('button:has-text("10-yr std")');

  // Test College Scorecard local search
  const scInput = page.locator('input[aria-label="Search U.S. College Scorecard universities"]');
  await scInput.fill("Texas A&M");
  await page.waitForTimeout(200);
  const scOptionVisible = await page.locator('button.scorecard-option:has-text("Texas A&M")').first().isVisible();
  check("College Scorecard local search returns Texas A&M", scOptionVisible);
  await scInput.fill("");

  // 2. Compare view (Light)
  await page.click('nav button:has-text("Compare")');
  await page.waitForTimeout(250);
  check("Compare table shows Lowest 4-yr cost", await page.locator("text=Lowest 4-yr cost").isVisible());
  await page.screenshot({ path: path.join(outDir, "02-compare-light-desktop.png"), fullPage: false });

  // 3. Decode Letter view + import decoded offer
  await page.click('nav button:has-text("Decode Letter")');
  await page.waitForTimeout(200);
  await page.click('button:has-text("Load sample letter")');
  await page.waitForTimeout(250);
  check("Decoder parses NORTHWOOD STATE UNIVERSITY", await page.getByText("NORTHWOOD STATE UNIVERSITY", { exact: true }).isVisible());
  await page.screenshot({ path: path.join(outDir, "03-decode-light-desktop.png"), fullPage: false });
  await page.click('button:has-text("Open in Ledger & Audit")');
  await page.waitForTimeout(250);
  check("Imported decoded offer opens in Ledger", await page.locator('h1:has-text("NORTHWOOD STATE UNIVERSITY")').isVisible());

  // 4. Appeal Letter view
  await page.click('nav button:has-text("Appeal")');
  await page.waitForTimeout(200);
  await page.fill("#appeal-student-name", "Jordan Mensah");
  await page.selectOption("#appeal-competing", { index: 1 });
  await page.waitForTimeout(200);
  check("Appeal letter includes student name", await page.locator("pre:has-text('Jordan Mensah')").isVisible());
  await page.screenshot({ path: path.join(outDir, "04-appeal-light-desktop.png"), fullPage: false });

  // 5. Dark mode verification on Ledger
  await page.click('nav button:has-text("Ledger")');
  await page.click('button[title="Use dark theme"]');
  await page.waitForTimeout(300);
  const darkThemeAttr = await page.evaluate(() => document.documentElement.getAttribute("data-theme"));
  check("Dark theme sets data-theme=dark", darkThemeAttr === "dark");
  await page.screenshot({ path: path.join(outDir, "05-ledger-dark-desktop.png"), fullPage: false });

  // 6. Empty state verification & restore
  await page.click('button:has-text("Clear sample data")');
  await page.waitForTimeout(200);
  check("Empty state renders when offers cleared", await page.locator("text=Decode what college actually costs.").isVisible());
  await page.click('button:has-text("Load Sample Comparison")');
  await page.waitForTimeout(200);
  check("Sample comparison restores cleanly", await page.locator('button[role="tab"]:has-text("Arizona State")').isVisible());

  // 7. Mobile viewport (390x844) overflow check
  await page.click('button[title="Use light theme"]');
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(300);
  const overflow = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));
  check(`Mobile viewport has zero horizontal overflow (${overflow.scrollWidth} <= ${overflow.clientWidth})`, overflow.scrollWidth <= overflow.clientWidth + 1);
  await page.screenshot({ path: path.join(outDir, "06-ledger-light-mobile.png"), fullPage: false });

  await browser.close();

  check("Zero console errors", consoleErrors.length === 0);
  check("Zero uncaught page errors", pageErrors.length === 0);

  console.log(JSON.stringify({ ok: true, assertions, consoleErrors, pageErrors }, null, 2));
} finally {
  server.kill("SIGTERM");
}

process.exit(0);
