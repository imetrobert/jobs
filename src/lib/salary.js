// Salary filter on the Matches page (2026-12-02). Tested by scripts/check_jobs.mjs.
// Uses the higher end of the posted range. Values under 1,000 are hourly rates (x 2,080 hours a year).
// Other currencies are compared as written (rare in Montreal results), and an aggregator's estimate
// counts like a posted figure but is labelled "est." on the card.
export const SALARY_FLOORS = [0, 100000, 130000, 160000, 200000]

export function yearlyPay(job) {
  const v = Math.max(Number(job?.salary_max) || 0, Number(job?.salary_min) || 0)
  if (!v) return null
  return v < 1000 ? v * 2080 : v
}

// floor 0 = any. includeUnknown = keep roles that show no pay.
export function passesSalary(job, floor, includeUnknown) {
  if (!floor) return true
  const pay = yearlyPay(job)
  if (pay == null) return !!includeUnknown
  return pay >= floor
}
