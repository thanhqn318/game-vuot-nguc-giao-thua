# Kiến trúc kỹ thuật — Vượt Ngục Giao Thừa (`vuot-nguc-giao-thua`)

> Người viết: `tech-lead` · Cập nhật: 2026-12-01 (audit + dựng lại lõi sau bản khung do AI ngoài viết) ·
> Nguồn cơ chế: `docs/GDD.md` **v1.2** · Mỹ thuật: `docs/art-style.md` · Mạng/giọng: `studio/tech/voice-netcode-feasibility.md`.
> Ai cần sửa ngoài phạm vi của mình (bảng §4) → báo Producer, không tự sửa.

---

## 1. Công nghệ & chính sách phụ thuộc

| Thành phần | Phiên bản | Lý do |
|---|---|---|
| TypeScript | ^5.7 | Kiểu chặt (`strict`) cho lõi mô phỏng dùng chung host/máy khách/lưu game |
| Vite | ^6 | Dev server + build tĩnh; cũng dùng để đóng gói lõi sim chạy trong Node khi cần (xem §8.3) |
| Phaser | ^3.87 (đang cài 3.90) | Vẽ 2D, tilemap, âm thanh, bàn phím. **Chỉ** dùng ở `src/scenes/`, `src/systems/`, `src/ui/` |

**Chính sách phụ thuộc**
- `dependencies` hiện chỉ có `phaser`. Script sinh art/âm thanh dùng Node 20 thuần (`node:zlib`, `node:fs`).
- Thêm thư viện npm = ghi vào bảng trên (tên, phiên bản, lý do, ai duyệt) **trước** khi `npm install`. CLAUDE.md bắt buộc.
- Đã dự kiến, **chưa cài**: `wrangler` (devDependency, M1b) để chạy/triển khai máy chủ báo hiệu Cloudflare (§10). Chờ chủ dự án duyệt tài khoản Cloudflare.
- Không dùng thư viện WebRTC (PeerJS…): API trình duyệt + mẫu *perfect negotiation* là đủ (nghiên cứu khả thi §0).
- Không phần mềm cài ngoài npm (Godot/Unity…).

---

## 2. Hiển thị: một canvas, hai lớp

- Canvas Phaser **960×540** (= 2 × 480×270), `pixelArt: true`, `roundPixels: true`.
- **Lớp thế giới** `WorldScene`: camera `zoom = 2` → khung nhìn đúng **480×270 px thế giới**; tile 16×16, sprite 16×24 phóng ×2 sắc nét.
- **Lớp UI** `UiScene`: camera `zoom = 1`, vẽ 1:1 ở 960×540 với phông bitmap **`font-vn-18`** (dòng 18 px = 9 px nội — đáp ứng GDD §9 dấu chồng ≥ 9 px).
- **Phóng bội nguyên** (`src/main.ts`): `Scale.NONE` + `setZoom(n)` với n = ⌊min(cửa sổ / 960×540)⌋ → ×1 (thế giới ×2) hoặc ×2 (thế giới ×4, 1920×1080). Không bao giờ ×1,5 (= thế giới ×3, GDD §0 cấm). Cửa sổ < 960×540 (điện thoại, M2) → lùi về `FIT` (phóng lẻ, chấp nhận).
- Chữ gắn thế giới (bong bóng, tên, "?/!") vẽ ở `UiScene` bằng cách đổi tọa độ thế giới → màn hình (`(x - cam.scrollX) * 2`), không vẽ chữ trong `WorldScene`.

---

## 3. Kiến trúc lõi: host giữ trạng thái, mô phỏng 20 Hz thuần dữ liệu

