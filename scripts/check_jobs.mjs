// Job Match checks: no network, no install needed. Run: node scripts/check_jobs.mjs
// Prints OK or the exact failing case. Runs in the Checks workflow and before the change-file robot keeps an edit.
import { execFileSync } from 'node:child_process'
import { readdirSync } from 'node:fs'
import { workdayPostedAt, stripHtml, looksRemote, extractWatchLinks } from './sources.js'
import { isBigBoardUrl } from './bigboards.js'
import { classifyResponse } from './verify-links.js'
import { titleSeniority, prefilterReason } from './scoring.js'
import { parseBoardUrl } from '../src/lib/boardUrl.js'
import { parseFollowUp, formatFollowUp, isFollowUpDue } from '../src/lib/followUp.js'
import { scoreBreakdown, compLevel, riskLevel, locationLabel } from '../src/lib/scoreBreakdown.js'
import { yearlyPay, passesSalary } from '../src/lib/salary.js'

const bad = []
const eq = (name, got, want) => { if (JSON.stringify(got) !== JSON.stringify(want)) bad.push(`${name}: got ${JSON.stringify(got)}, expected ${JSON.stringify(want)}`) }

// Every scan script parses (a typo here would only show up as a failed scan).
for (const f of readdirSync(new URL('.', import.meta.url)).filter(f => f.endsWith('.js'))) {
  try { execFileSync(process.execPath, ['--check', new URL(f, import.meta.url).pathname], { stdio: 'pipe' }) }
  catch (e) { bad.push(`scripts/${f} does not parse: ${String(e.stderr).split('\n').slice(0, 3).join(' ')}`) }
}

const now = new Date('2026-12-02T12:00:00Z')
eq('workday today', workdayPostedAt('Posted Today', now), '2026-12-02T12:00:00.000Z')
eq('workday 3 days', workdayPostedAt('Posted 3 Days Ago', now), '2026-11-29T12:00:00.000Z')
eq('workday 30+', workdayPostedAt('Posted 30+ Days Ago', now), '2026-11-02T12:00:00.000Z')
eq('workday junk', workdayPostedAt('garbage', now), null)
eq('strip html', stripHtml('<p>Hello <b>world</b>&amp; co</p>'), 'Hello world & co')
eq('remote yes', looksRemote('Remote - Canada'), true)
eq('remote no', looksRemote('Montreal, QC'), false)
eq('dead on 404', classifyResponse({ requestUrl: 'https://a.co/jobs/1', finalUrl: 'https://a.co/jobs/1', status: 404 }).status, 'dead')
eq('dead on closed text', classifyResponse({ requestUrl: 'https://a.co/jobs/1', finalUrl: 'https://a.co/jobs/1', status: 200, body: 'This job is no longer available' }).status, 'dead')
eq('seniority director', titleSeniority('Director, AI Strategy'), 'director')
eq('seniority junior', titleSeniority('Junior Analyst'), 'junior')
eq('prefilter junior for a senior profile', prefilterReason({ seniority: 'senior' }, { title: 'Junior Analyst', description: 'x' }), 'below seniority floor')
eq('prefilter keeps director', prefilterReason({}, { title: 'Director of AI', description: 'x' }), null)
eq('greenhouse board', parseBoardUrl('https://boards.greenhouse.io/cohere').kind, 'greenhouse')
eq('ashby board', parseBoardUrl('https://jobs.ashbyhq.com/lightspeed').slug, 'lightspeed')
eq('workday board', parseBoardUrl('https://sunlife.wd3.myworkdayjobs.com/Experienced-Jobs').kind, 'workday')

const fu = formatFollowUp('2026-12-09', 'Call Jane')
eq('follow-up round trip', parseFollowUp(fu), { date: '2026-12-09', note: 'Call Jane' })
eq('hand-written note kept', parseFollowUp('just a note'), { date: '', note: 'just a note' })
eq('follow-up due', isFollowUpDue('2026-12-01', new Date('2026-12-02T12:00:00')), true)
eq('follow-up not due', isFollowUpDue('2026-12-09', new Date('2026-12-02T12:00:00')), false)

eq('comp level', compLevel('above: pays well'), 'above')
eq('risk level', riskLevel('Moderate: some concern'), 'moderate')
eq('location label', locationLabel('onsite_close'), 'Close to Côte St-Luc')
const rows = scoreBreakdown({ score: 82, tier: 'strong', ats_keywords_covered: 'AI; strategy; change', ats_keywords_missing: 'SQL', location_fit: 'remote_montreal', overqualification_risk: 'high: VP title for a manager role.', comp_assessment: 'below: range under your floor.' })
eq('breakdown labels', rows.map(r => r.label), ['Overall fit', 'Screening keywords', 'Location', 'Seen as overqualified', 'Pay vs your floor'])
eq('breakdown verdicts', rows.map(r => r.ok), [true, true, true, false, false])
eq('keywords text', rows[1].value, '3 of 4 already in your profile (missing: SQL)')
eq('empty job gives no rows', scoreBreakdown({}), [])

eq('yearly pay', yearlyPay({ salary_min: 120000, salary_max: 150000 }), 150000)
eq('hourly becomes yearly', yearlyPay({ salary_max: 60 }), 124800)
eq('no pay', yearlyPay({}), null)
eq('passes floor', passesSalary({ salary_max: 150000 }, 130000, false), true)
eq('below floor', passesSalary({ salary_max: 120000 }, 130000, true), false)
eq('unknown pay kept when asked', passesSalary({}, 130000, true), true)
eq('unknown pay dropped', passesSalary({}, 130000, false), false)
eq('any pay', passesSalary({}, 0, false), true)


// Big boards are skipped; company pages are kept.
eq('big board linkedin', isBigBoardUrl('https://www.linkedin.com/jobs/view/123'), true)
eq('big board indeed ca', isBigBoardUrl('https://ca.indeed.com/viewjob?jk=1'), true)
eq('big board glassdoor', isBigBoardUrl('https://www.glassdoor.ca/job-listing/x'), true)
eq('company page kept', isBigBoardUrl('https://careers.telus.com/job/123'), false)
eq('lookalike kept', isBigBoardUrl('https://indeedlike.example.com/job/1'), false)
eq('bad url kept', isBigBoardUrl('not a url'), false)
// Careers-page watcher picks job links and ignores menus.
const page = '<a href="/about">About us today</a><a href="/careers/jobs/1234-director-ai">Director, AI Strategy</a><a href="/careers/jobs/1234-director-ai#x">Director, AI Strategy</a><a href="/careers">Careers</a><a href="https://other.com/job/99">Head of Digital Transformation</a><a href="/jobs?page=2">Search jobs</a>'
eq('watch links', extractWatchLinks(page, 'https://acme.com/careers').map(l => l.title), ['Director, AI Strategy', 'Head of Digital Transformation'])
eq('watch link url', extractWatchLinks(page, 'https://acme.com/careers')[0].url, 'https://acme.com/careers/jobs/1234-director-ai')
eq('watch empty page', extractWatchLinks('<div id="root"></div>', 'https://acme.com/careers'), [])

if (bad.length) { console.log('PROBLEMS:\n - ' + bad.join('\n - ')); process.exit(1) }
console.log('OK: scan helpers, follow-ups, score breakdown and salary filter behave as expected')
