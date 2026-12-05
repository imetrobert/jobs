# History and decisions (for free Claude)

Read this only to learn WHY something is the way it is, or before reversing a decision. The current rules and recipes are in `CLAUDE.md` and `docs/common-edits.md`; always open the real file before editing. Condensed on 2026-12-01 from Robert's working notes. This repo is public, so no personal, financial or account details are kept here. When a significant change is made, add one dated line at the end.

## What this is
jobs.imetrobert.com (repo imetrobert/jobs): private job matcher behind the shared login (app id `job`). A GitHub Actions scan scores postings with the Gemini free tier (at most 24 requests per run via MAX_SCORES_PER_RUN and SCORE_BATCH_SIZE). Free tier only; no LinkedIn or Indeed scraping (he uses those apps himself, so this app focuses on other sources); link checks fail open.

## Decisions and why
- Since 2026-11-30 the scan runs only when he asks (Refresh button or Run workflow), with no weekly schedule, so it never uses shared Gemini quota unasked.
- Refresh uses a fine-grained GitHub token saved in the browser (jobs repo only, Actions read/write, no expiry); the Jobs token box links to create a new one if rejected.
- Company boards are added on the Sources page, no code: SmartRecruiters, Ashby, Workable, Greenhouse and Workday boards work. Workday boards need the right site token (RUNBOOK section "A company board shows a red error"). Some employers have no readable feed (use email alerts). JSearch stays off.
- Workday postedOn is relative text, handled by workdayPostedAt(); a red error on Sources can be the stored error of an older scan, so run a new scan before debugging.
- Scan scripts fail early with a clear message if Supabase rejects the key. Tables keep the job_ prefix with explicit grants and has_app_access('job').

## 2026-12-02: audit fixes and quick wins
- Scan: list filters (.in) are sent in batches of 100 (inBatches). The confirmed-dead-link and deadline-expired lists grow every scan; past about 200 ids the request address is too long and the update failed with only a warning, so closed roles would have come back.
- Card: a failed status save is now shown (was silent).
- Quick wins: search box on Matches; "New" label and count for roles scored since the last visit; marking Applied sets a follow-up a week out unless one exists.
- No database change.

## 2026-12-02: checks, why-this-score, salary filter
- New Checks workflow and scripts/check_jobs.mjs (the repo had no automated checks).
- "Why this score" on each card: overall fit band, screening keywords covered, location, overqualification risk, pay vs floor (src/lib/scoreBreakdown.js; label helpers moved there from JobCard.jsx).
- Salary filter on Matches (src/lib/salary.js), remembered on the device.
- Robert does not want email notifications from this app.

## 2026-12-02: change-file robot
- Fixes from free Claude now arrive as change files pasted into changes/ (guide: docs/CHANGE-FILES.md in aiwithrobert-root). .github/workflows/apply-changes.yml calls the shared robot, which runs this repo's checks and restarts its build/deploy workflows. Robert never hand-edits code on the iPhone.

## 2026-12-03: focus on jobs not on LinkedIn or Indeed
He already searches LinkedIn and Indeed himself, so the app now drops postings whose link is on those (and similar) big boards, can watch the careers page of an employer that has no job feed, and has a star for employers he would leave for (their matches rank higher and are labelled). Direct company boards are usually also on LinkedIn and Indeed, so they win on timing rather than exclusivity; the watcher and public-sector or niche boards are where genuinely different jobs come from. Not built yet: learning from dismissed roles, adjacent-title search, public tenders.

## 2026-12-03: "no access" screen
- An account signed in without a grant for this app used to see an empty app (the database already hid all data through has_app_access). The app now checks has_app_access on sign-in and shows a "no access" message with Sign out instead (React apps: src/components/AccessGate.jsx wrapping the signed-in routes; Claims: enterApp() in index.html). The public invoice link stays open. Found when the separate administrator login (platform admin only, no app grants) opened the ETF app empty.
- 2026-12-03: new .github/workflows/red-log.yml: when any workflow here fails, the shared robot in aiwithrobert-root writes its error lines to docs/LAST-RED-RUN.md (free Claude reads that instead of Robert copying logs). Change files may use REPLACE ALL IN (same text in many files). The robot now builds the app (vite build) before keeping a change, so a broken quote or import is refused.
- 2026-12-04: Pages deploy tries a second time after 30 s when GitHub cannot see the uploaded site yet ("No artifacts named github-pages", seen twice in the marketplace repo).
- 2026-12-05: "Clean merged branches" now also runs by itself every Sunday (same file in every repo) and never deletes restore/* branches; before, it only ran when tapped, so about 30 merged branches had piled up across the repos.
- 2026-12-05: first live change-file robot run in this repo (test from the final audit): applied, checked and committed by the robot.