```
 bàn phím / tay cầm / mic            (máy khách online: DataChannel)
          │                                       │
          ▼                                       ▼
   systems/keyboardInput ──► SimSession.enqueue(CommandDraft)   SimSession.receive(Command)
   voice/ (mức 0–3)                    │  hàng đợi lệnh (seq/tick)
                                       ▼
                        mỗi 50 ms: stepSimulation(state, lệnh của tick, metricsSink?)
                                       │   (src/sim/* — KHÔNG Phaser, KHÔNG DOM, KHÔNG Math.random)
                                       ▼
                                 GameState (JSON thuần)
                ┌──────────────────────┼───────────────────────────┐
                ▼                      ▼                           ▼
     WorldScene/UiScene vẽ     snapshot 15 Hz → máy khách     điểm lưu giai đoạn (lưu game,
     (chỉ ĐỌC state)           (T-009)                        chuyển chủ phòng — M2/M3)
```

**Luật bắt buộc (QA và review kiểm):**
1. `GameState` (`src/sim/types.ts`) chỉ chứa number/string/boolean/mảng/object thường. Không `Map`, `Set`, class, hàm, tham chiếu Phaser. `JSON.parse(JSON.stringify(state))` phải ra trạng thái tương đương. Có `schemaVersion` — đổi cấu trúc thì tăng `SCHEMA_VERSION` trong `sim/state.ts`.
2. **Mọi thay đổi trạng thái đi qua `Command`** (`input`, `switch_actor`, `skill`, `skip_phase`, `voice_level`, `debug`). Scene không gán trực tiếp vào `state`.
3. `stepSimulation` tất định: chỉ phụ thuộc `(state, commands)`. Số ngẫu nhiên lấy từ `sim/rng.ts` (`nextRandom(state)`, mulberry32, trạng thái trong `state.rngState`). Cấm `Math.random`, `Date.now`, `performance.now` trong `src/sim/`.
4. `input` là **phím đang giữ**: host lưu bản mới nhất ở `state.players[id].input` và áp mỗi tick → máy khách chỉ gửi khi đổi (đúng nghiên cứu khả thi §7.1). Hành động rời rạc là lệnh riêng.
5. Người chơi (`PlayerSlot`) tách khỏi nhân vật (`ActorState`): `players[pid].actorId` = đang cầm; `originalOwner[actor]` = người cầm ban đầu (thẻ bí mật, cảnh riêng — GDD 4.3, 5.9.3). Chơi đơn: một người chơi `'local'`.
6. Số liệu cân bằng/nội dung nằm ở `src/data/`; `src/sim/` chỉ có logic. Thấy hằng số gameplay trong `src/sim/` = lỗi (xem §12 các chỗ còn nợ).

**File lõi**

| File | Việc |
|---|---|
| `sim/types.ts` | `GameState`, `Command`, `DebugOp`, `PlayerSlot`, `ActorState`, `EnemyState` |
| `sim/state.ts` | `createM1InitialState(params)`, `soloParams()`, `controllerOf()`, `cloneState()`, `stateHash()` |
| `sim/engine.ts` | `stepSimulation()`, `applyCommand()`, di chuyển, đồng hồ/giai đoạn, `TICK_MS = 50` |
| `sim/session.ts` | `SimSession` (hàng đợi lệnh, bước cố định, ghi bản ghi), `replayRecording()` |
| `sim/level.ts` | Định dạng bản đồ, tra ô/zone, `rectHitsSolid()`, `countObstaclesOnRay()` |
| `sim/stealth.ts` | Zone hợp lệ/khả nghi/cấm, vùng che, trần an toàn, lính tuần/nhìn (bản tạm, T-004 làm lại) |
| `sim/metrics.ts` | Log chủ phòng cho số đo T1–T5 (GDD 5.8.17) — ngoài `GameState` |
| `sim/rng.ts` | RNG tất định |

**Thêm một loại lệnh mới:** thêm nhánh vào union `Command` (types.ts) → xử lý trong `applyCommand()` (engine.ts) → scene/hệ thống gọi `session.enqueue({...})`. Lệnh từ máy khách online đi cùng đường nên không phải viết lại.

---

## 4. Ai được sửa file nào

