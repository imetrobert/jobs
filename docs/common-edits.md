# Common edits — recipes (Job Match, jobs.imetrobert.com)

Edit the one file named, commit to main. The site redeploys on push (Actions → Deploy to GitHub
Pages). Scan changes take effect on the next run (Actions → Job scan → Run workflow).
Free tier only; never commit a secret.

## 1. Add or fix a company board
No code. App → Sources tab → paste the employer's careers page address; it detects the type
(ashby, greenhouse, workable, smartrecruiters, workday) and token. To fix a wrong one, Remove
it and add it again. Red errors clear on the next scan. Seed list: `supabase/migrations/20261115000000_seed_company_boards.sql`.

## 2. Change your profile, resume or target roles
No code. App → Profile tab. The scoring reads it on every scan.

## 3. Change how jobs are scored or what counts as a fit
`scripts/scoring.js`: the `SYSTEM` prompt (the recruiter instructions, including the location
tiers `remote_montreal`, `onsite_close`, `onsite_far`, `remote_unclear`, `not_montreal`) and the
`ASSESSMENT` object. Change wording only; keep the JSON field names the UI reads
(`score`, `location_fit`, `ats_keywords_covered`, `ats_keywords_missing`).

## 4. Change the AI model (scan errors like 404, "model not found", quota 0)
`scripts/llm.js`: the list `DEFAULT_GEMINI_CHAIN`. Gemini names are retired often and a pinned
name can silently route elsewhere (see the comment in that file). Without touching the code, add a line
`GEMINI_MODEL_CHAIN: gemini-3.5-flash-lite,gemini-3.1-flash-lite` (comma list) or `GEMINI_MODEL: <one model>`
to the `env:` block of the scan step in `.github/workflows/job-scan.yml` (the workflow does not set them today).
Key: secret `GEMINI_API_KEY`.

## 5. Change how many jobs are scored per scan (free-tier budget)
`.github/workflows/job-scan.yml`: `MAX_SCORES_PER_RUN` (default 120) and `SCORE_BATCH_SIZE`
(default 5) near the `env:` block. Requests = max / batch, so keep it at or below 24. Also settable
when you press Run workflow.

## 6. Turn the weekly scan back on (or change when it runs)
`.github/workflows/job-scan.yml`: it has no schedule (removed 2026-12-01 to save the shared Gemini quota). To restore Mondays 11:00 UTC, add under `on:` above `workflow_dispatch:`:
```
  schedule:
    - cron: '0 11 * * 1'
```
Cron is in UTC. A scan costs at most 24 Gemini requests.

## 7. Add a new job source type
`scripts/sources.js` (one fetcher per kind, returns postings in the common shape). Then register the
kind where the Sources tab lists types (`src/components/Sources.jsx`) and in the database check
constraint if one exists (see how `20261025000000_add_workday_source_kind.sql` did it).
Do NOT scrape LinkedIn or Indeed.

## 8. Change what the page shows
`src/components/Jobs.jsx` and `JobCard.jsx` (list and card), `Applications.jsx` (tracker),
`KeywordGaps.jsx`, `Profile.jsx`, `Layout.jsx` (menu). Text changes: edit the string there.

## 9. Add a database table or column
A new migration file in `supabase/migrations/` (name `YYYYMMDDHHMMSS_what.sql`) AND mirror it in
`supabase/schema.sql`. Tables start with `job_`. In the same file: `enable row level security`, a
policy using `has_app_access('job')` and explicit grants to `authenticated`. Run it in the Supabase
SQL editor. Never apply a destructive change without exporting first.

## 10. Check it works after any change
Actions: latest Job scan and Deploy runs are green; open jobs.imetrobert.com, Jobs tab loads;
`docs/weekly-digest.md` has a recent date after a scan.

## Matches page quick wins (added 2026-12-02)
- Search box (title, company, place) and the "New" label for roles scored since the last visit
  (`LAST_VISIT_KEY` in `src/components/Jobs.jsx`, stored on the device).
- Setting a role to Applied sets a follow-up a week later unless one exists (`setStatus` in
  `src/components/JobCard.jsx`; change 7 there). Status save errors are shown on the card.
- The scan sends long id lists in batches of 100 (`inBatches` in `scripts/run-job-scan.js`); use it for
  any new `.in(...)` on a list that can grow.

## "Why this score" and the salary filter (added 2026-12-02)
- "Why this score" on each card is built from what the scorer already stores (no re-scoring):
  `src/lib/scoreBreakdown.js` (score bands `TIER_BANDS` mirror the bands in `scripts/scoring.js`;
  keep them equal). Thresholds for ✓ / ✕ are in `scoreBreakdown()`.
- Salary filter on Matches: `src/lib/salary.js` (`SALARY_FLOORS` = the choices; hourly figures under
  1,000 are multiplied by 2,080). The choice is remembered on the device.
- No email notifications from this app, by Robert's choice.
- After any change: `node scripts/check_jobs.mjs`.

## Jobs not on LinkedIn or Indeed, careers-page watcher, priority employers
- The app is meant for jobs he does NOT already see on LinkedIn or Indeed. `scripts/bigboards.js` (`BIG_BOARD_NAMES`) drops any posting whose apply link is on linkedin, indeed, glassdoor, ziprecruiter, monster, workopolis or simplyhired, right after the dedupe step in `scripts/run-job-scan.js`. Add a site by adding its name to that list; turn it off for a run with the env value `SKIP_BIG_BOARDS=off`. Adzuna and Jooble mostly repeat those big boards: disable them on the Sources page if the list feels familiar.
- Employer with no job feed: on Sources choose "Careers page (no feed)" and paste the careers page address (kind `watch`, adapter `fetchWatch` in `scripts/sources.js`). Each scan reads the job-looking links on the page (`extractWatchLinks`, tuned by `JOB_HREF` and `NAV_TEXT`) and the first 15 posting pages. A page that builds its list in the browser shows a red error on Sources: add the employer's real board (Workday, Greenhouse...) instead.
- Priority employer: tap the star on Sources (`job_sources.priority`). On Matches its roles rank as if they scored 8 points higher (`PRIORITY_BONUS` in `Jobs.jsx`) and carry a "Priority" label; the score itself never changes.
- Needs the migration `supabase/migrations/20261203160000_job_sources_watch_priority.sql` (new kind and the priority column). Test: `node scripts/check_jobs.mjs`.
