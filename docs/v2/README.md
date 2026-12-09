# docs/v2 — เอกสารวางแผน v2 "Room story"

คัดลอกจาก Claude Project (9 ธ.ค. 2026) เพื่อให้ Claude Code อ่านได้ ยังไม่ commit — Owner อ่านก่อน

อ่านตามลำดับ:
1. `DESIGN-v2.md` — กติกาดีไซน์ v2 (ยอมรับแล้ว) + ข้อยกเว้นจาก DESIGN.md เฉพาะชั้นเล่าเรื่อง
2. `grill-log-2026-12-09.md` — ผล grill 5 ข้อ
3. `v2-decisions-2026-12-08.md` — 18 คำตอบตัดสินใจ + ตาราง motion ต่อฉาก
4. `v2-content-draft.md` — ข้อความบนเว็บ (คำคม, โพลารอยด์, ไทม์ไลน์, Contact)
5. `v2-tickets-draft.md` — ร่าง ticket รอบ 1/2/3
6. `figma-and-assets.md` — ค่าสี/ฟอนต์/ขนาดจาก Figma + ไฟล์ภาพใน `public/story/rooms/`
7. `../adr/0003-admin-auth.md` — ADR Auth (Server Action + cookie)

**โค้ด v1 ที่ค้างอยู่ (ticket 03, 9 ธ.ค. 2026):** หลัง `/` กลายเป็น story ไม่มีหน้าไหน render `components/Hero.tsx`, `About.tsx`, `Projects.tsx`, `content/about.ts`, `content/projects.ts` · Hero และ About ไม่มีเทสต์แล้ว (เทสต์ของ home ถูกย้ายไป `/skip` หรือลบ) · Projects และ `content/projects.ts` ยังมี `projects.test.ts` กับ `project-status.test.tsx` · ยังไม่ลบ รอตัดสินใจตอนรอบ 3 (ใช้ซ้ำในโลกโปรเจกต์ หรือลบทิ้ง)

Mockup: Figma ResumeV2 (`a8YxaurnH4hbl1bedA2Ioo`) บอร์ด "Mockups v2 (stationery concept)"
ภาพห้อง: `D:\Projects\V2Pic` (base1–5, room-b-shelf, room-c-board, room-d-desk, room-n-notebook; WebP 2560 px)
