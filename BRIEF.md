# BRIEF — Personal Portfolio

> ✅ **อัปเดต 13 ธ.ค. 2026 — v2.0.0 "Room story" ขึ้นจริงแล้ว** (merge PR #8 เข้า `main` 11 ธ.ค., tag `v2.0.0`)
> - หน้าแรก `/` เป็นเรื่องเล่าที่เลื่อนอ่าน 7 ฉากในห้อง 2D ส่วน `/details` คือหน้าเว็บธรรมดาที่มีเนื้อหาเท่ากัน (ของเดิมชื่อ `/skip`)
> - หัวข้อ §5, §6, §9 และ §10 ด้านล่างปรับให้ตรงกับ v2 แล้ว ส่วน §5.1 (ข้อความ About) กับ §7 (ฟอร์มติดต่อ) ยังตรงกับของจริง
> - ที่ยังไม่ทำ: `/admin` (ตกลงแนวทางไว้ใน ADR-0003 แล้ว) และ v3 (ห้อง 3D กับ guestbook) ทั้งสองอย่างยังเป็นแผน
> - ข้อความบนเว็บจริงอยู่ใน `content/*.ts` ถ้าไฟล์นี้ไม่ตรงกับมัน ให้ถือ `content/*.ts` เป็นหลัก

> ประวัติ: v1.1 (Contact form + Vercel) เสร็จและ merge วันที่ 6 ธ.ค. 2026 เหตุผลเรื่อง hosting อยู่ใน `docs/adr/0002-move-to-vercel.md`

> ไฟล์นี้บอก "ทำอะไร เพื่อใคร" ส่วน "หน้าตาแบบไหน" อยู่ใน DESIGN.md
> ช่องที่เป็น `[[...]]` คือข้อมูลที่ยังต้องเติม ห้าม AI แต่งข้อมูลเหล่านี้ขึ้นเอง

## 1. เจ้าของเว็บ

- ชื่อที่แสดง: `Phuwanai Mark`
- ตำแหน่ง: **Full-Stack Developer (student)** (ค่า `role` ใน `content/site.ts`) เปลี่ยนจาก Frontend Developer ใน ticket **Title flip** (6 ธ.ค. 2026) หลัง Contact form ส่งข้อความจริงบน production ผ่านแล้ว (บันทึกลง DB + อีเมลถึง Owner) · ใช้ใน metadata ของหน้า, `/details` และชื่อบนการ์ดบทของฉาก 1
- Tagline (1 บรรทัด): `Building with AI agents — and still reading every line of the diff.`
- GitHub username: `PhuwanaiMark24`
- อีเมล: `phuwanaimark.work@gmail.com`

## 2. เป้าหมาย

เว็บ portfolio ที่ทำให้คนดูรู้ภายใน 10 วินาทีว่า:
1. เราคือใคร ทำอะไร (Full-Stack Developer (student))
2. มีงานอะไรให้ดู
3. ติดต่อหรือโหลด Resume ได้ทางไหน

เป้าหมายรอง: ตัวเว็บเองคือผลงานชิ้นแรก แสดงว่าเขียน Next.js + TypeScript ได้สะอาดและมีระบบ

## 3. กลุ่มผู้ชม

| กลุ่ม | ต้องการเห็น | สิ่งที่เว็บต้องมี |
|---|---|---|
| HR / บริษัท | ทักษะ ผลงาน ความเป็นมืออาชีพ | ปุ่มโหลด Resume เห็นได้ชัด, ลิงก์ GitHub |
| ลูกค้าฟรีแลนซ์ | ทำอะไรให้ได้ ติดต่อยังไง | งานที่มีผลลัพธ์ชัด, ช่องทางอีเมล |

## 4. ภาษาและน้ำเสียง

- เนื้อหาบนเว็บ: **ภาษาอังกฤษอย่างเดียว**
- น้ำเสียง: จริงจัง มืออาชีพ กระชับ ไม่โอ้อวด ไม่ใช้คำฟุ่มเฟือยแบบ "passionate", "cutting-edge", "rockstar"

## 5. โครงสร้างเว็บ

| หน้า | คืออะไร |
|---|---|
| `/` | **Room story** เลื่อนอ่านเป็นฉากๆ ในห้องเดียว มีแท็บบทที่ขอบขวา ปุ่ม "skip the tour" และปุ่มเปิดประตูที่ต้องกดก่อนเริ่ม |
| `/details` | เนื้อหาเดียวกับเรื่องเล่า แต่เป็นหน้าธรรมดาไม่มีแอนิเมชัน สำหรับ screen reader, คนปิด JavaScript และคนที่ไม่อยากเลื่อนดู |
| `/privacy` | นโยบายข้อมูลส่วนบุคคลของฟอร์มติดต่อ |
| `/styleguide` | token และ base component ไว้ตรวจตอนพัฒนา ไม่ใส่ลิงก์ ไม่ให้ index |

ฉากทั้ง 7 (ชื่อบทอยู่ใน `components/story/chapters.ts`)

| ฉาก | บท | เนื้อหา |
|---|---|---|
| 0 | Open the door | จอดำ คำคม ปุ่มเปิดประตู แล้วตื่นนอน |
| 1 | What I've built | โต๊ะ ซูมเข้าจอ laptop โลกขาวดำ พร้อมโปรเจกต์ 3 ชิ้น |
| 2 | I believe | สมุดลายมือของ Owner |
| 3 | What I'm into | ชั้นหนังสือ กรอบรูป หนังสือ และเรื่องเล่าจากจอยเกม |
| 4 | How I work | กระดาน kanban เกียรติบัตร Hackathon และโน้ตเหลือง |
| 5 | Where I've been | ท้องฟ้าเปลี่ยนจากเย็นเป็นมืด พร้อมไทม์ไลน์ |
| 6 | Let's talk. | โคมไฟ จดหมาย (ฟอร์มติดต่อ) ลิงก์ และ Resume |

ภาพห้องทำด้วย AI (Gemini) แล้ว Owner ปรับต่อ ต้องบอกเรื่องนี้ตรงๆ ถ้ามีคนถาม

**โค้ด v1 ที่ยังค้างอยู่:** `components/Hero.tsx`, `About.tsx`, `Projects.tsx` กับ `content/about.ts` ไม่มีหน้าไหน render แล้วตั้งแต่ v2 (เก็บไว้ก่อน รอตัดสินใจว่าจะใช้ซ้ำหรือลบ) หน้า v1 เดิม (Hero, About, Projects, Contact บนหน้าเดียว) ดูได้ที่ tag `v1.1.0` หรือ branch `v1`

## 5.1 เนื้อหา About (ของ v1.1 — ตั้งแต่ v2 ไม่ได้แสดงบนเว็บแล้ว เก็บไว้เผื่อใช้ซ้ำ)

**Paragraphs**

1. I'm a first-year computer engineering student who builds web apps with React, Next.js and TypeScript, and I'm learning the backend side too: a database, input validation and tests.
2. I work with AI coding agents like Claude Code, but not on autopilot. I write the brief and design rules first, break the work into small tickets, and review every change before it ships. This site was built that way — the spec, tickets and commit history are all on GitHub.
3. I'm looking for a full-time frontend or full-stack internship. If you'd like to talk, use the form below or email me.

**Skills** (ลำดับตามนี้): HTML/CSS, JavaScript, TypeScript, React, Next.js, Tailwind CSS, PostgreSQL, Drizzle, Claude Code

ย่อหน้า 2 คงเดิมจาก v1 · ไม่ใส่ช่วงเวลาฝึกงานบนเว็บ (เป็นโครงการของสาขา ช่วงเวลาเป็นที่รู้กันอยู่แล้ว) · ทุกอย่างในรายการ Skills ต้องเป็นสิ่งที่ Owner อธิบายได้เอง


## 5.2 เส้นทางของ v3 (แผน ยังไม่ปล่อย)

v3 "Dad's House" เป็นเรื่องเล่าในบ้าน 3D (ดู `docs/v3/STORY-TIMELINE.md`) ใช้งานจริงเมื่อปล่อย `v3.0.0` เป้า 31 ธ.ค. 2026 ตารางด้านบนยังเป็นความจริงของเว็บตอนนี้

| หน้า | ตอนนี้ | หลัง v3.0.0 |
|---|---|---|
| `/house` | ยังไม่มี (ซ่อน noindex ระหว่างพัฒนา) | ไม่ใช้ต่อ |
| `/` | Room story (v2) | บ้าน 3D |
| `/story` | ยังไม่มี | Room story (v2) ย้ายมา และฝังในทีวีด้วย `?embed=1` |
| `/details` | หน้าธรรมดา | เว็บหลักและจุดจบของเรื่อง · ทางสำรองเมื่อ 3D เล่นไม่ได้ |
| `/admin` | ยังไม่มี | มีตั้งแต่ v2.1.0 (ADR-0003) |
| `/credits` | ยังไม่มี | เครดิต asset และเสียง |

โปรเจกต์ที่ v3 เพิ่มเข้าเนื้อหา: **KitHub** (`github.com/PhuwanaiMark24/website-kit`)

## 6. ผลงาน (Projects)

**ใน v2** โปรเจกต์ที่โชว์มี 3 ชิ้น: Portfolio (เว็บนี้), AI Hackathon (Honorable Mention, ต.ค. 2026) และ CEDT Capstone ข้อความอยู่ใน `content/story.ts` (`storyProjects` กับ `timeline`) ลิงก์โค้ดอยู่ใน `content/projects.ts` (`codeUrls`) กฎเรื่องห้ามสร้างงานปลอมและห้ามระบุอันดับของ Hackathon ยังใช้เหมือนเดิม

ตารางด้านล่างคือของ v1/v1.1 ซึ่งตอนนี้ใช้เป็นข้อมูลของหน้า v1 ที่ไม่ได้ render แล้ว

ตอนนั้นมีงานจริง 1–2 ชิ้น จึงออกแบบให้ **เพิ่มงานได้ง่ายโดยแก้ไฟล์ข้อมูลไฟล์เดียว** (`content/projects.ts`) ไม่ต้องแตะ component

| # | ชื่องาน | ประเภท | สถานะ |
|---|---|---|---|
| 1 | Personal portfolio (เว็บนี้) | Code / Web | กำลังทำ |

กฎ: ห้ามสร้างงานตัวอย่างปลอม ถ้ามีงานน้อยให้แสดงเท่าที่มี layout ต้องดูดีตั้งแต่ 1 ชิ้น

**ข้อความบนการ์ดงานชิ้นที่ 1 (ข้อความปัจจุบัน ตั้งแต่ 6 ธ.ค. — Owner แก้ได้ภายหลัง)**
- name: `Personal portfolio`
- description: `This site. A Next.js portfolio with a contact form: a Server Action validates input with Zod, saves messages to PostgreSQL (Supabase) with Drizzle, and emails me through Resend. Built from a written spec and small tickets with Claude Code, and checked by automated tests and GitHub Actions CI.`
- stack: Next.js, TypeScript, Tailwind CSS, PostgreSQL, Drizzle, Zod, Resend
- ข้อความนี้ยาวกว่า 1–2 บรรทัดเดิม ถ้าการ์ดดูแน่นบนมือถือ ให้ตัดประโยคสุดท้ายออก (ซ้ำกับ About ย่อหน้า 2)

## 7. ช่องทางติดต่อ

- **Contact form** (v1.1) เป็นช่องทางหลัก (รายละเอียดด้านล่าง)
- อีเมล: ลิงก์ `mailto:` ยังอยู่ เป็นทางสำรองเมื่อส่งฟอร์มไม่สำเร็จ หรือสำหรับคนที่อยากใช้แอปอีเมลของตัวเอง
- GitHub: `https://github.com/PhuwanaiMark24`
- Resume: ไฟล์ `public/resume.pdf` → ลิงก์ดาวน์โหลด
- ไม่มี LinkedIn ในรอบแรก

### 7.1 Contact form (v1.1)

**ช่องในฟอร์ม** (ตรวจด้วย Zod schema ตัวเดียวบน server แล้วส่ง error กลับมาแสดงใต้ช่องที่ผิด ตัดช่องว่างหัวท้ายทุกช่อง)

| ช่อง | กฎ | ข้อความ error |
|---|---|---|
| Name | 1–100 ตัวอักษร | "Please enter your name." |
| Email | รูปแบบอีเมล, ไม่เกิน 254 ตัว | "Please enter a valid email." |
| Message | 10–2000 ตัวอักษร | "Please write at least 10 characters." / "Please keep it under 2,000 characters." |
| Consent (PDPA) | ต้องติ๊ก มีลิงก์ไป Privacy page | "Please agree to the privacy policy to send." |
| Honeypot `website` | คนมองไม่เห็น ถ้ามีค่า = bot | ไม่แสดง |

**สิ่งที่เกิดเมื่อกดส่ง** (Server Action)
1. ถ้าช่อง honeypot มีค่า → ตอบว่า "สำเร็จ" โดยไม่บันทึกและไม่ส่งอีเมล
2. ถ้าส่งจาก IP เดียวกันเกิน **3 ครั้งใน 1 ชม.** → error "Too many messages. Please try again later or email me directly at …" + mailto
3. บันทึก Message ลงตาราง `messages` (`id`, `name`, `email`, `message`, `consent`, `created_at`) โดย `consent` = `true` เสมอ เป็นหลักฐานการยินยอมคู่กับเวลา
   - ถ้าบันทึกไม่สำเร็จ → error "Something went wrong. Please email me directly at …" + mailto
4. ส่งอีเมลแจ้ง **Owner คนเดียว** ผ่าน Resend (จาก `onboarding@resend.dev` ไป `phuwanaimark.work@gmail.com`) ตั้ง `reply_to` เป็นอีเมลของ Visitor
   - ถ้าส่งอีเมลไม่สำเร็จ → **ยังตอบว่าสำเร็จ** เพราะข้อความอยู่ใน DB แล้ว (DB เป็นที่เก็บหลัก อีเมลเป็นแค่การแจ้งเตือน) และบันทึก error ไว้ใน Vercel logs
5. แสดงข้อความสำเร็จ: "Thanks — your message was sent. I'll reply by email."

**การนับเพื่อจำกัดจำนวนครั้ง**: เก็บ IP แบบแฮช (SHA-256 + secret salt) ในตาราง `submission_attempts` (`ip_hash`, `created_at`) แยกจาก `messages` ไม่เก็บ IP แบบอ่านได้ที่ไหนเลย · แถวที่เก่ากว่า 1 ชม. ถูกลบสองทาง: ทุกครั้งที่มีคนส่ง และโดย **pg_cron ทุก 5 นาที** (`drizzle/0002_schedule_cleanup.sql`) จึงอยู่ได้ประมาณ 1 ชม. (สูงสุด 1 ชม. 5 นาที) แม้ไม่มีใครส่งเลย · การลบตอนมีคนส่งอย่างเดียวไม่พอ เพราะถ้าไม่มีคนส่ง แฮชจะค้าง

**Privacy page (`/privacy`)** บอก Visitor ว่า:
- เก็บอะไร: ชื่อ, อีเมล, ข้อความ, การยินยอม, เวลา และ IP แบบแฮชประมาณ 1 ชม. (สูงสุด 1 ชม. 5 นาที) เพื่อกันสแปม
- เพื่ออะไร: ติดต่อกลับเรื่องที่ Visitor ส่งมาเท่านั้น
- ใครประมวลผล: Vercel (hosting), Supabase (ฐานข้อมูล), Resend (อีเมลแจ้ง Owner)
- เก็บนานแค่ไหน: **12 เดือน** แล้วลบอัตโนมัติด้วย pg_cron วันละครั้ง (ticket 10, ตี 3 UTC) · cron ยังลบประวัติการรันของตัวเองที่เก่ากว่า 7 วันด้วย
- ขอดูหรือขอลบ: อีเมลมาที่ `phuwanaimark.work@gmail.com`
- เนื้อหาจริง: อยู่ใน `content/privacy.ts` (Owner เขียนเองและยืนยัน 6 ธ.ค. ไม่ใช่คำแนะนำทางกฎหมาย AI ห้ามแก้ข้อความนี้) · ภูมิภาคที่ Supabase เก็บข้อมูล: **Tokyo (`ap-northeast-1`)**

## 8. ข้อจำกัดทางเทคนิค

- Next.js (App Router) + TypeScript + Tailwind CSS
- **Hosting: Vercel** ที่ `https://phuwanai-mark24-github-io.vercel.app` (ยังไม่ใช้โดเมนของตัวเอง) ดู `docs/adr/0002-move-to-vercel.md`
  - push เข้า `main` → Production · เปิด PR → Preview
  - ตั้งใจให้ Production รอ GitHub checks ผ่านก่อน (Vercel Deployment Checks) แต่ **ณ 6 ธ.ค. ยังไม่ได้ตั้ง** Production จึงขึ้นทันทีหลัง merge · สิ่งที่กั้นของเสียอยู่ตอนนี้คือ CI บน PR
  - GitHub Actions: lint + test + build ทุก push และ PR · เฉพาะ push เข้า `main`: ตรวจหน้าเว็บ (`check-output.sh` ผ่าน `next start` + curl) · push เข้า `main` และ PR ที่ชี้ไป `main`: ค้น `[[TODO` ใน build output (`check-no-todo.sh` ดู HTML และ `.next/static`)
  - `https://phuwanaimark24.github.io` เหลือแค่หน้า redirect (`index.html` + `404.html`) ไป URL ของ Vercel
- ไม่มี `output: 'export'` แล้ว แต่หน้าที่ข้อมูลไม่เปลี่ยน (`/`, `/details`, Privacy page, Styleguide) ยังต้องเป็น static
- `images: { unoptimized: true }` คงไว้ · `cacheComponents` ยังปิด (ADR-0001, ADR-0002)
- **Backend v1.1**: Server Action + `useActionState` · Zod · Drizzle → Supabase Postgres · Resend · pg_cron (Supabase) สำหรับลบข้อมูลตามกำหนด
- **ฐานข้อมูล 2 ชุด**: `portfolio-dev` (local + Preview) และ `portfolio-prod` (Production) · เปิด RLS โดยไม่มี policy · ต่อด้วย connection string ฝั่ง server เท่านั้น
- **Migration**: commit ไฟล์ SQL จาก `drizzle-kit generate` (ไฟล์ที่ drizzle สร้างเองไม่ได้ เช่น pg_cron ใช้ `--custom`) · Owner รัน migrate เอง กับ dev ก่อน แล้วค่อย prod
- **Secrets** (ฝั่ง server เท่านั้น ห้ามขึ้นต้น `NEXT_PUBLIC_`): `DATABASE_URL`, `RESEND_API_KEY`, `CONTACT_TO_EMAIL`, `IP_HASH_SALT` · `MIGRATION_DATABASE_URL` (Session pooler พอร์ต 5432) ใช้แค่ตอน Owner รัน `drizzle-kit migrate` ในเครื่องตัวเอง ไม่ใส่ใน Vercel
- **เทสต์**: ไม่ต่อบริการจริงใน CI (mock `lib/db` และ `lib/email`) · ทดสอบบริการจริงด้วยมือบน Preview

## 9. นอกขอบเขต

ยังไม่ทำ:
- บล็อก, หลายภาษา, dark/light toggle (เว็บเป็นโทนเข้มอย่างเดียว), analytics, CMS
- โดเมนของตัวเอง (รอไปก่อน ใช้ `*.vercel.app`)
- อีเมลตอบกลับอัตโนมัติหา Visitor (ต้องมีโดเมนที่ verify กับ Resend ก่อน)
- หน้า `/admin` ให้ Owner ดูหรือลบ Message → วางแผนไว้ (ADR-0003) แต่ยังไม่ได้ทำใน v2 · (การลบอัตโนมัติเมื่อครบ 12 เดือนทำใน v1.1 แล้ว ด้วย pg_cron)
- บ้าน 3D → v3 (กำลังวางแผน ดู `docs/v3/`) · guestbook → หลัง v3.0 (ต้องมี ADR-0005)
- CAPTCHA / Turnstile (ใช้ honeypot + rate limit ก่อน เพิ่มเมื่อเจอสแปมจริง)

ไม่อยู่นอกขอบเขตแล้ว: ~~ฟอร์มติดต่อ~~ (ทำใน v1.1)

## 10. นิยามว่า "เสร็จ"

ใช้กับทุกเวอร์ชัน

- ใช้ได้ดีบนมือถือ (กว้าง 360px) ถึงจอใหญ่ และเนื้อหาครบแม้ปิดแอนิเมชัน (reduced motion) หรือปิด JavaScript (`/details`)
- `npm test`, `npm run lint`, `npm run build` ผ่าน และ `scripts/check-no-todo.sh` ไม่เจอ `[[TODO`
- CI บน PR ต้องเขียวก่อน merge (ดู §8)
- ผ่านรายการเช็กด้วยตาใน `docs/RELEASE-v2.md` (v2)
- Lighthouse: Accessibility ≥ 95, Performance ≥ 90 · v1 วัดได้ 100 ทั้ง 4 หมวด แต่ **v2 ยังไม่ได้วัดใหม่** ห้ามอ้างตัวเลขเก่าว่าเป็นของ v2
