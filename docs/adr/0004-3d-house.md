# ADR-0004: v3 บ้าน 3D (R3F + glTF ที่ bake จาก Blender, เลื่อน = เดินตามเส้นทางกล้อง)

- สถานะ: **ยอมรับโดย Owner เมื่อ 2026-12-15** (ร่าง 13 ธ.ค. 2026) · ตัวเลขงบอยู่ใน `docs/v3/DESIGN-v3.md` (ยอมรับแล้ว)
- เกี่ยวข้อง: ADR-0001 และ ADR-0002 (Vercel, ไม่ใช้ static export), ADR-0003 (`/admin`), CLAUDE.md ("ห้าม Route Handler/middleware ถ้าไม่มี ADR")

## บริบท
v3 คือเรื่องเล่าในโลก 3D: ลูกนั่งแท็กซี่ผ่านเมืองไปบ้านของพ่อ (Mark) เดินสำรวจทั้งบ้าน ดูทีวี (v2) ขึ้นห้องลับ แล้วจบที่ `/details` (ดู `docs/v3/STORY-TIMELINE.md`) ต้องรันบนมือถือระดับกลางได้ ใช้เวลาเลื่อนราว 5 นาที และต้องมีทางออกเมื่อ 3D เล่นไม่ได้ Owner เป็นมือใหม่ React และ Blender จึงต้องเลือกของที่อธิบายได้และทดสอบได้

## ทางเลือกและเหตุผลที่ไม่เลือก

**1. วิธีทำ 3D**
- **A React Three Fiber + drei (เลือก)** เขียน 3D เป็น component เหมือน React ทั่วไป มี `useGLTF`, `Html`, `Text` ให้ใช้ และเว็บอ้างอิงของ Maxime ใช้ชุดนี้ จึงมีตัวอย่างให้เทียบ
- B three.js ตรงๆ ไม่มี dependency เพิ่ม แต่ต้องเขียนวงจรชีวิตและ cleanup เอง ผิดง่ายสำหรับมือใหม่
- C วิดีโอที่เรนเดอร์ไว้แล้วเลื่อนกรอ เบากว่าตอนเล่น แต่ไฟล์ 5 นาทีใหญ่มาก กดวัตถุ (hotspot) ไม่ได้ และเข้าถึงยาก
- D Babylon.js หรือเอนจินอื่น ใหญ่กว่าและไม่เข้ากับ React

**2. แสงและวัสดุ**
- **A bake แสงใน Blender (Cycles) แล้วใช้วัสดุที่ไม่คำนวณแสง (`meshBasicMaterial` + texture) (เลือก)** ไม่มีการคำนวณแสงในเบราว์เซอร์ มือถือรันได้ ไฟล์เล็ก (Maxime ทั้งเว็บ 2.9 MB)
- B คำนวณแสงจริงใน three.js สวยกว่าตอนขยับของ แต่หนักบนมือถือ ไม่เข้ากับงบ
- ข้อแลกเปลี่ยน: ของที่ขยับต้องแยก mesh และแสงเปลี่ยนไม่ได้ตอนรัน (ห้องที่ต้องมี 2 แสงใช้ 2 ชุด texture ตามที่ `TECH-PLAN.md` ระบุ)

**3. เลื่อน = เดิน**
- **A ScrollTrigger บน track สูง + stage แบบ sticky เหมือน v2 (เลือก)** ความคืบหน้าเลื่อนเป็นตัวเลข 0 ถึง 1 ส่งเข้า pure function `path.ts` ได้ตำแหน่งและทิศกล้อง ใช้ร่วมกับล็อกเลื่อน (`useScrollLock`) การกลับจากหน้าอื่น และ reduced motion ที่ v2 แก้ไว้แล้ว เลื่อนด้วยคีย์บอร์ดและ scrollbar ตามปกติ
- B drei `ScrollControls` (วิธีของ Maxime) สร้าง container เลื่อนของมันเองข้างใน canvas ใช้ง่ายแต่แยกจากกลไกที่เรามี ต้องทำล็อกและการกลับใหม่ และ scroll ของหน้าเว็บกับของ canvas จะซ้อนกัน
- C ดักล้อเมาส์เอง (scroll hijack) ทำลาย scrollbar คีย์บอร์ด และ touch ไม่เอา
- การตัดสินใจนี้ทดสอบได้ใน ticket 27 ถ้า ScrollTrigger กับ render loop ของ R3F ตีกันจนแก้ไม่ได้ ให้กลับมาแก้ ADR นี้ ไม่ใช่เปลี่ยนเงียบๆ

