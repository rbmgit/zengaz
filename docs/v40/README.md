# ZENGAZ Indonesia V4.0
Extract the archive locally. Open START.html for the public and admin previews. On a design, choose a quantity and Minta penawaran grosir, then copy a multi-design shortlist. A copy action never sends a message. Preview data stays local. Admin previews include internal product data. Keep them private.

For a localhost preview use Node 24, npm ci, npm run build and npm run dev. See DEPLOYMENT.md for Pages and Supabase. Do not push to a production-linked branch.

|Location|Purpose|
|---|---|
|src, functions, public, data|Editable renderers, gateway, handler, scripts, original public derivatives and curated seed|
|scripts|Build, local preview and asset tooling|
|supabase|Original schema and seed, V3 migration and new 003_v4.sql|
|dist, build/functions|Generated Pages static output and compiled function|
|previews, screenshots|Offline HTML and real local Chromium captures|
|seo|Five Excel workbooks and research, crawl, structured data, measurement and growth reports|
|tests|Reproducible test programs and recorded results|
|originals, docs/approved, docs/audit|Private original photography, approved references and historical inspection evidence|
|docs/v21, docs/v30, docs/v31|Historical material only. Follow the root V4 guides.|
|SHA256SUMS|Integrity manifest for the packaged files|

Read PRODUCTION_READINESS.md before exposing any route. No deployment, external payment or production data write has taken place.
