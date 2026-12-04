# BRIEF — Personal Portfolio

> ⚠️ **อัปเดต 4 ธ.ค. 2026 — v1.1 (grill เสร็จแล้ว)**
> - Owner สมัครงาน **Fullstack** · แผน v1 (เสร็จ) → **v1.1: Contact form + ย้ายไป Vercel** → v2 (2D "Look closer" + owner admin) → v3 (ห้อง 3D + guestbook)
> - §1, §7, §8, §9 เขียนใหม่สำหรับ v1.1 แล้ว · เหตุผลเรื่อง hosting อยู่ใน `docs/adr/0002-move-to-vercel.md`
> - §2, §5.1, §6 ยังเป็นข้อความของ v1 ที่ออนไลน์อยู่ ข้อความใหม่ (`[[TODO]]`) จะใช้ใน ticket **Title flip** ซึ่งเป็น ticket สุดท้ายของ v1.1

> ไฟล์นี้บอก "ทำอะไร เพื่อใคร" ส่วน "หน้าตาแบบไหน" อยู่ใน DESIGN.md
> ช่องที่เป็น `[[...]]` คือข้อมูลที่ยังต้องเติม ห้าม AI แต่งข้อมูลเหล่านี้ขึ้นเอง

## 1. เจ้าของเว็บ

- ชื่อที่แสดง: `Phuwanai Mark`
- ตำแหน่ง: **Frontend Developer** → เปลี่ยนเป็น **Full-stack Developer** ใน ticket **Title flip** ซึ่งทำได้เมื่อ Contact form ส่งข้อความจริงบน production ผ่านแล้วเท่านั้น (บันทึกลง DB + อีเมลถึง Owner) ต้องเปลี่ยนพร้อมกันทุกที่: Hero, metadata ของหน้า, §2, §5.1, §6
- Tagline (1 บรรทัด): `Building with AI agents — and still reading every line of the diff.`
- GitHub username: `PhuwanaiMark24`
- อีเมล: `phuwanaimark.work@gmail.com`

## 2. เป้าหมาย

เว็บ portfolio ที่ทำให้คนดูรู้ภายใน 10 วินาทีว่า:
1. เราคือใคร ทำอะไร (Frontend Developer · หลัง Title flip: Full-stack Developer)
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

หน้าเดียว (single page) เลื่อนลงตามลำดับ มี navbar ลิงก์ไป About, Projects, Contact ด้วย anchor (`#about` เป็นต้น) — Hero ไม่ใช่ Section และไม่มีลิงก์ใน navbar (ดู GLOSSARY.md)

| ลำดับ | ส่วน | เนื้อหา |
|---|---|---|
| 1 | **Hero** | ชื่อ, ตำแหน่ง, tagline, ปุ่ม "View projects" + "Download resume" |
| 2 | **About** | แนะนำตัว 2–3 ย่อหน้า, รายการทักษะ/เครื่องมือ (เป็นข้อความหรือ tag ไม่ใช้แถบ % ทักษะ) |
| 3 | **Projects** | การ์ดงาน แต่ละใบมี: ชื่อ, คำอธิบาย 1–2 บรรทัด, ประเภท, tech stack, ลิงก์ demo/โค้ด |
| 4 | **Contact** | Contact form (v1.1), อีเมล (mailto), GitHub, ปุ่มดาวน์โหลด Resume (PDF) |
| — | Footer | © ปี + ชื่อ, ลิงก์ซ้ำ GitHub |

หน้า style guide (`/styleguide`) มีไว้ใช้ตอนพัฒนา ไม่ใส่ลิงก์ใน navbar

(v1.1) หน้า **Privacy page** (`/privacy`) แยกต่างหาก ลิงก์จากช่องยินยอมใน Contact form ไม่ใส่ลิงก์ใน navbar แต่ให้ search engine index ได้

## 5.1 เนื้อหา About (ร่างแรก — Owner แก้ได้ภายหลัง)

**Paragraphs**

1. I'm a student and frontend developer who builds clean, accessible websites with React, Next.js and Tailwind CSS.
2. I work with AI coding agents like Claude Code, but not on autopilot. I write the brief and design rules first, break the work into small tickets, and review every change before it ships. This site was built that way — the spec, tickets and commit history are all on GitHub.
3. I'm open to junior frontend roles and freelance projects. If you need a fast, well-structured website, get in touch.