**4. v2 ในทีวี**
- **A iframe ของ `/story?embed=1` บนจอทีวีด้วย drei `<Html transform>` (เลือก)** ใช้ v2 ที่เสร็จแล้วทั้งก้อน ไม่ต้องเขียนใหม่ โหลดเมื่อถึงบท 7 เท่านั้น
- B วาด v2 เป็น texture ในเกม ทำไม่ได้กับ DOM ธรรมดา
- C ลิงก์ไป `/story` อย่างเดียว ใช้เป็น **ทางสำรอง** บนมือถือและเมื่อ iframe ตีกับการเลื่อน (ความเสี่ยงที่รู้แล้ว ทดสอบใน ticket 35)

**5. วิธีให้ Claude ทำงานใน Blender**
- A Blender connector ทางการ (Blender Lab) ต้อง Blender 5.1 ขึ้นไป (ตอนร่างเลือกเป็นอันดับแรก แต่ลองครั้งแรกแล้วเชื่อมต่อไม่ได้ จึงเป็นทางเสริมที่ไม่บังคับ ดูการตัดสินใจข้อ 7)
- B `mcp-for-blender` ของ community เป็นทางสำรอง เข้าถึงเครื่องกว้างกว่า ยังไม่ได้ติดตั้ง
- **C สคริปต์ Python รันด้วย `blender.exe -b -P` ไม่ต้องมี connector ช้ากว่าแต่ทำซ้ำได้ ทุกขั้นที่ซ้ำได้ต้องเป็นสคริปต์ใน `tools/blender/` อยู่แล้ว (สิ่งที่ทำจริงตั้งแต่ ticket 13)**
- connector เป็นเครื่องมือตอนพัฒนาเท่านั้น ไม่ใช่ส่วนของเว็บ ไม่มีความลับเข้าไปเกี่ยวข้อง

## การตัดสินใจ

1. **สแตก:** `three` + `@react-three/fiber` + `@react-three/drei` + GSAP เดิม (ไม่เพิ่ม `@gsap/react`) · Canvas โหลดเฉพาะฝั่ง client (Client Component + `next/dynamic` ที่ปิด SSR) เพื่อไม่ให้ build พัง
2. **แสง:** bake ใน Blender · export glTF · บีบด้วย gltf-transform (ที่ `scripts/` ตอน build ของ asset ไม่ใช่ตอน build เว็บ) · `house.glb` รูปทรงอย่างเดียว texture WebP แยกต่อห้อง โหลดทีละห้อง
3. **เลื่อน:** ScrollTrigger บน track สูง · ตัวเลขทุกตัว (เส้นทาง จุดแวะ จังหวะ ล็อก) อยู่ใน `path.ts` `beats.ts` `tiers.ts` ที่เทสต์ได้โดยไม่ต้องมี WebGL
4. **เส้นทาง**
   | เส้นทาง | คืออะไร |
   |---|---|
   | `/house` | บ้าน 3D ซ่อน (`robots` noindex ใน metadata ของ page ไม่ใช้ middleware) ไม่มีลิงก์ จนถึง v3.0.0 |
   | `/` | หลัง v3.0.0 คือบ้าน |
   | `/story` | v2 ย้ายมา (ทำงานเหมือนเดิม) และ `?embed=1` สำหรับทีวี |
   | `/details` | เว็บหลักและจุดจบของเรื่อง (v4 จะออกแบบใหม่) |
