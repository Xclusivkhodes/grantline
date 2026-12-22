import type { AidOffer, OfferMetrics } from "./types";

function fmt(n: number): string {
  return "$" + Math.round(n).toLocaleString("en-US");
}

export interface AppealLetterInput {
  studentName: string;
  studentId: string;
  targetOffer: AidOffer;
  targetMetrics: OfferMetrics;
  competingOffer?: AidOffer;
  competingMetrics?: OfferMetrics;
  circumstanceNote: string;
}

export function generateAppealLetter(input: AppealLetterInput): string {
  const {
    studentName,
    studentId,
    targetOffer,
    targetMetrics,
    competingOffer,
    competingMetrics,
    circumstanceNote,
  } = input;

  const name = studentName.trim() || "[Your Full Name]";
  const idLine = studentId.trim() ? `Student ID: ${studentId.trim()}\n` : "";
  const school = targetOffer.schoolName || "[University Name]";

  const paragraphs: string[] = [
    `Subject: Financial Aid Reconsideration Request — ${name} (${targetOffer.academicYear})`,
    "",
    `Dear Office of Student Financial Aid at ${school},`,
    "",
    `Thank you for admitting me to ${school} for the ${targetOffer.academicYear} academic year and for preparing my financial aid package. ${school} is a top choice for my degree, and I am writing to respectfully request a reconsideration of my grant and scholarship aid so that attending is financially sustainable for my family.`,
    "",
    `After reviewing the full cost of attendance (${fmt(targetMetrics.year1TotalCOA)}) against my gift aid (${fmt(targetMetrics.year1GiftAid)}), my Year 1 net price is ${fmt(targetMetrics.year1NetPrice)}. Over ${targetOffer.degreeYears} years—accounting for modest annual tuition increases and federal loan interest—this package leaves an estimated ${fmt(targetMetrics.totalFourYearOutOfPocket)} out-of-pocket cash gap and ${fmt(targetMetrics.totalDebtAtGraduation)} in projected debt at graduation.`,
  ];

  if (competingOffer && competingMetrics && competingMetrics.year1NetPrice < targetMetrics.year1NetPrice) {
    const diff = targetMetrics.year1NetPrice - competingMetrics.year1NetPrice;
    paragraphs.push(
      "",
      `For context, I have received a competing financial aid offer from ${competingOffer.schoolName} with a Year 1 net price of ${fmt(competingMetrics.year1NetPrice)}—${fmt(diff)} lower per year in net cost. I would be happy to share a copy of that official award letter for your review.`
    );
  }

  const plusTranche = targetMetrics.loanTranches.find((t) => t.category === "loan-plus");
  if (plusTranche && plusTranche.fourYearPrincipal > 0) {
    paragraphs.push(
      "",
      `My current package relies on ${fmt(plusTranche.fourYearPrincipal / targetOffer.degreeYears)} per year in Parent PLUS loans (9.07% APR plus 4.228% origination fee), which is not feasible for my family to take on.`
    );
  }

  if (circumstanceNote.trim()) {
    paragraphs.push("", circumstanceNote.trim());
  }

  paragraphs.push(
    "",
    `If ${school} is able to offer additional institutional grant or renewable scholarship support to narrow this gap, I would be ready to enroll with confidence. Please let me know what documentation I can provide to assist with a professional judgment or merit review.`,
    "",
    "Thank you very much for your time and consideration.",
    "",
    "Sincerely,",
    name,
    idLine.trim(),
  );

  return paragraphs.filter((p, idx, arr) => !(p === "" && arr[idx - 1] === "")).join("\n").trim() + "\n";
}
