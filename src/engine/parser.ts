import type { AidCategory, AidLineItem, CostBreakdown, ParsedLineMatch, ParsedOfferResult } from "./types";

function parseDollarValue(str: string): number | null {
  const match = str.match(/\$?\s*([0-9]{1,3}(?:,[0-9]{3})+(?:\.[0-9]{1,2})?|[0-9]{3,6}(?:\.[0-9]{1,2})?)/);
  if (!match) return null;
  const cleaned = match[1].replace(/,/g, "");
  const val = Number.parseFloat(cleaned);
  if (!Number.isFinite(val) || val <= 0 || val > 250000) return null;
  return Math.round(val);
}

function makeId(prefix: string, idx: number): string {
  return `${prefix}-${Date.now()}-${idx}`;
}

/**
 * Parses raw text pasted from or extracted from a university financial aid award letter PDF.
 * Runs 100% locally in the browser; no student documents are ever transmitted.
 */
export function parseAwardLetterText(rawText: string): ParsedOfferResult {
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  let schoolName = "";
  let academicYear = "2026–2027";

  const costs: CostBreakdown = {
    tuitionAndFees: 0,
    housingAndMeals: 0,
    booksAndSupplies: 0,
    transportation: 0,
    personalExpenses: 0,
  };

  const aidItems: AidLineItem[] = [];
  const matchedLines: ParsedLineMatch[] = [];
  const unmatchedDollarLines: string[] = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const lower = line.toLowerCase();

    // Detect academic year (e.g., 2026-2027 or 2026–27)
    const yearMatch = line.match(/20(2[5-9])\s*[-–/]\s*(?:20)?(2[6-9]|30)/);
    if (yearMatch) {
      const y1 = "20" + yearMatch[1];
      const y2 = yearMatch[2].length === 2 ? "20" + yearMatch[2] : yearMatch[2];
      academicYear = `${y1}–${y2}`;
    }

    // Detect university/college name from early lines
    if (
      !schoolName &&
      i < 8 &&
      /(university|college|institute of technology|state u\b|polytechnic)/i.test(line) &&
      !/financial aid office/i.test(line)
    ) {
      schoolName = line
        .replace(/financial aid (award|offer|letter).*/i, "")
        .replace(/office of student financial aid/i, "")
        .replace(/[|•–—-]+\s*$/, "")
        .trim();
    }

    // Skip summary/total lines so we don't double-count
    if (
      /\b(total|subtotal|estimated cost of attendance|net price|remaining cost|estimated balance|out[- ]of[- ]pocket|total aid|total awards?)\b/i.test(
        lower
      )
    ) {
      continue;
    }

    const amount = parseDollarValue(line);
    if (amount === null) continue;

    // Classify Cost lines
    if (/\b(tuition|mandatory fees|tuition\s*&\s*fees|academic fees)\b/i.test(lower)) {
      costs.tuitionAndFees += amount;
      matchedLines.push({ rawLine: line, assignedTo: "Tuition & Fees", amount, category: "cost" });
      continue;
    }
    if (/\b(housing|room\s*&\s*board|room and board|food\s*&\s*housing|meal plan|residence hall|dorm)\b/i.test(lower)) {
      costs.housingAndMeals += amount;
      matchedLines.push({ rawLine: line, assignedTo: "Housing & Meals", amount, category: "cost" });
      continue;
    }
    if (/\b(books|supplies|course materials)\b/i.test(lower)) {
      costs.booksAndSupplies += amount;
      matchedLines.push({ rawLine: line, assignedTo: "Books & Supplies", amount, category: "cost" });
      continue;
    }
    if (/\b(transport|transportation|travel|commut)\b/i.test(lower)) {
      costs.transportation += amount;
      matchedLines.push({ rawLine: line, assignedTo: "Transportation", amount, category: "cost" });
      continue;
    }
    if (/\b(personal|miscellaneous|misc expenses|other indirect)\b/i.test(lower)) {
      costs.personalExpenses += amount;
      matchedLines.push({ rawLine: line, assignedTo: "Personal Expenses", amount, category: "cost" });
      continue;
    }

    // Classify Aid lines
    const isNonRenewable = /(one[- ]year|1[- ]year|first[- ]year only|non[- ]renewable|one[- ]time)/i.test(lower);
    const cleanLabel = line
      .replace(/\$\s*[0-9,]+(?:\.[0-9]{1,2})?/g, "").replace(/(?:\s+|^)[0-9,]{3,}(?:\.[0-9]{1,2})?\s*$/g, "")
      .replace(/[:\-–—]+\s*$/, "")
      .replace(/\s{2,}/g, " ")
      .trim();

    let aidCat: AidCategory | null = null;
    if (/\b(parent\s+plus|plus\s+loan|direct\s+plus)\b/i.test(lower)) {
      aidCat = "loan-plus";
    } else if (/\b(unsubsidized|unsub\b)\b/i.test(lower) && /loan|direct|stafford/i.test(lower)) {
      aidCat = "loan-unsubsidized";
    } else if (/\b(subsidized|sub\b)\b/i.test(lower) && /loan|direct|stafford/i.test(lower)) {
      aidCat = "loan-subsidized";
    } else if (/\b(private\s+loan|institutional\s+loan|alternative\s+loan|sallie mae|sofi)\b/i.test(lower)) {
      aidCat = "loan-private";
    } else if (/\b(work[- ]study|campus employment|fws)\b/i.test(lower)) {
      aidCat = "work-study";
    } else if (/\b(scholarship|merit|fellowship|dean'?s award|presidential|trustee|honors award)\b/i.test(lower)) {
      aidCat = "scholarship";
    } else if (/\b(pell|seog|grant|tuition waiver|need[- ]based aid|state aid|cal grant|tap award)\b/i.test(lower)) {
      aidCat = "grant";
    }

    if (aidCat) {
      aidItems.push({
        id: makeId("parsed", i),
        name: cleanLabel || "Parsed Aid Item",
        category: aidCat,
        amount,
        renewable: !isNonRenewable,
      });
      matchedLines.push({
        rawLine: line,
        assignedTo: cleanLabel || aidCat,
        amount,
        category: aidCat,
      });
    } else {
      unmatchedDollarLines.push(line);
    }
  }

  const totalMatches = matchedLines.length;
  const confidence: "high" | "medium" | "low" =
    totalMatches >= 5 ? "high" : totalMatches >= 2 ? "medium" : "low";

  return {
    schoolName: schoolName || "Decoded University Offer",
    academicYear,
    costs,
    aidItems,
    matchedLines,
    unmatchedDollarLines,
    confidence,
  };
}

