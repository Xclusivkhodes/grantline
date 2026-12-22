import { chromium } from "/usr/local/lib/pnpm/5/.pnpm/playwright-core@1.59.1/node_modules/playwright-core/index.mjs";
import { spawn, execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const demoDir = "/workspace/grantline/docs/demo";
const framesDir = "/tmp/grantline-demo-frames";
fs.rmSync(framesDir, { recursive: true, force: true });
fs.mkdirSync(demoDir, { recursive: true });
fs.mkdirSync(framesDir, { recursive: true });

const server = spawn("npx", ["vite", "preview", "--port", "4281", "--strictPort", "--host", "127.0.0.1"], {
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
  throw new Error("Preview server did not start");
}

async function showCaption(page, title, subtitle) {
  await page.evaluate(({ t, s }) => {
    let el = document.getElementById("__demo_caption");
    if (!el) {
      el = document.createElement("div");
      el.id = "__demo_caption";
      Object.assign(el.style, {
        position: "fixed",
        bottom: "18px",
        left: "50%",
        transform: "translateX(-50%)",
        zIndex: "99999",
        background: "rgba(20, 20, 19, 0.93)",
        color: "#faf9f7",
        padding: "11px 20px",
        borderRadius: "6px",
        border: "1px solid rgba(255,255,255,0.14)",
        fontFamily: "'DM Sans', sans-serif",
        fontSize: "14px",
        lineHeight: "1.4",
        maxWidth: "840px",
        textAlign: "center",
        boxShadow: "0 8px 24px rgba(0,0,0,0.28)",
        pointerEvents: "none",
      });
      document.body.appendChild(el);
    }
    el.innerHTML = "<strong style='color:#74c69d;margin-right:8px;'>" + t + "</strong><span>" + s + "</span>";
  }, { t: title, s: subtitle });
}

async function showSlate(page, heading, badge, bullets, footer) {
  await page.evaluate(({ h, b, bl, f }) => {
    let el = document.getElementById("__demo_slate");
    if (!el) {
      el = document.createElement("div");
      el.id = "__demo_slate";
      Object.assign(el.style, {
        position: "fixed",
        inset: "0",
        zIndex: "100000",
        background: "#0c0c0d",
        color: "#f4f4f2",
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        alignItems: "center",
        padding: "48px 72px",
        fontFamily: "'DM Sans', sans-serif",
        textAlign: "center",
      });
      document.body.appendChild(el);
    }
    el.innerHTML = `
      <div style="font-family:'JetBrains Mono',monospace;font-size:13px;color:#52b788;border:1px solid #234737;background:#13251d;padding:6px 14px;border-radius:4px;margin-bottom:22px;">${b}</div>
      <div style="font-family:'Newsreader',Georgia,serif;font-size:50px;font-weight:500;letter-spacing:-0.02em;margin-bottom:16px;">${h}</div>
      <div style="max-width:760px;font-size:18px;color:#a8a7a0;line-height:1.65;margin-bottom:28px;">${bl.map((x) => "<div style='margin:7px 0'>" + x + "</div>").join("")}</div>
      <div style="font-family:'JetBrains Mono',monospace;font-size:13px;color:#7c7b75;">${f}</div>
    `;
  }, { h: heading, b: badge, bl: bullets, f: footer });
}

async function hideSlate(page) {
  await page.evaluate(() => {
    const el = document.getElementById("__demo_slate");
    if (el) el.remove();
  });
}

// Frame collector: captures crisp screenshots with explicit durations so total video is exact ~145s (2m25s)
const clips = [];
let frameIdx = 0;

async function hold(page, seconds) {
  const filename = path.join(framesDir, `frame-${String(frameIdx++).padStart(4, "0")}.png`);
  await page.screenshot({ path: filename, type: "png" });
  clips.push({ filename, duration: seconds });
}

async function smoothScrollCapture(page, toY, steps, totalSeconds) {
  const startY = await page.evaluate(() => window.scrollY);
  const perStep = totalSeconds / steps;
  for (let i = 1; i <= steps; i++) {
    const y = startY + ((toY - startY) * i) / steps;
    await page.evaluate((pos) => window.scrollTo(0, pos), y);
    await hold(page, perStep);
  }
}

const baseUrl = "http://127.0.0.1:4281/grantline/";

try {
  await waitForServer(baseUrl);

  const browser = await chromium.launch({
    executablePath: "/usr/bin/google-chrome",
    headless: true,
    args: ["--no-sandbox", "--disable-gpu"],
  });

  const context = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  const page = await context.newPage();
  await page.goto(baseUrl, { waitUntil: "networkidle" });
  await page.click('button[title="Use light theme"]');
  await page.waitForTimeout(300);

  // 0:00 - 0:14 (14s): OPENING SLATE (explicitly states College/University Division!)
  await showSlate(
    page,
    "Grantline",
    "COSMO HACKS 2026 · COLLEGE / UNIVERSITY DIVISION (COLLEGE+)",
    [
      "Decode college financial aid letters. See what four years actually cost.",
      "Problem: University award letters bundle free grants with high-interest loans and unearned Work-Study.",
      "Built 100% client-side with official 2026–2027 Federal Student Aid rates and U.S. College Scorecard data."
    ],
    "github.com/Xclusivkhodes/grantline · Built by Circuit"
  );
  await hold(page, 14);
  await hideSlate(page);

  // 0:14 - 0:32 (18s): Ledger overview — Arizona State (In-State)
  await showCaption(
    page,
    "1. Financial Aid Ledger",
    "Comparing sample offers anchored to real U.S. College Scorecard costs. Arizona State in-state: $17,623 Year 1 net price."
  );
  await hold(page, 7);
  await smoothScrollCapture(page, 440, 12, 3);
  await hold(page, 6);
  await smoothScrollCapture(page, 0, 8, 2);

  // 0:32 - 1:02 (30s): Switch to University at Buffalo — Red Flag Audit & 4-Yr Projection
  await page.click('button[role="tab"]:has-text("University at Buffalo")');
  await page.waitForTimeout(150);
  await showCaption(
    page,
    "2. Deterministic 8-Point Red-Flag Audit",
    "University at Buffalo looks generous on paper, but Grantline exposes a $58,000 Parent PLUS loan (9.07% APR + 4.228% fee) and a Year-1-only grant."
  );
  await hold(page, 10);
  await smoothScrollCapture(page, 560, 14, 3);
  await showCaption(
    page,
    "3. 4-Year Projection & Federal Loan Tranches",
    "Models 4% annual tuition inflation, Year 2 grant drop-offs, daily in-school interest accrual, and 2026–2027 origination fees."
  );
  await hold(page, 8);
  await smoothScrollCapture(page, 1100, 14, 3);
  await hold(page, 6);

  // 1:02 - 1:26 (24s): What-If Scenarios & Real College Scorecard Search
  await smoothScrollCapture(page, 680, 10, 2);
  await showCaption(
    page,
    "4. Interactive What-If Scenarios",
    "Students test adding outside scholarships, summer internship savings, and switching between 10-year and 15-year repayment."
  );
  await hold(page, 4);
  await page.locator("#slider-scholarship").fill("4000");
  await page.locator("#slider-scholarship").dispatchEvent("input");
  await page.waitForTimeout(100);
  await hold(page, 3.5);
  await page.locator("#slider-savings").fill("2500");
  await page.locator("#slider-savings").dispatchEvent("input");
  await page.waitForTimeout(100);
  await hold(page, 3.5);
  await page.click('button:has-text("15-yr ext")');
  await page.waitForTimeout(100);
  await hold(page, 3);
  await page.click('button:has-text("10-yr std")');
  await smoothScrollCapture(page, 0, 10, 2);

  await showCaption(
    page,
    "5. Real U.S. College Scorecard Benchmarks",
    "198 four-year universities bundled locally + live api.data.gov lookup for all 1,946 institutions."
  );
  const scInput = page.locator('input[aria-label="Search U.S. College Scorecard universities"]');
  await scInput.fill("Texas A&M");
  await page.waitForTimeout(150);
  await hold(page, 6);
  await scInput.fill("");

  // 1:26 - 1:52 (26s): Decode Award Letter (PDF / Text)
  await page.click('nav button:has-text("Decode Letter")');
  await page.waitForTimeout(150);
  await showCaption(
    page,
    "6. 100% Local PDF & Text Award Letter Decoder",
    "Drop a university PDF (parsed client-side with pdf.js) or paste raw text. Student documents never leave the browser."
  );
  await hold(page, 5);
  await page.click('button:has-text("Load sample letter")');
  await page.waitForTimeout(150);
  await showCaption(
    page,
    "Automatic Line Classification",
    "Separates Tuition, Housing, Indirect Costs, Grants, non-renewable scholarships, Work-Study, and Direct/PLUS loans."
  );
  await hold(page, 11);
  await page.click('button:has-text("Open in Ledger & Audit")');
  await page.waitForTimeout(150);
  await showCaption(
    page,
    "Instant Full-Degree Audit",
    "Northwood State imports directly into the ledger — revealing $87,170 graduation debt and 6 red flags."
  );
  await hold(page, 10);

  // 1:52 - 2:08 (16s): Compare View
  await page.click('nav button:has-text("Compare")');
  await page.waitForTimeout(150);
  await showCaption(
    page,
    "7. Side-by-Side 4-Year Comparison",
    "Ranks all saved offers by true 4-year cost (cash + 10-year loan payoff) with printable ledger output."
  );
  await hold(page, 8);
  await smoothScrollCapture(page, 260, 10, 2);
  await hold(page, 6);

  // 2:08 - 2:22 (14s): Appeal Letter Builder
  await page.click('nav button:has-text("Appeal")');
  await page.waitForTimeout(150);
  await showCaption(
    page,
    "8. Financial Aid Appeal Builder",
    "Generates a factual reconsideration email citing exact net-price gaps, Parent PLUS reliance, and competing offers."
  );
  await hold(page, 3);
  await page.fill("#appeal-student-name", "Jordan Mensah");
  await page.fill("#appeal-student-id", "APP-2026-8419");
  await page.selectOption("#appeal-competing", { index: 1 });
  await page.waitForTimeout(150);
  await hold(page, 11);

  // 2:22 - 2:38 (16s): Dark Mode & Closing Slate
  await page.click('nav button:has-text("Ledger")');
  await page.click('button[title="Use dark theme"]');
  await page.waitForTimeout(200);
  await showCaption(
    page,
    "9. Accessible Editorial Design System",
    "Neutral paper light mode, neutral carbon dark mode, responsive mobile layout, JSON backup, and zero backend dependencies."
  );
  await hold(page, 7);

  await showSlate(
    page,
    "Grantline",
    "BUILT WITH REACT 19 · TYPESCRIPT · VITE · PDF.JS · VITEST",
    [
      "College / University Division (College+) · Cosmo Hacks 2026",
      "Real 2026–2027 studentaid.gov loan rates & U.S. Dept. of Education College Scorecard data",
      "7/7 unit tests & 14/14 Playwright E2E checks passing · MIT Licensed"
    ],
    "github.com/Xclusivkhodes/grantline · xclusivkhodes.github.io/grantline"
  );
  await hold(page, 9);

  await browser.close();

  // Build ffmpeg concat list
  const concatFile = path.join(framesDir, "concat.txt");
  const lines = [];
  for (const c of clips) {
    lines.push(`file '${c.filename}'`);
    lines.push(`duration ${c.duration.toFixed(3)}`);
  }
  // Repeat last file per ffmpeg concat demuxer spec
  lines.push(`file '${clips[clips.length - 1].filename}'`);
  fs.writeFileSync(concatFile, lines.join("\n") + "\n");

  const outMp4 = path.join(demoDir, "grantline-demo.mp4");
  execFileSync("ffmpeg", [
    "-y",
    "-f", "concat",
    "-safe", "0",
    "-i", concatFile,
    "-vf", "fps=24,scale=1280:720:flags=lanczos,format=yuv420p",
    "-c:v", "libx264",
    "-preset", "medium",
    "-crf", "23",
    "-movflags", "+faststart",
    outMp4,
  ], { stdio: "inherit" });

  fs.rmSync(framesDir, { recursive: true, force: true });

  const dur = execFileSync("ffprobe", [
    "-v", "error",
    "-show_entries", "format=duration",
    "-of", "default=noprint_wrappers=1:nokey=1",
    outMp4,
  ]).toString().trim();

  const sizeBytes = fs.statSync(outMp4).size;
  console.log(JSON.stringify({ ok: true, outMp4, durationSec: Number(dur), sizeMB: Number((sizeBytes / 1024 / 1024).toFixed(2)), frameCount: clips.length }));
} finally {
  server.kill("SIGTERM");
}
process.exit(0);
