# ADR-0003: ล็อกอิน /admin ด้วย Server Action + cookie (ไม่ใช้ Auth.js)

- สถานะ: **ยอมรับ (Owner ยืนยัน 9 ธ.ค. 2026)**
- เกี่ยวข้อง: ADR-0002 (ย้ายไป Vercel), CLAUDE.md ("ห้าม Route Handler/middleware ใน v1.1 ถ้าไม่มี ADR")

## บริบท
v2 มี `/admin` (ตารางแรก: Messages + Quotes) ที่ Owner ใช้คนเดียว อาจมีคนอื่นในอนาคต · Auth.js ต้องมี route handler `/api/auth/[...nextauth]` ซึ่งขัดกติกาปัจจุบัน

## ทางเลือก
- A Auth.js + GitHub — ได้ OAuth จริง แต่เพิ่มชิ้นส่วนมาก + ต้องยกเว้นกติกา
- **B Server Action + cookie เซ็นลายเซ็น (เลือก)** — ไม่มี route handler, โค้ดเล็ก
- C บริการภายนอก (Clerk ฯลฯ) — เร็วแต่เพิ่ม dependency ภายนอก

## การตัดสินใจ
เลือก **B1**: รหัสผ่านเดียวของ Owner
- ฟอร์มล็อกอินเป็น Server Action (`useActionState` เหมือน Contact form) · ตรวจรหัสผ่านฝั่งเซิร์ฟเวอร์ · cookie เซ็นลายเซ็น (httpOnly, secure, sameSite, อายุจำกัด)
- เช็กสิทธิ์ที่ฟังก์ชันเดียว `requireAdmin()` เรียกใน page/layout ของ `/admin` และทุก Server Action ที่แก้ข้อมูล (**ไม่พึ่ง middleware**)
- **Rate limit:** นับล็อกอินผิดในฐานข้อมูล แนวเดียวกับ `submission_attempts` · IP เก็บเป็นแฮชเกลือเท่านั้น ≤ 1 ชม. (PDPA)
- ความลับ: `ADMIN_PASSWORD_HASH` (หรือค่ารหัสผ่าน), `SESSION_SECRET` — server-only, ห้าม `NEXT_PUBLIC_`, ห้าม commit, ห้าม log · เพิ่มชื่อใน `.env.example`
- Zod schema เดียวสำหรับฟอร์มล็อกอิน
- ทดสอบ: mock `lib/db` ด้วย `vi.mock` · ไม่เรียกบริการจริง

## ผลที่ตามมา
- ไม่ต้องยกเว้นกติกา Route Handler/middleware · ไม่ขัด CLAUDE.md
- ไม่มี OAuth ในพอร์ต — เปลี่ยนเป็น A ภายหลังได้ที่จุด `requireAdmin()` พร้อม ADR ใหม่
- หลายผู้ใช้: ต้องเพิ่มตารางผู้ใช้ + แฮชรหัสผ่านทีหลัง (ยังไม่ทำ)
- ความเสี่ยง: รหัสผ่านเดียวถ้ารั่วต้องเปลี่ยนแล้ว deploy ใหม่ · ใช้รหัสผ่านยาวและสุ่ม
- ก่อนเขียนโค้ด: เช็ก `node_modules/next/dist/docs/` เรื่อง cookies, Server Action และการตรวจสิทธิ์ใน Next.js 16
- ตารางใหม่ (Messages, Quotes) ต้องมี migration: Claude Code สร้าง SQL, **Owner รัน** (dev ก่อน prod), ห้าม `drizzle-kit push`