| Đường dẫn | Chủ sở hữu | Người khác |
|---|---|---|
| `package.json`, `vite.config.ts`, `tsconfig.json`, `index.html`, `.gitignore` | tech-lead | báo Producer |
| `src/main.ts`, `src/config.ts`, `src/sim/{types,state,engine,session,level,rng,metrics}.ts` | tech-lead | gameplay-programmer được **thêm** lệnh/trường theo §3 và ghi chú trong PR; đổi kiến trúc → hỏi tech-lead |
| `src/sim/stealth.ts`, `src/sim/<hệ thống mới>.ts` (collision, puzzles, ai, schedule…) | gameplay-programmer | |
| `src/systems/` (input, debug), `src/voice/`, `src/net/` (M1b) | tech-lead (khung) → gameplay-programmer (tính năng T-010/T-011) | |
| `src/scenes/*`, `src/ui/*` | gameplay-programmer (tech-lead giữ cấu trúc scene) | |
| `src/data/characters.ts`, `enemies.ts`, `items.ts`, `schedule.ts`, `m1Start.ts`, `night30.ts`, `voice.ts`, `suspicion.ts`… | game-designer (số liệu) | đổi **tên khóa/kiểu** → tech-lead/gameplay |
| `src/data/levels*.ts`, `src/data/levels.ts`, `src/data/tiles.ts` (thêm ký tự ô), `docs/levels/` | level-designer | `tiles.ts → frame`: pixel-artist |
| `src/data/puzzles.ts` (lời đố), `src/data/story*.ts` (thoại) | narrative-writer (lời) + game-designer (luật) | |
| `scripts/art/`, `public/assets/{sprites,tiles,ui,vfx}/`, `docs/ASSETS.md`, `docs/art-style.md` | pixel-artist | |
| `scripts/audio/`, `public/assets/audio/`, `docs/AUDIO.md` | sound-designer | |
| `docs/qa/` | qa-tester | |
| `docs/GDD.md`, `docs/design/` | game-designer | |
| `docs/BACKLOG.md` | Producer | |

---

## 5. Cấu trúc thư mục

```text
games/vuot-nguc-giao-thua/
├── index.html · package.json · tsconfig.json · vite.config.ts · .gitignore
├── docs/            GDD, story, art-style, ASSETS, AUDIO, TECH, BACKLOG, design/, levels/, qa/, preview/
├── public/assets/   sprites/ tiles/ ui/ vfx/ audio/      (chỉ file sinh bằng script)
├── scripts/art/     png.mjs palette.mjs font-vn.mjs font-test.mjs generate-m1-assets.mjs style-sample.mjs
├── scripts/audio/   generate-audio.mjs
└── src/
    ├── main.ts          cấu hình Phaser, phóng bội nguyên
    ├── config.ts        cờ build: VITE_VOICE_TIER, VITE_DEBUG
    ├── data/            MỌI số liệu & nội dung (designer/level/writer sửa)
    ├── sim/             lõi mô phỏng thuần (không Phaser)
    ├── systems/         keyboardInput.ts, debug.ts (cầu nối Phaser/DOM ↔ sim)
    ├── voice/           VoiceModule theo bậc A/B/C
    ├── net/             (M1b, T-009) transport WebRTC + báo hiệu
    ├── ui/              bitmapFont.ts, widget HUD
    └── scenes/          Boot, Title, World, Ui, Ending
```

---

## 6. Scene

```
BootScene ──► TitleScene ──(Enter: nhân vật chính)──► WorldScene ──launch──► UiScene (chạy song song, lớp trên)
 nạp asset     chọn nhân vật, trang thử phông [F]        tạo SimSession,          đọc session qua registry
 tạo anim                                                 vẽ thế giới              HUD 960×540
                                                              │ night30Finished / F2 (debug)
                                                              ▼
                                                          EndingScene ("Sự thật" mini) ──Enter──► TitleScene
 (M1b) TitleScene ──► LobbyScene (tạo/nhập mã phòng, phòng chờ có lính rơm) ──► WorldScene
```

