# Project Tracker — Kipato

| Date | Morning Plan | Evening Log | Sprint Summary |
|---|---|---|---|
| 2026-09-01 | Scaffold repo, start backend core | Scaffold complete; backend core in progress | Sprint 0 |
| 2026-09-04 | Review app end to end, fix what is broken | Fixed setup path (migrations, Dockerfile, seed hash), invisible dashboard total, real M-PESA parsing, offline sync, admin + verification APIs; 93 tests green | Sprint 1-2 |
| 2026-09-04 | Ship what was missing and get it deployed | Version control + public repo + working CI; shareable statement links; password reset; rate limiting that actually holds on serverless; bundle 735KB->242KB; live on Vercel + Neon | Sprint 2 complete |
| 2026-09-19 | Package for app stores on a $0 budget | Manifest upgraded (PNG + maskable icons, real brand mark replacing the placeholder favicon), Apple/mobile meta tags, `/.well-known/assetlinks.json`, `privacy.html`; signing key generated; Bubblewrap TWA project in `../store-packaging/kipato` producing signed APK/AAB; store listing copy drafted | Sprint 3 kickoff |
| 2026-09-19 | Store prerequisites | In-app account deletion (`DELETE /api/auth/me`, password re-check, cascades; Profile page section + confirm sheet); GitHub Release v1.0.0-android; PWA/store work deployed and verified with Google's asset-links checker | Sprint 3 |
| 2026-12-31 | Security check | The demo admin, whose password is public, could read the income of people who signed up for real: it now sees seeded workers only. A new password ends other sign-ins. Example secrets refused when live. Default limits raised so phones sharing one network address are not blocked | Upkeep |
