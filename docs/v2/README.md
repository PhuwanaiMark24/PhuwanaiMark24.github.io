# docs/v2 — บันทึกการตัดสินใจของ v2 "Room story"

v2 ขึ้นจริงแล้ว (tag `v2.0.0`, 11 ธ.ค. 2026) โฟลเดอร์นี้เก็บไว้เป็นหลักฐานว่าตัดสินใจอะไรไปและเพราะอะไร ไม่ใช่แผนที่ต้องทำต่อ โค้ดและ ticket หลายที่อ้างถึงไฟล์เหล่านี้ จึงยังไม่ลบ

อ่านตามลำดับ:
1. `DESIGN-v2.md` — กติกาดีไซน์ของชั้นเล่าเรื่อง และข้อยกเว้นจาก `DESIGN.md` **ยังใช้อยู่** และ v3 จะต่อยอดจากไฟล์นี้
2. `grill-log-2026-12-09.md` — ผล grill 5 ข้อ
3. `v2-decisions-2026-12-08.md` — คำตอบตัดสินใจ 18 ข้อ และตาราง motion ต่อฉาก
4. `v2-content-draft.md` — ข้อความบนเว็บ (คำคม โพลารอยด์ ไทม์ไลน์ Contact) ข้อความจริงตอนนี้อยู่ใน `content/story.ts`
5. `v2-tickets-draft.md` — ร่าง ticket ตอนเริ่ม ของจริงอยู่ใน `.scratch/v2-story/issues/` (28 ticket) ไฟล์นี้ไม่ตรงกับของจริงแล้ว
6. `figma-and-assets.md` — ค่าสี ฟอนต์ ขนาดจาก Figma และรายชื่อไฟล์ภาพใน `public/story/rooms/`
7. `../adr/0003-admin-auth.md` — ADR ล็อกอิน `/admin` (ตกลงแล้ว ยังไม่ได้เขียนโค้ด)

สิ่งที่ปล่อยจริงกับรายการเช็กด้วยตา: `../RELEASE-v2.md`

**โค้ด v1 ที่ยังค้างอยู่:** `components/Hero.tsx`, `About.tsx`, `Projects.tsx` และ `content/about.ts` ไม่มีหน้าไหน render แล้ว ส่วน `content/projects.ts` ยังมีเทสต์ (`projects.test.ts`, `project-status.test.tsx`) และเป็นที่เก็บ `codeUrls` ของห้องโปรเจกต์ ยังไม่ลบ รอตัดสินใจ

Mockup: Figma ResumeV2 (`a8YxaurnH4hbl1bedA2Ioo`) บอร์ด "Mockups v2 (stationery concept)"
ภาพห้องต้นฉบับ: เก็บไว้นอก repo (repo เป็น public) ไฟล์ที่ใช้จริงอยู่ใน `public/story/`