- `WorldScene` tạo `SimSession` và đặt vào `this.registry` (`REGISTRY_SESSION`, `REGISTRY_LOCAL_PLAYER`). `UiScene`, `EndingScene` chỉ đọc từ đó.
- Hội ý, bàn gõ tường, đố chữ, bảng Tab: **overlay trong `UiScene`** (widget ở `src/ui/`), không phải scene riêng — tránh tạm dừng `WorldScene` (online không có tạm dừng tức thì, GDD 5.9.4).

---

## 7. Định dạng bản đồ (cho `level-designer`)

File: `src/data/levelsM1.ts` (kiểu `LevelDef` ở `src/sim/level.ts`), đăng ký trong `src/data/levels.ts`.
**Mọi tọa độ tính bằng Ô** (1 ô = 16 px), gốc (0,0) góc trên-trái của `grid`. Code tự đổi sang px.

| Trường | Kiểu | Ý nghĩa |
|---|---|---|
| `id` | string | `'m1'`, sau này `'k4'`, `'lobby'`… |
| `grid` | `string[]` | Mỗi chuỗi một hàng, **cùng độ dài**; ký tự theo bảng dưới. Sai độ dài/ký tự lạ → game báo lỗi khi nạp |
| `zones` | `{ id, name, area, rect:{x,y,w,h}, alwaysForbidden? }[]` | Khu cho HUD "Hợp lệ/Khả nghi/Cấm". `id` khu lao động phải khớp `LaborZoneId` trong `schedule.ts`. Zone đầu tiên chứa ô thắng |
| `defaultZone` | `{ name }` | Tên khi đứng ngoài mọi zone |
| `soundMasks` | `{ id, label, at, radiusTiles, reduction:1|2|3, activePhases }[]` | Vùng che tiếng (GDD 5.8.5) |
| `interactables` | `{ id, label, at, kind }[]` | Chỗ giấu, góc gõ, lò rèn, bếp, tủ VP, ô thoáng, song… |
| `actorSpawns` | `{ ti_sao, hai_lo, thay_khai, ut_ren }: {x,y}` | Vị trí đầu ván |
| `enemySpawns` | `{ uid, kind, suspectId?, area, at, angleDeg, patrolId }[]` | Đối thủ có mặt từ đầu |
| `patrolRoutes` | `Record<id, {x,y}[]>` | Lộ trình đi vòng; 1 điểm = gác đứng. Gồm cả `R_T1_*`, `R_T2_*` (GDD 5.3) |
| `crates` | `Record<id, {x,y}>` | Thùng đẩy được (vị trí lúc chơi nằm trong `GameState.cratePositions`) |

**Ký tự ô** (`src/data/tiles.ts` — thêm ký tự mới ở đây):

| Ký tự | Ô | Đặc (chặn đi) | Chặn nhìn | Vật cản tiếng |
|---|---|---|---|---|
| `#` | Tường đá | có | có | `stone` |
| `=` | Song sắt | có | không | `bars` |
| `D` / `d` | Cửa gỗ mở / đóng | không / có | không / có | — / `wood` [M2] |
| `I` / `i` | Cửa sắt mở / khóa | không / có | không | — / `iron` (tính như song) |
| `V` | Ô thoáng 12 px | có (trừ Tí đang Chui) | có | `stone` |
| `_` | Rào thấp / mép mái | có | không | — |
| `.` `,` | Sàn đá / sân đất | không | không | — |
| ` ` | Ngoài bản đồ | có | có | `stone` |

**Luật vẽ bắt buộc (GDD 5.8.4, 7.1 — B5):**
- Mọi tường ngăn giữa hai phòng dày **đúng 1 ô** trong `grid` (phần tường cao 2 ô ở góc 3/4 chỉ là hình vẽ, không phải ô đặc). Đặc biệt **góc gõ buồng nam ↔ hầm**.
- Game đếm vật cản theo **đoạn liên tiếp trên tia Bresenham** từ ô người nói → ô người nghe (`countObstaclesOnRay`): một đoạn ô `#` liền nhau = **1 bức**, dày 1 hay 3 ô như nhau; hai đoạn cách nhau ≥ 1 ô không-tường = 2 bức. Song/cửa đếm cùng cách. Ô đứng của hai bên không tính.
- Ô/cửa thay đổi lúc chơi (mở khóa, song đã dũa…) ghi vào `GameState.tileOverrides["x,y"] = 'ký tự'`, không sửa `grid`.

