# 01: Serve the site from Vercel

**What to build:** The site a Visitor sees today runs on Vercel at the `*.vercel.app` URL, unchanged. Static export is removed, but every page that is static now stays static. A push to `main` deploys to Production only after the GitHub checks pass. Every PR gets a Preview deploy. The CI page checks no longer scan the export folder. They start the production server and fetch the pages over HTTP, with the same v1 rules: no `[[TODO`, the Resume exists, the home page is indexable, and the Styleguide is noindex. Cache Components and Partial Prefetching stay off (ADR-0001, ADR-0002). Image optimization stays off.

The GitHub Pages deploy keeps running until ticket 02 replaces it with a redirect, so the old URL never breaks in between.

Spec: `.scratch/portfolio-v1.1/spec.md` (Hosting and build). ADR-0002.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [x] Static export setting removed. `npm run build` passes and reports the home page and the Styleguide as static.
- [x] Page checks run against `next start` over HTTP. Each v1 rule is verified to fail on bad input and pass on good input.
- [x] The server started for the checks is always stopped, even when a check fails.
- [x] The GitHub Pages deploy still works until ticket 02. Note: it no longer has an export folder to upload, so decide with the Owner whether to keep a last static build or pause Pages until 02.
- [x] Find out whether Vercel can still make Production deploys wait for GitHub checks, and how to set it up. Otherwise, document branch protection on `main` as the fallback.
- [x] Owner steps documented (README "Deploy" and in the ticket comment): create the Vercel project from this repo, turn on waiting for checks, note the `*.vercel.app` URL in BRIEF §8.
- [x] Every mention of the export folder removed from `.gitignore`, scripts and docs, except where 02 still needs one.
- [x] `npm run lint`, `npm test` and `npm run build` pass locally.
- [x] Explanation (in Thai) of what changes when there is a server, and how to read a failed check.

## Comments

- 2026-12-04: Implemented on `v1.1-contact-form` (not committed yet). Waiting for the Owner's Vercel setup and the step-5 check below.
  - **Config**: `output: "export"` removed from `next.config.ts`. `images.unoptimized` stays. `cacheComponents` / `partialPrefetching` stay off. `npm run build` lists `/`, `/styleguide`, `/_not-found` and `/icon.svg` as `○ (Static)`.
  - **Checks**: `scripts/check-output.sh` with no argument needs a build (`.next/BUILD_ID`), starts `next start -p 3100`, waits up to 30 s, then fetches `/`, `/styleguide` and `/resume.pdf`. With a URL argument it checks that running site instead (e.g. a Vercel Preview). Same v1 rules, plus a non-200 home page or Styleguide now fails. The `/privacy` rule comes with ticket 03. A `trap ... EXIT` always kills the server. It runs the `next` binary with `node` directly (not `npx`), so the saved PID is the server itself.
  - **Verified locally**: a real build passes (exit 0) and port 3100 is closed afterwards. Against a fake server, each fault fails alone with its own message: `[[TODO` on the home page, noindex on the home page, Styleguide without noindex, Styleguide 404, Resume 404. All at once report together. With `public/resume.pdf` moved away, the real `next start` run fails (exit 1) and the server is still stopped.
  - **GitHub Pages (Owner decision)**: paused. The upload and deploy steps are removed from `ci.yml`. Pages keeps serving the last v1 deploy, so the old URL doesn't break, until ticket 02 deploys the redirect. Ticket 02 adds back a Pages job with `pages: write` and `id-token: write`.
  - **Waiting for checks**: Vercel still has this as **Deployment Checks** (Settings → Build and Deployment → Deployment Checks → Add Checks → GitHub → the `check` job). It needs automatic Production aliasing on. Production deploys are built but not made live until the checks pass. Source: https://vercel.com/docs/deployment-checks. The docs only say "custom domains", so the Owner checks once that it also holds the `*.vercel.app` URL. Fallback: a GitHub ruleset on `main` that requires a PR and the `check` status. Both are written in README "Deploy".
  - **Export folder mentions removed** from `.gitignore`, `eslint.config.mjs`, `ci.yml`, `scripts/check-output.sh`, README and CLAUDE.md. Left unchanged as history: v1 tickets, `.scratch/portfolio-v1/spec.md`, ADR-0001, `docs/course/portfolio-course.html`. The `CLAUDE.md` roadmap note ("Until the Vercel migration ticket is merged…") becomes out of date once this merges.
  - **Owner steps**:
    1. Vercel → Add New… → Project → import this repo (preset Next.js, defaults) → Deploy.
    2. Settings → Environments → Production: automatic aliasing on.
    3. Settings → Build and Deployment → Deployment Checks → Add Checks → GitHub → `check`.
    4. Put the `<project>.vercel.app` URL in BRIEF §8 (replaces the `[[TODO` there).
    5. After merging to `main`: confirm the Production URL keeps the old version until CI `check` is green. If not, add the GitHub ruleset fallback.

