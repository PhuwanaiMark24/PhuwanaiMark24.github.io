# 02: Redirect GitHub Pages to Vercel

**What to build:** A Recruiter who opens `https://phuwanaimark24.github.io`, or any path on it (for example `/resume.pdf` or `/#projects`), lands on the same place on the Vercel URL. GitHub Pages no longer builds the Next.js app. Its job deploys only a tiny redirect folder: a home page and a 404 page, each with a meta refresh and a canonical link to the Vercel URL. The 404 page keeps the path and the hash. The redirect pages need no JavaScript for the basic redirect.

Spec: Hosting and build. ADR-0002 (Consequences: old URL).

**Blocked by:** 01 (the Vercel URL must exist)

**Status:** ready-for-agent

- [x] The old home URL redirects to the Vercel home page.
- [x] An old deep path (e.g. `/resume.pdf`) redirects to the same path on Vercel. If keeping the path needs a small script, the meta refresh still sends the Visitor to the Vercel home page.
- [x] The redirect pages are noindex and have a canonical link to Vercel, so search engines move to the new URL.
- [x] The Pages job runs only on `main` and only after the CI checks pass, like before.
- [x] Owner steps documented: after this merges, update the URL in the Resume, the GitHub profile and README.
- [x] `npm run lint`, `npm test` and `npm run build` pass locally.
- [x] Explanation (in Thai) of how a meta refresh and a 404 page redirect work on GitHub Pages.

## Comments

- 2026-12-04: Implemented on `v1.1-contact-form` (not committed yet). Goes live with tickets 01 and 03–06 when the branch merges (Owner decision: no separate PR).
  - **Page**: `pages-redirect/index.html` (outside `public/`, so Vercel never serves it). An inline script in `<head>` runs `location.replace("https://phuwanai-mark24-github-io.vercel.app" + pathname + search + hash)`. After it, `<meta http-equiv="refresh" content="0; url=https://phuwanai-mark24-github-io.vercel.app/">` sends a Visitor without JavaScript to the Vercel home page. Also `robots noindex`, a canonical link to the Vercel home page, and a visible link in the body.
  - **One file (Owner decision)**: the home page and the 404 page must be identical, because `/#projects` reaches GitHub Pages as `/` (the browser never sends the hash). CI copies the file to `_site/index.html` and `_site/404.html`.
  - **CI**: new job `deploy-redirect` (`needs: check`, push to `main` only, `pages: write` + `id-token: write` + `contents: read`) → `upload-pages-artifact@v5` → `deploy-pages@v5`.
  - **Tests (TDD, seam: the redirect page file)**: `__tests__/pages-redirect.test.ts` runs the page's script with a fake `location`: `/resume.pdf`, `/#projects` and `/styleguide?ref=cv#color` keep their path, query and hash. It also checks the meta refresh target, `noindex` and the canonical link. Each test was red before the matching code.
  - **README**: "Live:" now shows `https://phuwanai-mark24-github-io.vercel.app` (true once the branch merges). "Deploy" explains the redirect and lists the Owner steps.
  - **Known limits**: an old v1 file URL such as `/index.html` or `/styleguide.html` is sent to the same path on Vercel, where it 404s (Next serves `/` and `/styleguide`). Only the home page and the Resume were ever shared, so this is accepted. Whether GitHub Pages serves the 404 page for every path, and whether the meta refresh fires, can only be checked by hand after the first deploy.
  - **Owner steps after merge**:
    1. Open `https://phuwanaimark24.github.io/resume.pdf` and `https://phuwanaimark24.github.io/#projects` and check they land on the same place on Vercel.
    2. Update the site URL in the Resume (`public/resume.pdf`) and on the GitHub profile. README is already updated.

### คำอธิบาย (ภาษาไทย)

**meta refresh คืออะไร**
`<meta http-equiv="refresh" content="0; url=...">` คือคำสั่งใน HTML ที่บอกเบราว์เซอร์ว่า "อีก 0 วินาทีให้ไปที่ URL นี้" ใช้ได้แม้ปิด JavaScript แต่ใส่ URL ได้แค่ค่าเดียวแบบตายตัว จึงพาไปได้แค่หน้าแรกของ Vercel บอกไม่ได้ว่าคนดูเปิด path ไหนมา

**script ช่วยเก็บ path ไว้ได้อย่างไร**
script ใน `<head>` รันก่อนถึง meta refresh มันอ่าน `location.pathname` (เช่น `/resume.pdf`), `location.search` (`?...`) และ `location.hash` (`#projects`) จาก URL ที่เปิดอยู่ แล้วต่อเข้ากับ URL ของ Vercel จากนั้นเรียก `location.replace(...)` ซึ่งต่างจากการกดลิงก์ตรงที่ไม่เพิ่มหน้าเก่าลงในประวัติ ปุ่ม Back จึงไม่ย้อนกลับมาเจอหน้า redirect ซ้ำ

**404 page ช่วยอะไร**
GitHub Pages มีไฟล์แค่ `index.html` กับ `404.html` ถ้ามีคนเปิด `/resume.pdf` ซึ่งไม่มีไฟล์อยู่จริงแล้ว GitHub Pages จะส่ง `404.html` มาแทน แต่ URL ในแถบที่อยู่ยังเป็น `/resume.pdf` เหมือนเดิม script จึงอ่าน path นั้นได้แล้วพาไปที่ `https://phuwanai-mark24-github-io.vercel.app/resume.pdf`

**ทำไมหน้าแรกต้องใช้ไฟล์เดียวกัน**
ส่วน `#projects` เบราว์เซอร์เก็บไว้เองและไม่ส่งไปที่ server ดังนั้น `/#projects` จะไปเปิด `index.html` ไม่ใช่ `404.html` หน้าแรกจึงต้องมี script แบบเดียวกัน CI เลย copy ไฟล์เดียวออกเป็นสองชื่อ

**noindex + canonical**
`noindex` บอก Google ไม่ให้เก็บหน้า redirect นี้ไว้ในผลค้นหา ส่วน `canonical` บอกว่าเนื้อหาตัวจริงอยู่ที่ Vercel เมื่อใช้สองอย่างนี้ด้วยกัน ผลค้นหาจะค่อยๆ ย้ายไปที่ URL ใหม่