**Va chạm tường (lỗi Producer phát hiện):** lõi **đã có** lưới ô đặc + `rectHitsSolid(level, state, left, top, w, h, canCrawl)` (hitbox chân `FOOT_HITBOX` 10×6, `data/characters.ts`). `engine.moveActor` hiện **chỉ kẹp trong biên bản đồ** — đi xuyên tường. Cài va chạm (dịch X rồi Y, chặn trục nào chạm), lính không đi xuyên tường, nón nhìn bị tường chặn: **T-004, gameplay-programmer**. Có `TODO(T-004)` tại chỗ.

> `levelsM1.ts` hiện là **bản tạm** do tech-lead chép 1:1 bố cục cũ (vốn vẽ cứng trong WorldScene) sang lưới 56×17. **Chưa khớp** `docs/levels/m1-k1-k3.md` và GDD 7.1 (thiếu hầm, kho xưởng, kho bếp, ô phát cơm, phòng thăm…). Level-designer thay ở T-002.

---

## 8. Quy ước asset & gỡ rối

### 8.1. Tên & kích thước asset

| Loại | Key Phaser | File | Kích thước |
|---|---|---|---|
| Nhân vật / NPC | `spr-<id>` (`spr-ti_sao`, `spr-guard`…) | `public/assets/sprites/<id>.png` | khung 16×24, sheet ngang; anim `<id>-idle`, `<id>-walk` (tạo ở BootScene) |
| Tileset | `tiles-<tên>` (`tiles-prison`) | `public/assets/tiles/<tên>.png` | 16×16, sheet ngang; chỉ số khung khai ở `data/tiles.ts` |
| Đồ vật / prop | `prop-<tên>`, icon `item-<id>` | `public/assets/sprites/` | 16×16 (icon), prop theo bội 16 |
| UI | `ui-<tên>` (`ui-oil-lamp`, `ui-portraits`) | `public/assets/ui/` | vẽ ở lớp 960×540: chân dung 48×48 |
| Phông | `font-vn-18` (texture `font-vn-18-tex` + json `font-vn-18-meta`) | `public/assets/ui/font-vn-18.{png,json}` | dòng 18 px |
| Hiệu ứng | `vfx-<tên>` | `public/assets/vfx/` | bội 16 |
| Âm thanh | `sfx-<tên>`, nhạc `bgm-<tên>` | `public/assets/audio/<key>.wav` | WAV 16-bit mono 22050 Hz, đỉnh ≤ −3 dBFS |

Id trong key dùng `snake_case` ASCII trùng id trong `src/data/` (vd. `spr-hai_lo` ↔ `ActorId 'hai_lo'`). Asset mới: pixel-artist/sound-designer thêm vào script + `docs/ASSETS.md` / `docs/AUDIO.md`; gameplay thêm dòng `load` ở `BootScene`.

### 8.2. Móc gỡ rối `window.__VNGT_DEBUG__` (qa-tester)

Bật khi `npm run dev`, hoặc bản build với `VITE_DEBUG=1`. Mọi hàm **sửa** trạng thái đi qua lệnh `debug` → nằm trong bản ghi replay.

| Hàm | Việc |
|---|---|
| `getState()` · `hash()` · `getLogs()` · `config` | Đọc bản sao trạng thái / băm FNV / log sim / cờ build |
| `teleport(actor, tx, ty)` · `setClock(h, m)` · `jumpPhase(phaseId?)` · `set('actors.ut_ren.suspicion', 60)` | Sửa trạng thái (áp ở tick kế) |
| `input({moveX:1, run:true})` · `switchActor('ti_sao')` | Điều khiển như người chơi |
| `pause()` · `resume()` · `step(n)` | Dừng vòng lặp, chạy đúng n tick (50 ms/tick) |
| `getRecording()` · `replay(rec)` · `watch(rec)` · `newGame(seed, actor)` | Ghi/phát lại tất định (dưới) |
| `setRun(n)` · `getMetrics()` · `downloadMetrics()` | Log số đo T1–T5 (GDD 5.8.17) |