/**
 * Extracts plain text from an uploaded PDF file locally in the browser using pdfjs-dist.
 */
export async function extractTextFromPdf(file: File): Promise<string> {
  const pdfjs = await import("pdfjs-dist");
  const workerModule = await import("pdfjs-dist/build/pdf.worker.min.mjs?url");
  pdfjs.GlobalWorkerOptions.workerSrc = workerModule.default;

  const buffer = await file.arrayBuffer();
  const loadingTask = pdfjs.getDocument({ data: new Uint8Array(buffer) });
  const pdf = await loadingTask.promise;

  const pageTexts: string[] = [];
  const maxPages = Math.min(pdf.numPages, 12);

  for (let p = 1; p <= maxPages; p++) {
    const page = await pdf.getPage(p);
    const content = await page.getTextContent();
    // Group text items by approximate Y coordinate to preserve award-letter table rows
    const rows = new Map<number, { x: number; text: string }[]>();
    for (const item of content.items) {
      if (!("str" in item) || !item.str.trim()) continue;
      const tx = item.transform;
      const yBucket = Math.round(tx[5] / 4) * 4;
      const x = tx[4];
      const existing = rows.get(yBucket) ?? [];
      existing.push({ x, text: item.str });
      rows.set(yBucket, existing);
    }
    const sortedYs = Array.from(rows.keys()).sort((a, b) => b - a);
    for (const y of sortedYs) {
      const lineItems = rows.get(y)!.sort((a, b) => a.x - b.x);
      pageTexts.push(lineItems.map((it) => it.text).join(" "));
    }
  }

  return pageTexts.join("\n");
}
