# v3 แผนเทคนิค (จากการแกะโค้ด KameHousePortfolio ของ Maxime)

สถานะ: ร่าง 13 ธ.ค. 2026 · อ่านคู่กับ `STORY-TIMELINE.md` · การตัดสินใจสุดท้ายอยู่ใน `DESIGN-v3.md` และ ADR-0004 (ticket 01, 02)

## 1. แกะโค้ด maximeguillon.com

Repo: github.com/Maxxiiime/KameHousePortfolio (เว็บจริงคือ maximeguillon.com เวอร์ชันบน GitHub Pages)

### 1.1 Stack ที่เขาใช้
| ส่วน | ของเขา (package.json) | ของเรา v3 |
|---|---|---|
| Build | Vite 5 | **Next.js 16** (มีอยู่แล้ว) |
| React | 18.2 | **19.3** (มีอยู่แล้ว) |
| 3D | three 0.163, @react-three/fiber 8, @react-three/drei 9 | three + **@react-three/fiber 9** + **@react-three/drei 10** (รุ่นที่รองรับ React 19 ต้องเช็ก peer dependency ใน ticket 24 ก่อน Owner ติดตั้ง) |
| Animation | gsap 3.12 + @gsap/react | gsap 3.15.1 (มีอยู่แล้ว) ไม่ต้องเพิ่ม @gsap/react |
| Shader | GLSL ผ่าน vite-plugin-glsl | GLSL เขียนเป็น string ใน .ts หรือ import แบบ raw (ไม่เพิ่ม plugin) |
| Debug | leva, r3f-perf | r3f-perf ตอนพัฒนาเท่านั้น (ถ้า Owner อนุมัติ) |
| อื่นๆ | @vercel/analytics, tailwind 3 | ไม่เพิ่ม |

### 1.2 โครงโค้ด (93 ไฟล์ ราว 2,000 บรรทัด)
```
main.jsx           <Canvas> + <Suspense fallback={<Loader/>}> + fov มือถือ 100 / จอใหญ่ 45
App.jsx            useGLTF('House.glb') ครั้งเดียว ส่ง nodes ให้ทุกห้อง · <ScrollControls pages={25} damping={0.2}>
CameraScroll.jsx   หัวใจของเว็บ (~900 บรรทัด) GSAP timeline เดียว ขยับ camera.position/rotation ทีละจุดแวะ
                   ทุกเฟรม: tl.seek(scroll.offset * tl.duration())  → เลื่อน = กรอ timeline
House/*.jsx        1 ไฟล์ต่อห้อง (Kitchen, Bathroom, Bedroom, Livingroom ...) แต่ละไฟล์คือ mesh + texture ที่ bake แล้ว
House/TvScreen.jsx จอทีวีด้วย shader สัญญาณรบกวน → ตอนจบ logo ติดต่อโผล่บนจอ กดได้ (ฉากจบของเขา)
House/ShaderSmoke  ควันจากแก้วกาแฟ (plane + noise texture + shader)
Loader.jsx         drei <Html fullscreen> ระหว่างโหลด
ScrollHelper.jsx   ไอคอน "scroll" ถ้าคนดูยังไม่เลื่อน
```

### 1.3 เคล็ดลับที่ทำให้เบาและสวย (เอามาใช้)
1. **Bake แสงทั้งหมดใน Blender** แล้วใช้ `meshBasicMaterial` + `map={texture}` + `map-flipY={false}` ทุกชิ้น **ไม่มีการคำนวณแสงในเบราว์เซอร์เลย** มือถือจึงรันได้
2. **แยกเรขาคณิตกับ texture:** `House.glb` มีแค่รูปทรง **139 KB** ส่วน texture เป็น JPG แยกต่อห้อง (80–320 KB ต่อไฟล์) **ทั้งเว็บรวม 2.9 MB** รวม PDF และฟอนต์
3. **รวม mesh ต่อห้อง** (`KitchenMerge`, `FloorMerge` ...) ห้องละ 1 draw call เร็วมาก
4. **ของที่ต้องขยับแยกเป็น mesh เดี่ยว** เช่น ประตู (`DoorMerge`) จะได้หมุนเปิดได้
5. **ข้อความเป็น 3D** (`drei <Text>` ฟอนต์ .ttf) ซ่อนไว้ opacity 0 แล้ว timeline ค่อยๆ เปิดตอนกล้องมาถึง
6. **Shader เล็กๆ ให้มีชีวิต** ควันกาแฟ, จอทีวีซ่า, ภาพวาดที่ขยับ, ทะเล

