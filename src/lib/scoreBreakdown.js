// "Why this score" breakdown on each job card (2026-12-02), built only from what the scorer already
// stores (no re-scoring). Also holds the small label helpers the card uses. Tested by scripts/check_jobs.mjs.

// Score bands, as given to the scorer in scripts/scoring.js.
export const TIER_BANDS = {
  exceptional: '90-100: reads as though it were written for you',
  strong: '75-89: clearly qualified, likely an interview',
  possible: '55-74: plausible, one of many candidates',
  stretch: '35-54: missing something material, a long shot',
  poor: 'under 35: hidden from the list',
}

// The scorer writes "above: <reasoning>"; pull the verdict off the front, tolerating a shape change.
export function compLevel(text) {
  const m = String(text || '').match(/^\s*(above|at|below|unclear)\b/i)
  return m ? m[1].toLowerCase() : 'unclear'
}

// The scorer writes "moderate: <reasoning>".
export function riskLevel(text) {
  const m = String(text || '').match(/^\s*(none|low|moderate|high)\b/i)
  return m ? m[1].toLowerCase() : 'unknown'
}

// Short label for the location_fit badge, in step with the LOCATION FIT section of scripts/scoring.js.
export function locationLabel(fit) {
  switch (fit) {
    case 'remote_montreal': return 'Remote · Montreal OK'
    case 'onsite_close': return 'Close to Côte St-Luc'
    case 'onsite_far': return 'Montreal · farther out'
    case 'remote_unclear': return 'Remote · Canada unclear'
    case 'not_montreal': return 'Not Montreal · no remote'
    default: return null
  }
}

const terms = s => String(s || '').split(';').map(t => t.trim()).filter(Boolean)
const firstSentence = s => String(s || '').replace(/^\s*\w+\s*:\s*/, '').split(/(?<=[.!?])\s/)[0].trim()

// One row per factor: { label, value, ok } where ok is true (helps), false (hurts) or null (neutral/unknown).
export function scoreBreakdown(job) {
  const rows = []
  if (job.score != null) {
    rows.push({ label: 'Overall fit', value: `${job.score}/100, ${job.tier} (${TIER_BANDS[job.tier] || ''})`, ok: job.score >= 75 ? true : job.score < 55 ? false : null })
  }
  const covered = terms(job.ats_keywords_covered), missing = terms(job.ats_keywords_missing)
  if (covered.length + missing.length) {
    const share = covered.length / (covered.length + missing.length)
    rows.push({
      label: 'Screening keywords',
      value: `${covered.length} of ${covered.length + missing.length} already in your profile` + (missing.length ? ` (missing: ${missing.slice(0, 4).join(', ')}${missing.length > 4 ? '…' : ''})` : ''),
      ok: share >= 0.7 ? true : share < 0.4 ? false : null,
    })
  }
  if (job.location_fit) {
    rows.push({ label: 'Location', value: locationLabel(job.location_fit) || job.location_fit, ok: ['remote_montreal', 'onsite_close'].includes(job.location_fit) ? true : job.location_fit === 'not_montreal' ? false : null })
  }
  if (job.overqualification_risk) {
    const r = riskLevel(job.overqualification_risk)
    rows.push({ label: 'Seen as overqualified', value: `${r === 'unknown' ? 'unclear' : r} risk${firstSentence(job.overqualification_risk) ? ': ' + firstSentence(job.overqualification_risk) : ''}`, ok: r === 'none' || r === 'low' ? true : r === 'high' ? false : null })
  }
  if (job.comp_assessment) {
    const c = compLevel(job.comp_assessment)
    rows.push({ label: 'Pay vs your floor', value: `${c === 'unclear' ? 'unclear' : c + ' your floor'}${firstSentence(job.comp_assessment) ? ': ' + firstSentence(job.comp_assessment) : ''}`, ok: c === 'above' || c === 'at' ? true : c === 'below' ? false : null })
  }
  return rows
}