**Skills** (ลำดับตามนี้): HTML/CSS, JavaScript, React, Next.js, Tailwind CSS, Claude Code

**ใช้ตอน Title flip** (Owner เขียน ห้าม AI แต่ง):
- ย่อหน้า 1: `[[TODO: paragraph 1 — "frontend developer" → full-stack wording]]`
- ย่อหน้า 3: `[[TODO: paragraph 3 — roles the Owner is open to now]]`
- Skills: `[[TODO: updated skills list — e.g. whether to add PostgreSQL, Drizzle]]`

## 6. ผลงาน (Projects)

ตอนนี้มีงานจริง 1–2 ชิ้น จึงออกแบบให้ **เพิ่มงานได้ง่ายโดยแก้ไฟล์ข้อมูลไฟล์เดียว** (เช่น `content/projects.ts`) ไม่ต้องแตะ component

| # | ชื่องาน | ประเภท | สถานะ |
|---|---|---|---|
| 1 | Personal portfolio (เว็บนี้) | Code / Web | กำลังทำ |

กฎ: ห้ามสร้างงานตัวอย่างปลอม ถ้ามีงานน้อยให้แสดงเท่าที่มี layout ต้องดูดีตั้งแต่ 1 ชิ้น

**ข้อความบนการ์ดงานชิ้นที่ 1 (ร่างแรก — Owner แก้ได้ภายหลัง)**
- name: `Personal portfolio`
- description: `This site. A static Next.js portfolio built on a token-based design system, planned as a spec and small tickets, and built with Claude Code one reviewed diff at a time.`
- description ใหม่ ใช้ตอน Title flip (ไม่ใช่ static แล้ว): `[[TODO: new description mentioning the Contact form backend]]` และ Stack ใหม่ `[[TODO: stack]]`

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
2. ถ้าส่งจาก IP เดียวกันเกิน **3 ครั้งใน 1 ชม.** → error `[[TODO: rate-limit message — draft: "Too many messages. Please try again later or email me directly."]]` + mailto
3. บันทึก Message ลงตาราง `messages` (`id`, `name`, `email`, `message`, `consent`, `created_at`) โดย `consent` = `true` เสมอ เป็นหลักฐานการยินยอมคู่กับเวลา
   - ถ้าบันทึกไม่สำเร็จ → error "Something went wrong. Please email me directly at …" + mailto
4. ส่งอีเมลแจ้ง **Owner คนเดียว** ผ่าน Resend (จาก `onboarding@resend.dev` ไป `phuwanaimark.work@gmail.com`) ตั้ง `reply_to` เป็นอีเมลของ Visitor
   - ถ้าส่งอีเมลไม่สำเร็จ → **ยังตอบว่าสำเร็จ** เพราะข้อความอยู่ใน DB แล้ว (DB เป็นที่เก็บหลัก อีเมลเป็นแค่การแจ้งเตือน) และบันทึก error ไว้ใน Vercel logs
5. แสดงข้อความสำเร็จ: `[[TODO: success message — draft: "Thanks — your message was sent. I'll reply by email."]]`

**การนับเพื่อจำกัดจำนวนครั้ง**: เก็บ IP แบบแฮช (SHA-256 + secret salt) ในตาราง `submission_attempts` (`ip_hash`, `created_at`) แยกจาก `messages` และลบแถวที่เก่ากว่า 1 ชม. ทุกครั้งที่มีคนส่ง ไม่เก็บ IP แบบอ่านได้ที่ไหนเลย

**Privacy page (`/privacy`)** บอก Visitor ว่า:
- เก็บอะไร: ชื่อ, อีเมล, ข้อความ, การยินยอม, เวลา และ IP แบบแฮชไม่เกิน 1 ชม. เพื่อกันสแปม
- เพื่ออะไร: ติดต่อกลับเรื่องที่ Visitor ส่งมาเท่านั้น
- ใครประมวลผล: Vercel (hosting), Supabase (ฐานข้อมูล), Resend (อีเมลแจ้ง Owner)
- เก็บนานแค่ไหน: **12 เดือน** แล้วลบ (v1.1 Owner ลบด้วยมือ ส่วนลบอัตโนมัติเป็นงาน v2)
- ขอดูหรือขอลบ: อีเมลมาที่ `phuwanaimark.work@gmail.com`
- เนื้อหาจริง: `[[TODO: privacy page copy — Owner writes and confirms; not legal advice]]` · ภูมิภาคที่ Supabase เก็บข้อมูล: **Tokyo (`ap-northeast-1`)**

