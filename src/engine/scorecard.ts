import snapshot from "../data/scorecardSnapshot.json";
import type { ScorecardSchool } from "./types";

export const SCORECARD_METADATA = {
  source: snapshot.source,
  fetchedAt: snapshot.fetchedAt,
  count: snapshot.count,
};

const localSchools: ScorecardSchool[] = snapshot.schools as ScorecardSchool[];

export function searchLocalScorecard(query: string, limit = 12): ScorecardSchool[] {
  const q = query.trim().toLowerCase();
  if (!q) return localSchools.slice(0, limit);
  const terms = q.split(/\s+/);
  return localSchools
    .filter((s) => {
      const hay = `${s.name} ${s.city} ${s.state}`.toLowerCase();
      return terms.every((t) => hay.includes(t));
    })
    .slice(0, limit);
}

export function getSchoolById(id: number): ScorecardSchool | undefined {
  return localSchools.find((s) => s.id === id);
}

/**
 * Queries the public U.S. Department of Education College Scorecard API live
 * for any four-year university not in the bundled 198-school snapshot.
 */
export async function searchLiveScorecard(query: string): Promise<ScorecardSchool[]> {
  const q = query.trim();
  if (q.length < 2) return [];
  const fields = [
    "id",
    "school.name",
    "school.city",
    "school.state",
    "school.ownership",
    "latest.student.size",
    "latest.cost.tuition.in_state",
    "latest.cost.tuition.out_of_state",
    "latest.cost.attendance.academic_year",
    "latest.cost.avg_net_price.overall",
    "latest.aid.pell_grant_rate",
    "latest.aid.median_debt.completers.overall",
    "latest.earnings.10_yrs_after_entry.median",
  ].join(",");

  const url = `https://api.data.gov/ed/collegescorecard/v1/schools.json?api_key=DEMO_KEY&school.degrees_awarded.predominant=3&school.name=${encodeURIComponent(
    q
  )}&fields=${fields}&per_page=10`;

  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`College Scorecard API returned HTTP ${res.status}`);
  }
  const json = (await res.json()) as { results?: Record<string, unknown>[] };
  const results = json.results ?? [];
  return results
    .filter((r) => typeof r["school.name"] === "string")
    .map((r) => ({
      id: Number(r.id),
      name: String(r["school.name"]),
      city: String(r["school.city"] ?? ""),
      state: String(r["school.state"] ?? ""),
      ownership:
        r["school.ownership"] === 1
          ? "public"
          : r["school.ownership"] === 2
          ? "private-nonprofit"
          : "private-for-profit",
      size: typeof r["latest.student.size"] === "number" ? r["latest.student.size"] : null,
      tuitionInState:
        typeof r["latest.cost.tuition.in_state"] === "number" ? r["latest.cost.tuition.in_state"] : null,
      tuitionOutOfState:
        typeof r["latest.cost.tuition.out_of_state"] === "number"
          ? r["latest.cost.tuition.out_of_state"]
          : null,
      costOfAttendance:
        typeof r["latest.cost.attendance.academic_year"] === "number"
          ? r["latest.cost.attendance.academic_year"]
          : null,
      avgNetPrice:
        typeof r["latest.cost.avg_net_price.overall"] === "number"
          ? r["latest.cost.avg_net_price.overall"]
          : null,
      pellRate:
        typeof r["latest.aid.pell_grant_rate"] === "number" ? r["latest.aid.pell_grant_rate"] : null,
      medianDebt:
        typeof r["latest.aid.median_debt.completers.overall"] === "number"
          ? r["latest.aid.median_debt.completers.overall"]
          : null,
      medianEarnings10Yr:
        typeof r["latest.earnings.10_yrs_after_entry.median"] === "number"
          ? r["latest.earnings.10_yrs_after_entry.median"]
          : null,
    }));
}
