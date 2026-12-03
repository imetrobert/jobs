# jobs (Job Match) — read this first, it is the map

Private job matcher at jobs.imetrobert.com. React + Vite static site on GitHub Pages;
Supabase (shared project, `job_*` tables); a GitHub Actions scan (on demand only, via the in-app Refresh button) scores postings
with the Gemini free tier. Maintenance steps: `RUNBOOK.md`. Setup history: `SETUP.md`
(730 lines — read only the section you need, see the index below).

## Rules (non-negotiable)
- Free tier only. Never add a paid API dependency. Scan budget is capped
  (`MAX_SCORES_PER_RUN` / `SCORE_BATCH_SIZE`, at most 24 Gemini requests per run).
- Never commit secrets. The anon key is public by design; the service-role key lives
  only in GitHub Actions secrets.
- New Supabase tables: include explicit Data API grants in the same migration, and
  keep the `job_` prefix. Access is gated by `has_app_access('job')`.
- Do not scrape LinkedIn/Indeed. Fail open on link checks (never hide a real job).
- This repo is its own source of truth. Edit here; there is no upstream copy.

## Where things are
- UI: `src/components/*` (Jobs, JobCard, Applications, Profile, Sources, KeywordGaps)
- Scan pipeline: `scripts/run-job-scan.js` (entry), `sources.js` (incl. the careers-page watcher `fetchWatch`), `bigboards.js` (drops LinkedIn/Indeed links), `scoring.js`, `llm.js`,
  `verify-links.js`, `generate-digest.js`
- Edge function (cover letter/CV): `supabase/functions/generate-application/index.ts`
- DB: `supabase/schema.sql` + `supabase/migrations/`
- Workflows: `deploy.yml` (Pages, on push to main), `job-scan.yml` (manual only: the in-app Refresh button or Run workflow; no schedule)
- Weekly output: `docs/weekly-digest.md` (committed by the scan)

## SETUP.md index (grep the heading, do not read the whole file)
Why not LinkedIn/Indeed · 1 tables · 2 feed keys · 3 Gemini scorer · 5 repo secrets ·
6 profile · Getting past screening · 7 company boards · 8 Refresh button ·
Reading the results · Running costs · **When something goes wrong** (line ~640) · Layout

## Checks
`node scripts/check_jobs.mjs` (no install, no network): scan scripts parse, scan helpers, follow-ups, "Why this score" (`src/lib/scoreBreakdown.js`) and the salary filter (`src/lib/salary.js`). Runs in the Checks workflow. Run it after any change to `scripts/` or `src/lib/`.

## Cheap-change guide
- Step-by-step recipes for the usual edits: `docs/common-edits.md` (open it first).
- Copy/text change: edit the one component, commit to main, Pages redeploys (~1 min).
- Add a company board: Sources page in the app, no code change.
- Scan problem: Actions → Job scan → latest run log; then RUNBOOK.md.

If something breaks (red check, failed run, no access): `docs/if-something-breaks.md` (open it first).

Decisions and history (why things are the way they are; read only when asked why or before reversing a decision): `docs/HISTORY.md`.

## Free Claude (raw links only)
Big files are cut into ~25 KB pieces in `docs/chunks/` (index: `docs/chunks/INDEX.md`, rebuilt on every push by the "Chunks for free Claude" workflow). Never fetch a file over 30 KB whole: open the index, then only the piece you need. Edit the real file, never `docs/chunks/`.

## Handing Robert a fix (change files)
Never ask Robert to hand-edit a file on his iPhone. Give the fix as ONE change file (format and rules:
https://raw.githubusercontent.com/imetrobert/aiwithrobert-root/main/docs/CHANGE-FILES.md) and tell him to create it in this
repo as `changes/SHORT-NAME.txt`. The "Apply change file" workflow applies it all-or-nothing, runs this repo's checks
(`node scripts/check_jobs.mjs`), commits and restarts the build. Copy FIND text from the current file (or its docs/chunks piece), never from memory.