### 8.3. Replay tất định (seed + lệnh)

- `Recording = { params (seed, nhân vật, người chơi), commands[] (có tick), ticks, finalHash }`.
- `replay(rec)` chạy lại **không vẽ** và trả `{ hash, matches }`. `matches: false` = sim không tất định → lỗi chặn (báo tech-lead).
- `watch(rec)` khởi động lại WorldScene và phát lại có hình (bỏ qua bàn phím).
- QA viết kịch bản lời giải (GDD 13 tiêu chí 1) dưới dạng bản ghi JSON trong `docs/qa/replays/` rồi `replay()` trên mỗi build.
- Chạy trong Node không cần trình duyệt (đã kiểm khi audit): `npx vite build --ssr <file-test>.ts --outDir <tạm>` rồi `node`. Đề xuất T-016 đóng gói thành `npm run sim:test` (không cần thư viện mới).

---

## 9. Giọng: một cờ build chọn bậc (GDD 5.8.12)

`VITE_VOICE_TIER = A | B | C` (mặc định **B**) đọc ở `src/config.ts` → `createVoiceModule(tier)` (`src/voice/index.ts`). Phần còn lại của game chỉ thấy `VoiceModule.currentLevel()`; sim chỉ nhận số 0–3 qua lệnh `voice_level`.

| Bậc | Mô-đun | Mốc |
|---|---|---|
| C | `NoVoice` — không mở mic | có |
| B | `MicMeter`: `getUserMedia({echoCancellation:true, noiseSuppression:true, autoGainControl:false, channelCount:1})` → `AnalyserNode` RMS → dBFS → hiệu chỉnh 3 bước → VAD → bậc 0–3, gửi 5 Hz + khi đổi | **T-010** (hiện là stub `NoVoice`) |
| A | `MicMeter` + `ProximityVoice`: WebRTC lưới đầy đủ; mỗi người nói từ xa `MediaStreamSource → BiquadFilter(lowpass) → Gain → StereoPanner → Compressor (−18 dBFS, 12:1, trần −3 dBFS)`; suy hao theo `countObstaclesOnRay` + `VOICE_PARAMS.obstacle/prox` | **T-011** |

Đặt cờ: tạo `.env.local` chứa `VITE_VOICE_TIER=C` (đã bị `.gitignore` chặn) hoặc `VITE_VOICE_TIER=A npm run build`.
Tham số giọng: `src/data/voice.ts` (khóa theo GDD v1.2 §5.8.13, gồm `rules.disperseIsOrder=false`, `rules.watchSpeaker=false`, `ceiling.maxShownStrongMask`, `react.voiceInvestigateCooldownMs=20000`, `react.postInvestigatesVoice=false`). **Tầm nghe** chỉ ở bảng `EARS` trong `src/data/enemies.ts` (bảng người nghe duy nhất, GDD 5.1; `earsRangeTiles(kind, 'N'|'V', level, isM1)`). Hồi "Đi xem do giọng" theo từng lính: `EnemyState.voiceInvestigateCooldownMs`.

**Log chủ phòng T1–T5** (GDD 5.8.17): `sim/metrics.ts`. `stepSimulation(state, cmds, sink)` phát `voice_investigate_start/end`, `disperse_shout`, `disperse_hold_end`, `forbidden_action_start` (gameplay cài ở T-004/T-010); `SimSession` tự ghi `voice_level_sample` mỗi 200 ms. Mỗi bản ghi có `tick, phase, run, earsOn, guardId, speakerPlayerId, speakerActorId, voiceLevel, distTiles, inMask`. Log nằm ngoài `GameState`, không gửi mạng, không vào bản lưu.