### 1.4 จุดอ่อนของเขา (เราทำให้ดีกว่า)
| จุดอ่อน | ของเรา |
|---|---|
| ตำแหน่งกล้อง ~60 จุดพิมพ์ตัวเลขในไฟล์เดียว แก้ยาก | **วาดเส้นทางกล้องใน Blender** ส่งออกเป็นข้อมูล แล้วคำนวณด้วย pure function ที่ทดสอบได้ (แบบ `motion.ts` ของ v2) |
| ข้อความหลักอยู่ใน `<div style="display:none">` เพื่อ SEO | ข้อความเป็น HTML จริงที่มองเห็นและอ่านได้ + `/details` |
| ไม่มี reduced motion, ไม่มีคีย์บอร์ด, ไม่มีทางเลือกถ้าไม่มี WebGL | fallback ไป `/story` หรือ `/details`, แผนผังบ้านกดด้วยคีย์บอร์ดได้ |
| เช็กมือถือแค่ขนาดจอ | quality tier จากหลายค่า (WebGL, หน่วยความจำ, จำนวน core, จอ, reduced motion) |
| ไม่มีเทสต์ | เทสต์ pure function ทุกตัว + เทสต์ DOM + `check-browser.mjs` |
| ไม่มีเสียง | มีเสียง แต่ปิดเป็นค่าเริ่มต้น มีคำบรรยายทุกเสียง |

## 2. Pipeline ของเรา (Claude ทำงานใน Blender, Owner คุมและเรียน)

```
Asset ฟรี CC0 (Kenney, Quaternius)  ─┐
Claude สั่ง Blender ผ่าน MCP          ├─▶  house.blend  (นอก repo: D:\Projects\portfolio-assets\v3\)
Owner ปั้นห้องลับเอง (เรียนไปด้วย)    ─┘         │
                                               ▼  สคริปต์ Python ใน tools/blender/ (อยู่ใน repo)
                                    รวม mesh ต่อห้อง → UV → bake (Cycles) → export
                                               ▼
                         public/house/house.glb  +  public/house/textures/*.webp
                                               ▼  scripts/optimise-glb (gltf-transform)
                                    R3F โหลด → meshBasicMaterial + baked map
```

### 2.1 ให้ Claude ทำงานใน Blender ได้อย่างไร
- **Blender connector ทางการ** (Blender Lab, Anthropic verified, เปิดตัว เม.ย. 2026) ต้องใช้ **Blender 5.1 ขึ้นไป** ติดตั้ง add-on ของ Blender Lab แล้วเพิ่ม connector ใน Claude เป็นตัวที่แนะนำ เพราะจำกัดสิทธิ์ปลอดภัยกว่า
- ทางสำรอง community `mcp-for-blender` (`claude mcp add blender uvx mcp-for-blender`) ยืดหยุ่นกว่า แต่เข้าถึงเครื่องมากกว่า ใช้เมื่อทางการทำไม่ได้เท่านั้น
- **ทุกขั้นที่ทำซ้ำได้ เขียนเป็นสคริปต์** ใน `tools/blender/*.py` (commit ได้ เป็นโค้ด) รันแบบ `blender -b house.blend -P tools/blender/bake.py` ทำให้ bake ใหม่ได้ด้วยคำสั่งเดียว และ Owner อ่าน diff ได้
- Owner ดูหน้าจอ Blender ตลอด กด Ctrl+Z ได้ และ **บันทึก .blend เป็นเวอร์ชัน** ก่อนให้ Claude ทำงานใหญ่ทุกครั้ง

### 2.2 Owner เรียนอะไร (สอนจากงานจริง ไม่ใช่ทฤษฎี)
| บท | เรื่อง | ใช้กับ |
|---|---|---|
| L1 | หมุนมุมมอง ย้าย หมุน ย่อขยาย (G R S) ตั้งชื่อ object, collection | ticket 12 |
| L2 | Edit mode, extrude, loop cut ปั้นของง่ายๆ | ห้องลับ |
| L3 | Material และ UV unwrap คืออะไร ทำไมต้องมี | ห้องลับ |
| L4 | Bake คืออะไร ทำไมเว็บเบา (ดูผลจริงในเบราว์เซอร์) | ticket 22 |
| L5 | Camera path (curve) และการส่งออก glTF | ticket 14 |

### 2.3 Asset ฟรีที่ตั้งใจใช้ (ต้องเช็กไลเซนส์ทีละ pack ใน ticket และลงหน้า `/credits`)
- **Kenney** (CC0): City Kit, Car Kit (แท็กซี่), Furniture Kit
- **Quaternius** (CC0): Furniture, House Interior, Food (พิซซ่า สเต๊ก), Nature (ต้นไม้สวน), Cars
- ทุก asset ต้องอยู่ในสไตล์เดียวกัน (low-poly) และ **ห้ามมีโลโก้หรือแบรนด์จริง** (เช่น ยี่ห้อบนแท็กซี่ บนขวดแชมพู)
- **เสียง:** เสียง CC0 หรือที่ได้สิทธิ์ถูกต้องเท่านั้น (ประตู กุญแจ เครื่องยนต์ นาฬิกาปลุก เพลงวิทยุ) จดแหล่งและไลเซนส์ทุกไฟล์

### 2.4 การตั้งชื่อใน Blender (โค้ดพึ่งชื่อเหล่านี้)
```
room_city, room_front, room_foyer, room_living, room_kitchen, room_bath, room_garden, room_bedroom, room_study   รวม mesh ต่อพื้นที่
door_front, door_study, taxi, key, alarm_clock, mirror_glass, tv_screen, laptop_screen, lamp_bulb      ของที่ต้องขยับหรือมี effect แยก
hs_<ชื่อ>                                                                                         empty ที่บอกตำแหน่ง hotspot และป้าย
cam_path                                                                                          curve เส้นทางกล้อง
cam_stop_<บท>_<ชื่อ>                                                                               empty จุดแวะ (มีทิศที่กล้องมอง)
```