5. **ระดับคุณภาพ:** `high` / `low` / `none` จาก `tiers.ts` (เกณฑ์ตัวเลขทดสอบกับเครื่องจริงใน ticket 25) · `none` (ไม่มี WebGL, เครื่องอ่อนมาก หรือ reduced motion) → `/details` พร้อมลิงก์ไป `/story` · `low` ไม่ฝัง v2 ในทีวี · `none` ลงที่หน้า fallback บน `/house` เอง พร้อมลิงก์ไป `/details` และ `/story` ไม่ใช่การ redirect อัตโนมัติ (Owner ตัดสิน 15 ธ.ค. 2026, ticket 25)
6. **ไม่มี Route Handler และ middleware** ตรวจ tier ฝั่ง client · `/admin` ยังเป็นไปตาม ADR-0003 ไม่เกี่ยวกับบ้าน
7. **Blender:** (บันทึกสิ่งที่ทำจริง ไม่ใช่การตัดสินใจใหม่ 15 ธ.ค. 2026) Claude Code รัน Blender แบบ headless ด้วยสคริปต์ใน `tools/blender/` (`blender.exe -b -P`) connector ทางการเป็นทางเสริมที่ไม่บังคับ เพราะลองครั้งแรกแล้วเชื่อมต่อไม่ได้ · `.blend` อยู่นอก repo (`D:\Projects\portfolio-assets\v3\`) · สคริปต์ที่ทำซ้ำได้อยู่ `tools/blender/` · เซฟ `.blend` เป็นเลขเวอร์ชันก่อนงานใหญ่ทุกครั้ง

## แพ็กเกจที่ต้องให้ Owner อนุมัติและติดตั้งเอง (ticket 24)
- `dependencies`: `three`, `@react-three/fiber` (รุ่น 9 ที่รองรับ React 19), `@react-three/drei` (รุ่น 10 ที่ตรงกับ fiber 9)
- `devDependencies`: `@types/three`, `@gltf-transform/cli` (หรือรันผ่าน `npx` ตอนบีบ asset), `gltfjsx` (ใช้ครั้งคราวผ่าน `npx` ไม่ต้องติดตั้งถ้าไม่จำเป็น), `r3f-perf` (ไม่บังคับ ใช้ดู FPS ตอนพัฒนา)
- ก่อนเสนอเวอร์ชันจริง ticket 24 ต้องเช็ก peer dependency กับ React 19.3 และ Next 16.4 ด้วย `npm info` และดูเอกสารของแพ็กเกจเอง ผมยังไม่ได้ตรวจในตอนนี้ ตัวเลขรุ่นข้างบนจึงเป็นแผน ไม่ใช่ข้อมูลที่ยืนยันแล้ว
- ไม่เพิ่ม: `leva`, `@gsap/react`, ไลบรารีเสียง (ใช้ Web Audio หรือ `<audio>` ธรรมดา ตัดสินใน ticket 31)

## ผลที่ตามมา
- **ADR-0001/0002:** ไม่ขัด เรายังอยู่บน Vercel ไม่มี static export ไฟล์ใหญ่อยู่ใน `public/house/` (ส่งจาก CDN ของ Vercel) และ `images: { unoptimized: true }` คงไว้
- **ADR-0003:** ไม่เกี่ยว `/admin` ยังอยู่ลำดับแรก (v2.1.0) ก่อนเนื้อหาบ้านจะขึ้นจริง
- **CLAUDE.md ที่ต้องเปลี่ยน (ticket 03):** roadmap note, project structure, กติกาชั้นบ้าน, บรรทัด Route Handler ยังเป็นจริง (ไม่มีข้อยกเว้นใหม่), ห้าม Claude Code ติดตั้ง package และห้าม commit `.blend`
- **การทดสอบ:** jsdom ไม่มี WebGL ทดสอบ pure function กับส่วน HTML ใน unit test ส่วน canvas เช็กด้วยตาและ `scripts/check-browser.mjs`
- **ความเสี่ยงที่ยังไม่รู้:** ScrollTrigger กับ R3F ตีกันไหม · iframe ในทีวีรับ scroll และโฟกัสถูกไหม · เวลา bake บนเครื่อง Owner · connector ทางการใช้ได้ราบรื่นไหม (วัดใน ticket 13 และ 14, 27, 35)
- **การเปลี่ยนใจภายหลัง:** ถ้าข้อ 3 ไม่เวิร์ก เปลี่ยนเป็น `ScrollControls` ที่จุดเดียวคือ `CameraRig.tsx` พร้อม ADR ใหม่ เพราะตัวเลขทั้งหมดอยู่ใน pure function ที่ไม่ผูกกับวิธีเลื่อน
- ก่อนเขียนโค้ด: เช็ก `node_modules/next/dist/docs/` เรื่อง Client Component, `next/dynamic` และ `metadata.robots` ใน Next.js 16