**Riêng tư (GDD 5.8.15, nguyên văn):** Không ghi âm, không lưu, không gửi giọng tới máy chủ nào; không nhận dạng tiếng nói. Luật chỉ dùng một con số 0–3 tính trên máy bạn. Giọng đi P2P qua WebRTC, mã hóa DTLS-SRTP; TURN chỉ chuyển gói đã mã hóa. P2P lộ IP công cộng giữa bạn cùng phòng; có tùy chọn "chỉ qua máy chuyển tiếp". Mic chỉ mở trong phòng, biểu tượng mic luôn hiện. *Pháp lý NĐ 13/2023/NĐ-CP & Luật Bảo vệ dữ liệu cá nhân: cần kiểm chứng; hỏi chuyên gia trước khi bán.*

---

## 10. Mạng (M1a online 2 máy → M1b giọng) — kế hoạch từ nghiên cứu khả thi

**Topology lai:** dữ liệu game hình sao qua chủ phòng; giọng (bậc A) lưới đầy đủ (4 người = 6 kết nối).

**Báo hiệu:** **Cloudflare Workers + Durable Objects** (1 DO = 1 phòng, WebSocket Hibernation). Dự phòng: Node `ws` ~150 dòng trên VPS. Không dùng PeerJS cloud khi phát hành. Mã nguồn đặt ở `games/vuot-nguc-giao-thua/server/signaling/` (thêm `wrangler` devDependency khi được duyệt).
1. "Tạo phòng" → Worker sinh mã 5 ký tự từ `ABCDEFGHJKLMNPQRSTUVWXYZ23456789` (bỏ 0/O/1/I), kiểm trùng, tạo DO theo mã.
2. Bạn nhập mã + `playerId` (UUID trong `localStorage`, phục vụ vào lại) → **chủ phòng duyệt** (Nhận/Từ chối).
3. DO chỉ chuyển `offer/answer/candidate` giữa các `playerId`; mỗi cặp dùng *perfect negotiation* (bên polite = `playerId` nhỏ hơn).
4. DO cấp **thông tin TURN ngắn hạn** cho từng người (không nhúng khóa TURN vào client).
5. WebSocket giữ mở để vào lại, ICE restart, **giữ nguyên mã phòng khi đổi chủ phòng**. Phòng hết hạn ~6 giờ; giới hạn nhập mã 10 lần/phút/IP.

**NAT/TURN:** STUN + **TURN ngay từ M1** — ưu tiên **Cloudflare Realtime TURN** (`turns:` cổng 443 cho mạng chặn UDP), dự phòng coturn trên VPS Singapore. Tham số URL `?relay=1` → `iceTransportPolicy: 'relay'` để QA ép đi TURN (tiêu chí 21). Ghi `candidateType` cặp được chọn vào log để biết tỷ lệ TURN thực ở VN. Chi phí dự kiến 0–6 USD/tháng — **chờ chủ dự án duyệt tài khoản**.

**Kênh dữ liệu (khách ↔ chủ phòng):**

| Kênh | Cấu hình | Nội dung |
|---|---|---|
| `state` | `ordered:false, maxRetransmits:0` | Snapshot 15 Hz (vị trí/hướng/trạng thái nhân vật, lính, cửa, đồng hồ, `players[me].lastSeq`); JSON trước, > 1 KB thì chuyển `DataView` |
| `rel` | tin cậy, có thứ tự | Lệnh rời rạc, sự kiện, **thông tin riêng từng người** (chỉ gửi trên kênh người đó — GDD 5.9.2), điểm lưu giai đoạn, bậc mic 1 byte (khách→chủ), trần an toàn 1 byte (chủ→khách) |