## 3. โครงโค้ดฝั่งเว็บ

```
app/house/page.tsx            route ของ v3 (noindex จนกว่าปล่อย) → ตอนปล่อยย้ายเป็น /
app/story/page.tsx            v2 ย้ายมา (ทำงานเหมือนเดิม) + โหมด embed สำหรับทีวี
components/house/             โค้ด 3D ทั้งหมด (ห้าม import จาก components/story/ ยกเว้น DESIGN-v3 อนุญาต)
  HouseShell.tsx              ตัวคุม: tier, โหลด, เสียง, บทปัจจุบัน, fallback
  HouseCanvas.tsx             <Canvas> (โหลดแบบ client-only)
  rooms/*.tsx                 1 ไฟล์ต่อห้อง (แบบ Maxime)
  CameraRig.tsx               อ่านความคืบหน้าการเลื่อน → ตำแหน่งกล้องจาก path.ts
  TvScreen.tsx                ทีวี + iframe ของ /story
  effects/*.ts                shader ไอกาแฟ ไอน้ำกระจก ทีวีซ่า อนุภาควาร์ป
  path.ts  beats.ts  tiers.ts  pure functions ทดสอบได้ (ตัวเลขทุกตัวอยู่ที่นี่)
  Hud/                        แผนผังบ้าน, คำบรรยาย, ปุ่มเสียง, skip, การ์ด Look closer (HTML)
content/house.ts              ข้อความใหม่ของ v3 เท่านั้น ที่เหลืออ่านจาก content/story.ts
public/house/                 house.glb + textures/*.webp + audio/*
tools/blender/                สคริปต์ Python ของ Blender
```

**แนวทางเลื่อน = เดิน:** ใช้วิธีเดียวกับ v2 (ScrollTrigger บน track สูง + stage sticky) แทน drei ScrollControls เพราะทีมรู้จัก GSAP แล้ว และเข้ากับ `/details`, ล็อกเลื่อน, การกลับจากหน้าอื่นที่ v2 แก้มาแล้ว ความคืบหน้า 0–1 ส่งเข้า `path.ts` ได้ตำแหน่งและทิศกล้อง (การตัดสินใจสุดท้ายใน ADR-0004)

## 4. งบประมาณ (เสนอ ยืนยันใน DESIGN-v3)

| สิ่ง | จอใหญ่ (high) | มือถือ (low) |
|---|---|---|
| `house.glb` (รูปทรงอย่างเดียว) | ≤ 1.5 MB | ใช้ไฟล์เดียวกัน |
| texture ทั้งหมด | ≤ 6 MB (ห้องละ 2048 px) | ≤ 2.5 MB (ห้องละ 1024 px) |
| เสียงทั้งหมด | ≤ 1.5 MB | โหลดเมื่อเปิดเสียงเท่านั้น |
| v2 ในทีวี | โหลดเมื่อถึงบท 7 เท่านั้น | ไม่ฝัง เปิดเต็มจอ |
| draw call | ≤ 60 | ≤ 40 |
| pixel ratio | สูงสุด 2 | สูงสุด 1.5 (ตาม DESIGN-v3) |
| Lighthouse | Performance ≥ 90 (หน้าแรกก่อนกด Enter), Accessibility ≥ 95 | เหมือนกัน |
| Effect shader | ทุกตัว | ลดเหลือไอน้ำกระจกกับแสงทีวี (ตาม DESIGN-v3) |

แสงตามเวลา: bake แต่ละห้องในเวลาที่คนดูเดินผ่าน (ครัวบ่าย, สวนเย็น, ห้องนอนกลางคืน) จึงไม่ต้องมีหลายชุดต่อห้อง ยกเว้น **ห้องนั่งเล่น** ที่เห็นสองรอบ (บ่ายในบท 3, ค่ำในบท 7) ใช้ 2 ชุด และ **ห้องลับ** มี 2 ชุด (มืด, โคมเปิด)

## 5. ความเสี่ยงทางเทคนิค
- Blender connector ทางการต้อง Blender 5.1+ ถ้าใช้ไม่ได้ ใช้ทางสำรองหรือรันสคริปต์ด้วย `blender -b`
- **bake ทั้งบ้านใช้เวลาเครื่องนาน** (Cycles) เริ่ม bake ห้องแรกให้เร็ว เพื่อรู้ว่าเครื่อง Owner ใช้เวลาเท่าไร
- iframe ใน 3D อาจตีกับการเลื่อนและโฟกัส ถ้าแก้ไม่ได้ ทีวีกลายเป็นลิงก์ไป `/story` แทน
- asset หลายแหล่งสไตล์อาจไม่เข้ากัน แก้ด้วยการ bake แสงชุดเดียวกันทั้งบ้าน
