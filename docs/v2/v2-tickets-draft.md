# v2 — ร่าง ticket (แตกจาก grill 9 ธ.ค. 2026)

> ร่างสำหรับ `/to-spec` → `/to-tickets` · 1 ticket = 1 diff ที่อ่านจบในไม่กี่นาที · เก็บเป็นไฟล์ใน `.scratch/v2-story/` · ต้องผ่าน `npm test`, `npm run lint`, `npm run build` ก่อนจบทุก ticket
> ยาก: ★ CSS ล้วน · ★★ GSAP พื้นฐาน · ★★★ หลายชั้น/คำนวณ

## เตรียมก่อน
- [x] P1 v1 อยู่ใน Vercel `portfolio-v1` (branch `v1`)
- [x] P2 ภาพห้อง WebP 2560 px ≤ ~300 KB ครบ (room-d-desk.webp 81 KB; shelf 307 KB)
- [x] P3 ยืนยัน ADR-0003 และ `DESIGN-v2.md`
- [ ] P4 สแกนลายมือตัวอย่าง (ก่อนรอบ 2)
- [ ] P5 `[[TODO]]` ที่เหลือ: belief 2–3, เกม + หนังสือ (ก่อนรอบ 2)
- [ ] P6 เบลอข้อมูลส่วนตัวภาพ Capstone (ก่อนรอบ 3)
- [x] P7 v1.1 merge เข้า `main` แล้ว → แตก branch v2 ออกจาก `main`

## รอบ 1 — ปล่อยก่อน (ฉาก 0, 1, 5, 6 + chrome + Skip the tour)
| # | Ticket | ยาก |
|---|---|---|
| 1.01 | ตั้ง `@theme` token ของ story layer + ฟอนต์ E1 (`next/font`) + โครง `components/story/` | ★ |
| 1.02 | หน้า Skip the tour: เนื้อหาครบแบบนิ่งด้วย token v1 (fallback reduced-motion/ไม่มี JS) | ★ |
| 1.03 | Story shell: โครง scroll + โหลดภาพ lazy ทีละฉาก + จัดการ reduced-motion | ★★ |
| 1.04 | Chrome: แท็บโพสต์อิท 00–06 (คลิก/คีย์บอร์ด/aria), ปุ่มเสียง, ลิงก์ skip | ★★ |
| 1.05 | ฉาก 0: loading quote เดียว (ข้อ 1) + เส้นเย็บ + ปุ่ม Open the door | ★ |
| 1.06 | ฉาก 0: ลืมตา (เบลอ→คม + เปลือกตา) + เสียงประตู (หลังกด) + ซับไตเติลพิมพ์ดีด | ★★★ |
| 1.07 | ฉาก 1: กล้องเดินเข้าโต๊ะ + การ์ดบท + ลูกศร "come closer" | ★★★ |
| 1.08 | ฉาก 1: ซูมจอโน้ตบุ๊ก + โพลารอยด์โปรเจกต์ 3 ใบ (ข้อความ `v2-content-draft.md` §2) | ★★ |
| 1.09 | ฉาก 5: crossfade sunset→dusk→night + การ์ดไทม์ไลน์ 3 ใบ (stagger) + ป้ายเวลา + epigraph | ★★ |
| 1.10 | ฉาก 6: โคมไฟ (มืด→คลิก→ไฟเปิด) + จดหมาย Contact + epigraph | ★★ |
| 1.11 | ฉาก 6: เชื่อมฟอร์ม Contact เดิม (Server Action v1.1) กับดีไซน์จดหมาย + แสตมป์ Send + ป้าย resume.pdf | ★★ |
| 1.12 | QA รอบ 1: reduced-motion ทุกฉาก, มือถือ (ครอป), Lighthouse, `check-output.sh` | ★ |

## รอบ 2 — ฉาก 2, 3, 4
| # | Ticket | ยาก |
|---|---|---|
| 2.01 | ฉาก 2: สมุด + ข้อความหน้าสมุดแบบ rotate/skew + ซับไตเติล | ★★ |
| 2.02 | ฉาก 2: ลายมือ SVG เขียนทีละเส้น (stroke animation) | ★★★ |
| 2.03 | ฉาก 3: whip-pan หันซ้าย + ซูมทีละส่วน + epigraph | ★★★ |
| 2.04 | ฉาก 3: การ์ด PLAYING ติดหมุด + วงแหวนจอยเกม (ไม่ระบุแบรนด์) | ★★ |
| 2.05 | ฉาก 4: ซูมกระดาน → เกียรติบัตร + โพสต์อิทย้ายคอลัมน์ | ★★★ |
| 2.06 | ฉาก 4: ตราปั๊ม + การ์ดเล่าเรื่อง "How I work" + epigraph | ★★ |
| 2.07 | QA รอบ 2 | ★ |

## รอบ 3 — โลกขาวดำ + เครื่องปรุง + admin
| # | Ticket | ยาก |
|---|---|---|
| 3.01 | ประตูสู่โลกขาวดำ (ซูมเข้าจอ สีซีดตาม scroll) | ★★ |
| 3.02 | โลกโปรเจกต์ 3 ห้อง + ชี้แล้วสีกลับ (ภาพ Capstone เบลอแล้ว) | ★★ |
| 3.03 | motion เสริม: ฝุ่น/ลำแสง/ม่าน/โพลารอยด์ tilt | ★★ |
| 3.04 | `/admin`: Server Action ล็อกอิน + `requireAdmin()` + rate limit (ADR-0003) + ตาราง Messages | ★★★ |
| 3.05 | `/admin`: Quotes (CRUD) + ใช้ quotes ในฉาก (ข้อมูลตั้งต้น = คำคม 5 ข้อ) | ★★★ |
| 3.06 | QA/ปล่อยรอบ 3 + หัวข้อ "How this site evolved" | ★ |

## ข้อควรระวัง
- 1.03 ก่อนทุกฉาก · 1.04 ก่อน 1.05–1.10
- 3.04–3.05 ต้องมี migration → **Owner** รัน (dev ก่อน prod) · ไม่ใช้ `drizzle-kit push`
- ไม่ commit/push/ติดตั้งแพ็กเกจ (รวม GSAP) โดยไม่ถามก่อน
- `CLAUDE.md` ยังเขียนว่า v1.1 "in progress" → เสนออัปเดต roadmap note ให้ Owner อ่าน diff