**Cắm vào lõi hiện có (T-009):** chủ phòng chạy `SimSession` như chơi đơn; `players` có nhiều `PlayerSlot`; lệnh nhận từ `rel` → `session.receive(cmd)` (từ chối `type:'debug'` của khách). Máy khách giữ một `GameState` cục bộ từ snapshot, **dự đoán di chuyển** nhân vật của mình bằng chính `moveActor` (va chạm lưới tất định), bỏ lệnh ≤ `lastSeq` rồi chạy lại phần còn lại; thực thể khác nội suy trễ ~100 ms. Snapshot = phần cắt của `GameState` — **không** gửi thẻ bí mật/lựa chọn riêng của người khác.
**Chủ phòng rời:** mô phỏng dừng, chờ 60 s, người khác "Làm chủ phòng" → nạp **điểm lưu giai đoạn** (bản sao `GameState` chủ phòng gửi mọi máy đầu mỗi giai đoạn). Tab chủ phòng ẩn → "Chủ phòng tạm vắng" (không chạy sim nền bằng timer).

---

## 11. Lưu game

- M1: điểm lưu giai đoạn **trong bộ nhớ** (`cloneState`) cho chuyển chủ phòng. M3: 3 ô lưu chơi đơn ở **`localStorage`** (một `GameState` JSON ~20–60 KB, xa dưới giới hạn ~5 MB; IndexedDB chỉ khi vượt 1 MB). Khóa: `vngt.save.<slot>`, `vngt.playerId`, `vngt.settings`, `vngt.micCalib`.
- Bản lưu kiểm `schemaVersion`; khác phiên bản → báo "bản lưu cũ", không nạp bừa.
- **Bản lưu và máy chủ phòng chứa bí mật của mọi người** (thẻ bí mật, lựa chọn cảnh riêng, kẻ chỉ điểm) — chấp nhận với nhóm bạn (GDD 5.9.2, 10).

---

## 12. Cách thêm nội dung

**Kẻ địch mới**
1. `src/sim/types.ts`: thêm id vào `EnemyId` (tech-lead/gameplay).
2. `src/data/enemies.ts`: thêm `ENEMY_STATS[id]` (tốc độ, nón nhìn) + `EARS_BY_ENEMY[id]` (hồ sơ tai) — designer.
3. `src/data/levels*.ts`: thêm `enemySpawns` + `patrolRoutes` — level-designer.
4. Sprite `spr-<id>` (pixel-artist) + dòng load ở `BootScene`; hành vi đặc biệt (thư ký nhìn bàn, đèn pha) → nhánh trong `sim/stealth.ts` (gameplay).

**Đồ vật / công thức mới**
1. `ItemId` trong `types.ts`; `ITEMS[id]` (cấm, nặng, tên) và `RECIPES` trong `src/data/items.ts`.
2. Icon `item-<id>`; điểm lấy đồ = `interactables` trong bản đồ.

**Giai đoạn / lịch:** `src/data/schedule.ts` (`DAY_SCHEDULE`, `secPerHour`, `durationRealSec`). Thêm `PhaseId` mới ở `types.ts`.

**Còn nợ (chuyển sang `src/data/` khi làm T-004):** hằng số Nghi ngờ (+10/s, +25/s) và xoay gác 4000 ms trong `sim/stealth.ts`; công thức trần an toàn ở `stealth.ts` vẫn là bản v1.1 (chưa `Leff`, `marginTiles`, tường).

---

## 13. Lệnh (chạy trong `games/vuot-nguc-giao-thua/`)

| Lệnh | Việc |
|---|---|
| `npm install` | Cài phaser, vite, typescript |
| `npm run dev` | Dev server http://localhost:5174 (móc debug bật) |
| `npm run build` | `tsc` (kiểm kiểu, không xuất) + `vite build` → `dist/` (Phaser tách chunk riêng) |
| `npm run preview` | Xem bản build |
| `npm run assets` | Sinh phông + sprite/tile (`scripts/art/`) |
| `npm run audio` | Sinh WAV (`scripts/audio/`) |
| `VITE_VOICE_TIER=A npm run build` · `VITE_DEBUG=1 npm run build` | Build với bậc giọng / móc debug |

Mọi thay đổi code phải qua `npm run build` trước khi bàn giao.