### คำอธิบาย (ภาษาไทย)

**เมื่อมี server แล้วอะไรเปลี่ยนไปบ้าง**
- ก่อนหน้านี้ `output: 'export'` ทำให้ `npm run build` ได้ไฟล์ HTML สำเร็จรูปในโฟลเดอร์ `out/` แล้ว GitHub Pages ก็แค่ส่งไฟล์พวกนั้นไปให้เบราว์เซอร์ ไม่มีโค้ดของเรารันตอนมีคนเข้าเว็บ
- ตอนนี้ build ได้โฟลเดอร์ `.next/` ซึ่ง `next start` (บนเครื่องเรา) หรือ Vercel (บนเว็บจริง) ใช้รันเป็น server ทำให้ใน ticket ถัดๆ ไปเขียน Server Action ได้ คือโค้ดที่รันบน server ตอนมีคนกดส่งฟอร์ม
- หน้าที่ข้อมูลไม่เปลี่ยน ยังถูก render ไว้ล่วงหน้าตอน build เหมือนเดิม ดูได้จากผล `npm run build` ถ้าหน้าไหนมี `○ (Static)` แปลว่าเป็น static ถ้าวันหนึ่งกลายเป็น `ƒ (Dynamic)` แปลว่าหน้านั้นจะรันใหม่ทุกครั้งที่มีคนเข้า ให้หยุดดูก่อนว่าเราตั้งใจหรือเปล่า
- การตรวจหน้าเว็บจึงเปลี่ยนจากค้นไฟล์ใน `out/` มาเป็นเปิด server จริง แล้วขอหน้าเว็บด้วย `curl` เหมือนที่เบราว์เซอร์ทำ ผลที่ได้จึงตรงกับสิ่งที่ Visitor เห็นจริงมากกว่าเดิม

**วิธีอ่าน check ที่ไม่ผ่าน**
1. ใน GitHub ไปที่แท็บ Actions เลือก run ที่เป็นสีแดง แล้วเปิด job `check`
2. ดูกล่อง "Annotations" ด้านบน แต่ละบรรทัด `::error::` จะบอกทั้งปัญหาและวิธีแก้ เช่น `Resume missing: GET /resume.pdf returned HTTP 404. Add public/resume.pdf.`
3. ถ้าแดงที่ step `Check pages` แต่ไม่มี annotation ให้เปิด log ของ step นั้น ถ้าเห็น `next start exited before it was ready` ตามด้วย log ของ server แปลว่า server เปิดไม่ขึ้นเลย ให้แก้จาก log นั้น
4. ลองซ้ำในเครื่องได้ด้วย `npm run build` แล้วตามด้วย `bash scripts/check-output.sh` หรือตรวจ Preview ของ Vercel ตรงๆ ด้วย `bash scripts/check-output.sh https://<preview-url>`
5. ระหว่างที่ `check` ยังไม่ผ่าน Vercel จะ build Production ไว้แต่ยังไม่ขึ้นเว็บจริง เว็บจริงจะยังเป็นเวอร์ชันเก่าที่ผ่าน check แล้ว