## 8. ข้อจำกัดทางเทคนิค

- Next.js (App Router) + TypeScript + Tailwind CSS
- **Hosting: Vercel** ที่ `https://phuwanai-mark24-github-io.vercel.app` (ยังไม่ใช้โดเมนของตัวเอง) ดู `docs/adr/0002-move-to-vercel.md`
  - push เข้า `main` → Production · เปิด PR → Preview · Production รอให้ GitHub checks ผ่านก่อน
  - GitHub Actions ยังรัน lint + test + build + ตรวจหน้าเว็บ (`check-output.sh` ผ่าน `next start` + curl)
  - `https://phuwanaimark24.github.io` เหลือแค่หน้า redirect (`index.html` + `404.html`) ไป URL ของ Vercel
- ไม่มี `output: 'export'` แล้ว แต่หน้าที่ข้อมูลไม่เปลี่ยน (Hero, About, Projects, Privacy page, Styleguide) ยังต้องเป็น static
- `images: { unoptimized: true }` คงไว้ · `cacheComponents` ยังปิด (ADR-0001, ADR-0002)
- **Backend v1.1**: Server Action + `useActionState` · Zod · Drizzle → Supabase Postgres · Resend
- **ฐานข้อมูล 2 ชุด**: `portfolio-dev` (local + Preview) และ `portfolio-prod` (Production) · เปิด RLS โดยไม่มี policy · ต่อด้วย connection string ฝั่ง server เท่านั้น
- **Migration**: commit ไฟล์ SQL จาก `drizzle-kit generate` · Owner รัน migrate เอง กับ dev ก่อน แล้วค่อย prod
- **Secrets** (ฝั่ง server เท่านั้น ห้ามขึ้นต้น `NEXT_PUBLIC_`): `DATABASE_URL`, `RESEND_API_KEY`, `CONTACT_TO_EMAIL`, `IP_HASH_SALT` · `MIGRATION_DATABASE_URL` (Session pooler พอร์ต 5432) ใช้แค่ตอน Owner รัน `drizzle-kit migrate` ในเครื่องตัวเอง ไม่ใส่ใน Vercel
- **เทสต์**: ไม่ต่อบริการจริงใน CI (mock `lib/db` และ `lib/email`) · ทดสอบบริการจริงด้วยมือบน Preview

## 9. นอกขอบเขต

ยังไม่ทำ:
- บล็อก, หลายภาษา, dark/light toggle (เว็บเป็นโทนเข้มอย่างเดียว), analytics, CMS
- โดเมนของตัวเอง (รอไปก่อน ใช้ `*.vercel.app`)
- อีเมลตอบกลับอัตโนมัติหา Visitor (ต้องมีโดเมนที่ verify กับ Resend ก่อน)
- หน้าให้ Owner ดูหรือลบ Message และการลบอัตโนมัติเมื่อครบ 12 เดือน → v2 (owner admin)
- CAPTCHA / Turnstile (ใช้ honeypot + rate limit ก่อน เพิ่มเมื่อเจอสแปมจริง)

ไม่อยู่นอกขอบเขตแล้ว: ~~ฟอร์มติดต่อ~~ (ทำใน v1.1)

## 10. นิยามว่า "เสร็จ"

- ครบ Hero + 3 Section (About, Projects, Contact) ตาม GLOSSARY.md, ใช้ได้ดีบนมือถือ (กว้าง 360px) ถึงจอใหญ่
- ใช้ token จาก DESIGN.md เท่านั้น
- Lighthouse: Accessibility ≥ 95, Performance ≥ 90
- Deploy ผ่าน GitHub Actions อัตโนมัติเมื่อ push เข้า `main` (v1) · v1.1: Vercel deploy เองเมื่อ push เข้า `main` หลังจาก GitHub checks ผ่าน (§8)
