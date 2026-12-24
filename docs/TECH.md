# Kiến trúc kỹ thuật — Vượt Ngục Giao Thừa (`vuot-nguc-giao-thua`)

> Người viết: `tech-lead` · Cập nhật: **2026-12-24** (T-035 #4b/#11: `sim:paths` đo đường B, lỗ rào, cận trên D5; ô `^` và định dạng
> dữ liệu đêm §7.1 · T-062: `npm test` chạy song song, `sim:test:long`, `test:all`, ngân sách CPU §8.3 · T-037: cờ tính năng §13.3).
> Lần trước 2026-12-23 (T-035: hạ tầng kiểm thử M2 — replay vàng có `expect`, `walkTo`,
> `sim:paths`, `sim:stuck`, khung `src/sim/tests/`, tách `m2Features.ts` → `src/sim/full/`; thêm `knockKeys.ts` (T-032), ô `Y`/`C` (T-033)).
> Lần trước 2026-12-08 (T-022: viết lại phần mạng, giọng, lưu game, `server/`, lệnh test/LAN theo kiểm toán `studio/reviews/code-audit-2026-12-08.md`) ·
> Nguồn cơ chế: `docs/GDD.md` (v1.4b đã duyệt; v1.5 chờ T-023) · Mỹ thuật: `docs/art-style.md` · Mạng/giọng: `studio/tech/voice-netcode-feasibility.md`.
> Ai cần sửa ngoài phạm vi của mình (bảng §4) → báo Producer, không tự sửa.

---

## 1. Công nghệ & chính sách phụ thuộc

| Thành phần | Phiên bản | Lý do |
|---|---|---|
| **Node.js** | **≥ 20** (máy dev: 20.19.4) | Chạy Vite, `tsc`, script sinh asset, máy chủ báo hiệu LAN, test |
| TypeScript | ^5.7 | Kiểu chặt (`strict`) cho lõi mô phỏng dùng chung host/máy khách/lưu game |
| Vite | ^6 | Dev server + build tĩnh; đóng gói test chạy trong Node (`--ssr`, §8.3); máy chủ web cho LAN (§10.6) |
| Phaser | ^3.87 (đang cài 3.90) | Vẽ 2D, tilemap, âm thanh, bàn phím. **Chỉ** dùng ở `src/scenes/`, `src/systems/`, `src/ui/` |

**Bắt buộc Node 20 — vì sao có `scripts/check-node.cjs`**
- Trên máy này lệnh `node` mặc định là **v14**. Vite 6 trên Node 14 chết vì lỗi cú pháp (`||=`) **nhưng vẫn trả exit 0**
  (đã thử 2026-12-08) → `npm run build` trông như thành công mà không có bản build.
- Vì vậy `package.json` có `"engines": { "node": ">=20" }` và **mọi** script npm (`dev`, `build`, `preview`, `test`, `*:test`, `lan*`,
  `assets`, `audio`) chạy `node scripts/check-node.cjs` trước: Node < 20 → in hướng dẫn và **thoát mã 1**. File này cố ý viết
  CommonJS cú pháp cũ để chạy được cả trên Node 12/14.
- Đổi sang Node 20: `nvm use 20.19.4` (cửa sổ Administrator), hoặc trong Git Bash cho riêng cửa sổ đó:
  `export PATH="/c/Users/<tên>/AppData/Roaming/nvm/v20.19.4:$PATH"`. Kiểm bằng `node -v`.

**Chính sách phụ thuộc**
- `dependencies` chỉ có `phaser`; `devDependencies` chỉ `typescript`, `vite`. Script sinh art/âm thanh, máy chủ báo hiệu LAN
  (`server/signaling/local-ws.mjs` — WebSocket tự viết trên `node:http`) và mọi trình chạy test dùng Node 20 thuần.
- Thêm thư viện npm = ghi vào bảng trên (tên, phiên bản, lý do, ai duyệt) **trước** khi `npm install`. CLAUDE.md bắt buộc.
- Đã dự kiến, **chưa cài**: `wrangler` (devDependency) để chạy/triển khai máy chủ báo hiệu Cloudflare (§10.5). Chờ chủ dự án duyệt tài khoản Cloudflare.
- Không dùng thư viện WebRTC (PeerJS…): API trình duyệt + mẫu *perfect negotiation* là đủ.
- Không phần mềm cài ngoài npm (Godot/Unity…).

---

## 2. Hiển thị: một canvas, hai lớp

- Canvas Phaser **960×540** (= 2 × 480×270), `pixelArt: true`, `roundPixels: true`.
- **Lớp thế giới** `WorldScene`: camera `zoom = 2` → khung nhìn đúng **480×270 px thế giới**; tile 16×16, sprite 16×24 phóng ×2 sắc nét.
- **Lớp UI** `UiScene`: camera `zoom = 1`, vẽ 1:1 ở 960×540 với phông bitmap **`font-vn-18`** (dòng 18 px = 9 px nội — đáp ứng GDD §9 dấu chồng ≥ 9 px).
- **Phóng bội nguyên** (`src/main.ts`): `Scale.NONE` + `setZoom(n)` với n = ⌊min(cửa sổ / 960×540)⌋ → ×1 (thế giới ×2) hoặc ×2 (thế giới ×4, 1920×1080). Không bao giờ ×1,5 (= thế giới ×3, GDD §0 cấm). Cửa sổ < 960×540 (điện thoại) → lùi về `FIT` (phóng lẻ, chấp nhận).
- Chữ gắn thế giới (bong bóng, tên, "?/!") vẽ ở `UiScene` bằng cách đổi tọa độ thế giới → màn hình (`(x - cam.scrollX) * 2`), không vẽ chữ trong `WorldScene`.

---

## 3. Kiến trúc lõi: host giữ trạng thái, mô phỏng 20 Hz thuần dữ liệu

```
 bàn phím / mic                          (máy khách online: DataChannel `rel`)
          │                                       │
          ▼                                       ▼
   systems/keyboardInput ──► SimSession.enqueue(CommandDraft)   validateGuestCommand → SimSession.receive(Command)
   voice/ (mức 0–3)                    │  hàng đợi lệnh (seq/tick)
                                       ▼
                        mỗi 50 ms: stepSimulation(state, lệnh của tick, metricsSink?)
                                       │   (src/sim/* — KHÔNG Phaser, KHÔNG DOM, KHÔNG Math.random)
                                       ▼
                                 GameState (JSON thuần)
                ┌──────────────────────┼───────────────────────────┐
                ▼                      ▼                           ▼
     WorldScene/UiScene vẽ     snapshot 15 Hz đã lọc        điểm lưu giai đoạn: ô lưu localStorage (§11),
     (chỉ ĐỌC state)           theo người nhận (§10)         `stage_save` cho chuyển chủ phòng (§10.4)
```

**Luật bắt buộc (QA và review kiểm):**
1. `GameState` (`src/sim/types.ts`) chỉ chứa number/string/boolean/mảng/object thường. Không `Map`, `Set`, class, hàm, tham chiếu Phaser. `JSON.parse(JSON.stringify(state))` phải ra trạng thái tương đương. Có `schemaVersion` — đổi cấu trúc thì tăng `SCHEMA_VERSION` trong `sim/state.ts` (hiện **9**).
2. **Mọi thay đổi trạng thái đi qua `Command`**. Scene không gán trực tiếp vào `state`.
3. `stepSimulation` tất định: chỉ phụ thuộc `(state, commands)`. Số ngẫu nhiên lấy từ `sim/rng.ts` (`nextRandom(state)`, mulberry32, trạng thái trong `state.rngState`). Cấm `Math.random`, `Date.now`, `performance.now` trong `src/sim/` (ngoại lệ duy nhất: `src/sim/tools/cli.ts` `wallClockMs()` và `cpuTimeMs()` (T-062) để đo thời gian chạy công cụ/bộ test — không bao giờ đi vào `GameState`).
4. `input` là **phím đang giữ**: host lưu bản mới nhất ở `state.players[id].input` và áp mỗi tick → máy khách chỉ gửi khi đổi. Hành động rời rạc là lệnh riêng.
5. Người chơi (`PlayerSlot`) tách khỏi nhân vật (`ActorState`): `players[pid].actorId` = đang cầm; `originalOwner[actor]` = người cầm ban đầu (thẻ bí mật, cảnh riêng — GDD 4.3, 5.9.3). Chơi đơn: một người chơi `'local'`.
6. Số liệu cân bằng/nội dung nằm ở `src/data/`; `src/sim/` chỉ có logic. Thấy hằng số gameplay trong `src/sim/` = lỗi (danh sách nợ: BACKLOG "Nợ kỹ thuật").
7. **Lệnh từ máy khách không được tin**: chủ phòng chạy `validateGuestCommand` (`src/net/validateGuestCommand.ts`, T-018) trước `session.receive` — kiểm kiểu/miền mọi trường, chặn lệnh chỉ-chủ-phòng (`debug`, `set_ears_on`), chặn giả `playerId`, giới hạn tốc độ (chi tiết §10.3a). Thêm loại lệnh mới = **phải** thêm nhánh kiểm ở đó + test ca âm.
8. **Sim tự phòng thủ** (hai lớp, không thay nhau): đường chơi đơn, lệnh của chính chủ phòng, `debug` và **phát lại bản ghi** không đi qua `validateGuestCommand` → `engine.ts`/`applyCommand` phải tự kẹp/bỏ giá trị vô lý (vd. `moveX/moveY` về −1…1, chuỗi không phải chuỗi) **mà không ném lỗi** giữa `stepSimulation`. Lớp mạng **từ chối**, lớp sim **kẹp** — cả hai đều cần.

**File lõi**

| File | Việc |
|---|---|
| `sim/types.ts` | `GameState`, `Command`, `DebugOp`, `PlayerSlot`, `ActorState`, `EnemyState` |
| `sim/state.ts` | `createM1InitialState(params)`, `soloParams()`, `controllerOf()`, `cloneState()`, `stateHash()`, `SCHEMA_VERSION` |
| `sim/engine.ts` | `stepSimulation()`, `applyCommand()`, đồng hồ/giai đoạn, `TICK_MS = 50` |
| `sim/movement.ts` | `moveWithCollision()` (va chạm lưới ô, trượt tường), `ensureUnstuck()` |
| `sim/session.ts` | `SimSession` (hàng đợi lệnh, bước cố định, ghi bản ghi), `replayRecording()` |
| `sim/level.ts` | Định dạng bản đồ, tra ô/zone, `rectHitsSolid()`, `countObstaclesOnRay()` |
| `sim/stealth.ts`, `vision.ts`, `zones.ts`, `zoneHelpers.ts` | Zone hợp lệ/khả nghi/cấm, nón nhìn, trần an toàn, lính tuần |
| `sim/interact.ts`, `storyEvents.ts`, `night30*.ts` | Tương tác, sự kiện cốt truyện, đêm 30 |
| `sim/full/*.ts` (T-035, tách từ `m2Features.ts`) | Tính năng riêng bản `full` (M2), mỗi file một nhóm nội dung — bảng dưới |
| `sim/metrics.ts` | Log chủ phòng cho số đo T1–T5 (GDD 5.8.17) — ngoài `GameState` |
| `sim/rng.ts` | RNG tất định |
| `sim/featureFlags.ts` (T-037) | Cổng đọc **duy nhất** của cờ tính năng: `isFeatureEnabled(state, cờ, '<móc>')` (§13.3) |
| `sim/runSimTests.ts` | Bộ test sim: ca cũ (`legacy`) + replay vàng (`replays`) + tự nạp `sim/tests/*.test.ts`; chạy theo phần bằng `--shard` (§8.3) |
| `sim/tests/` | `harness.ts` (check, helper), `replays.ts` (định dạng replay vàng + `expect`), `*.test.ts` (ca theo từng việc: `run()` nhanh, `runLong()` dài) |
| `sim/tools/` | Công cụ chạy trong Node, **không** nằm trong game: `sim:paths` (`simPaths.ts` thư viện + `runSimPaths.ts` dòng lệnh), `sim:stuck`, `walkTo` (§8.3) |
| `systems/knockKeys.ts` (T-032) | Phím E / nút A phía người chơi: mở bàn gõ, `knock_press`/`knock_tap`, "nhả rồi bấm lại". Không Phaser — `WorldScene` truyền trạng thái từng khung, `sim:test` kiểm cùng `SimSession` thật |

**`src/sim/full/` — bản đầy đủ M2** (tách `m2Features.ts` ở T-035 #7, **không đổi hành vi**: thân hàm giữ nguyên chữ; đã so
hash 3 ván `full` chạy yên × 21 mốc + 6 mốc ván có lệnh M2 giữa mã cũ và mới — giống hệt). Tài liệu cũ ghi `m2Features.ts:<dòng>` → tra cột phải.

| File | Nội dung | Hàm (dòng cũ trong `m2Features.ts`) | Việc M2 hay sửa |
|---|---|---|---|
| `full/day.ts` | Sang ngày mới 5:30, bước M2 mỗi tick (điều phối), rọi đèn đêm | `onNewDayStartFull` (16–48), `stepM2Features` (51–130, giờ gọi 5 bước con theo đúng thứ tự cũ), rọi đèn (112–129) | T-038 |
| `full/council.ts` | Hội ý H1, H5 (bỏ phiếu, đếm ngược, AI theo người dẫn), 2 dấu hiệu ngày 29, đối chất | bước 1–2 & 4 (54–75, 94–104), `applyH1Vote`…`resolveH5Votes` (132–271), `applyConfrontStart/Choice` (428–465) | T-041, T-043, T-046 |
| `full/khai.ts` | Phím Q: Khải (Ăn nói, Giải thích giúp, Đọc & viết), Vật ngã của Hai Lò | `handleM2Skill`, `applyKhaiExplain`, `applyKhaiWrite` (273–388) | T-039 |
| `full/informer.ts` | Kẻ chỉ điểm: bẫy tin giả | bước 3 (77–92), `applyPlantFakeRumor` (390–396) | T-044, T-045 |
| `full/puzzles.ts` | W1, W2 (đố hầm), W4, Bảy Thận (P9, P5 dự phòng, trình giấy), trạm xá (P7) | bước 5 (106–110), `applyW1GuessBrick`, `applyW4GuessSpot` (398–426), `applyBayThanAction`, `applyRequestClinicVisit`, `solveNextCellarRiddle` (467–539) | T-040–T-043, T-045 |

**Thêm một loại lệnh mới:** thêm nhánh vào union `Command` (types.ts) → xử lý trong `applyCommand()` (engine.ts) → **thêm nhánh kiểm trong `net/validateGuestCommand.ts`** → scene/hệ thống gọi `session.enqueue({...})`. Lệnh từ máy khách online đi cùng đường nên không phải viết lại.

---

## 4. Ai được sửa file nào

| Đường dẫn | Chủ sở hữu | Người khác |
|---|---|---|
| `package.json`, `vite.config.ts`, `tsconfig.json`, `index.html`, `.gitignore` | tech-lead | báo Producer |
| `scripts/check-node.cjs`, `scripts/ssr-test.mjs`, `scripts/sim-test.mjs`, `scripts/test-all.mjs`, `scripts/lan.mjs` | tech-lead | qa-tester báo lỗi, không tự sửa |
| `src/sim/tools/*` (sim:paths = `simPaths.ts` + `runSimPaths.ts`, sim:stuck, walkTo, pathfind), `src/sim/tests/harness.ts`, `src/sim/tests/replays.ts`, `src/sim/tests/t035.test.ts`, khung `src/sim/runSimTests.ts` (`--shard`, §13, §14, ngân sách) | tech-lead | qa-tester / gameplay **dùng**; cần thêm toán tử `expect` hay tùy chọn `walkTo` → báo tech-lead |
| `src/sim/tests/<việc>.test.ts` (vd. `t038.test.ts`) | người làm việc đó (gameplay-programmer; qa-tester cho ca kiểm của QA) | mỗi việc một file — không sửa chung `runSimTests.ts`. `t020.test.ts` = ca T-020 L5 chuyển từ §12 (gameplay-programmer như ca cũ) |
| `src/sim/full/*.ts` | gameplay-programmer | xem bảng `src/sim/full/` ở §3 |
| `server/signaling/*` (`local-ws.mjs`, `local-ws.test.mjs`, `cf-worker.ts`) | tech-lead | |
| `src/main.ts`, `src/config.ts`, `src/vite-env.d.ts`, `src/sim/{types,state,engine,session,level,rng,metrics,movement}.ts` | tech-lead | gameplay-programmer được **thêm** lệnh/trường/cờ theo §3 và ghi chú; đổi kiến trúc → hỏi tech-lead |
| `src/sim/<hệ thống>.ts` (stealth, vision, interact, storyEvents, night30…), các ca cũ §1–§12 trong `src/sim/runSimTests.ts` (ca mới: file `.test.ts` riêng) | gameplay-programmer | |
| `src/net/*` (`peerSession`, `protocol`, `snapshot`, `prediction`, `validateGuestCommand`, `runNetTests`) | tech-lead (kiến trúc, giao thức) + gameplay-programmer (tính năng) | đổi định dạng gói tin → tech-lead duyệt |
| `src/systems/` (keyboardInput, knockKeys, debug, storage, audioDirector), `src/voice/` | tech-lead (khung) → gameplay-programmer (tính năng) | |
| `src/scenes/*`, `src/ui/*` | gameplay-programmer (tech-lead giữ cấu trúc scene) | |
| `src/data/characters.ts`, `enemies.ts`, `items.ts`, `schedule.ts`, `m1Start.ts`, `night30.ts`, `voice.ts`, `suspicion.ts`, `settings.ts`… | game-designer (số liệu) | đổi **tên khóa/kiểu** → tech-lead/gameplay |
| `src/data/levels*.ts`, `src/data/tiles.ts` (thêm ký tự ô), `docs/levels/` | level-designer | `tiles.ts → frame`: pixel-artist |
| `src/data/puzzles.ts` (lời đố), `src/data/story*.ts` (thoại), `src/data/historyNotes.ts` | narrative-writer (lời) + game-designer (luật) | |
| `scripts/art/`, `public/assets/{sprites,tiles,ui,vfx}/`, `docs/ASSETS.md`, `docs/art-style.md` | pixel-artist | |
| `scripts/audio/`, `public/assets/audio/`, `docs/AUDIO.md` | sound-designer | |
| `docs/qa/` (gồm `docs/qa/replays/`, `docs/qa/evidence/`) | qa-tester | |
| `docs/GDD.md`, `docs/design/` | game-designer | |
| `docs/BACKLOG.md` | Producer | |

---

## 5. Cấu trúc thư mục

```text
games/vuot-nguc-giao-thua/
├── index.html · package.json · tsconfig.json · vite.config.ts · .gitignore
├── docs/            GDD, story, art-style, ASSETS, AUDIO, TECH, BACKLOG, design/, levels/, qa/, preview/
├── public/assets/   sprites/ tiles/ ui/ vfx/ audio/      (chỉ file sinh bằng script)
├── scripts/
│   ├── check-node.cjs   chặn Node < 20 (chạy trước mọi lệnh npm)
│   ├── ssr-test.mjs     đóng gói 1 file .ts bằng vite --ssr (thư mục riêng mỗi lần chạy) rồi chạy trong Node (tham số sau tên file chuyển cho bundle)
│   ├── sim-test.mjs     (giữ cho tài liệu cũ) = ssr-test src/sim/runSimTests.ts
│   ├── test-all.mjs     bộ chạy SONG SONG: `npm test` / `npm run sim:test:long` / `npm run test:all` (§8.3)
│   ├── lan.mjs          `npm run lan`: build bản LAN + máy chủ báo hiệu + máy chủ web (§10.6)
│   ├── art/             png.mjs palette.mjs font-vn.mjs font-test.mjs generate-m1-assets.mjs …
│   └── audio/           generate-audio.mjs
├── server/signaling/
│   ├── local-ws.mjs     máy chủ báo hiệu WebSocket zero-dep (LAN / dev) — ĐANG DÙNG
│   ├── local-ws.test.mjs
│   └── cf-worker.ts     Cloudflare Worker + Durable Object — CHỈ THAM KHẢO, CHƯA DÙNG (§10.5)
└── src/
    ├── main.ts          cấu hình Phaser, phóng bội nguyên
    ├── config.ts        cờ build (§13.2)
    ├── data/            MỌI số liệu & nội dung (designer/level/writer sửa)
    ├── sim/             lõi mô phỏng thuần (không Phaser)
    │   ├── full/        tính năng riêng bản `full`: day, council, khai, informer, puzzles (§3)
    │   ├── tests/       harness.ts, replays.ts (replay vàng + expect), <việc>.test.ts (tự nạp bởi runSimTests)
    │   └── tools/       chỉ chạy trong Node: simPaths + runSimPaths (sim:paths), runSimStuck (sim:stuck), scenario (walkTo),
    │                    pathfind, travelTime, stuckDetector, cli
    ├── net/             peerSession, protocol, snapshot, prediction, validateGuestCommand, runNetTests
    ├── voice/           index (createVoiceModule), micMeter, proximity (toán), proximityVoice (WebAudio)
    ├── systems/         keyboardInput, knockKeys (phím E/A ở góc gõ, T-032), debug, storage (ô lưu), audioDirector
    ├── ui/              bitmapFont + các panel/modal
    └── scenes/          Boot, Title, Lobby, World, Ui, Ending
```

Thư mục sinh ra (đã `.gitignore`): `dist/` (build thường), `dist-lan/` (build LAN), `dist-ssr/<tên>-<pid>-<thời điểm>/` (bundle test,
mỗi lần chạy một thư mục, xóa khi xong; bị ngắt giữa chừng thì lần chạy sau dọn thư mục cũ hơn 6 giờ), `dist-ssr/.test-timings.json`
(thời gian từng phần lần trước — chỉ để xếp việc lâu chạy trước).

---

## 6. Scene

```
BootScene ──► TitleScene ──(Enter: nhân vật chính / Tiếp tục ô lưu)──► WorldScene ──launch──► UiScene (song song, lớp trên)
 nạp asset     chọn nhân vật, ô lưu, cài đặt                            tạo SimSession,          đọc session qua registry
 tạo anim                                                               vẽ thế giới              HUD 960×540
                                                                            │ kết thúc / F2 (debug)
                                                                            ▼
                                                                        EndingScene ──Enter──► TitleScene
 TitleScene ──[O] Chơi Online (qua màn đồng thuận mic)──► LobbyScene (tạo/nhập mã phòng, duyệt, Lính rơm, "Đã rời gọi ngoài")
                                                            ──Bắt đầu trận──► WorldScene (chế độ online)
```

- `WorldScene` tạo `SimSession` (chơi đơn / chủ phòng) và đặt vào `this.registry` (`REGISTRY_SESSION`, `REGISTRY_LOCAL_PLAYER`). `UiScene`, `EndingScene` chỉ đọc từ đó. Máy khách online không có `SimSession` thật — giữ `GameState` dựng từ snapshot.
- Hội ý, bàn gõ tường, đố chữ, bảng Tab, cài đặt, ô lưu: **overlay trong `UiScene`/scene hiện tại** (widget ở `src/ui/`), không phải scene riêng — tránh tạm dừng `WorldScene` (online không có tạm dừng tức thì, GDD 5.9.4).
- Bản nháp M2 "Đầy đủ" (levelId `full`) và "Ghi chú lịch sử" chỉ mở khi có cờ `VITE_ENABLE_M2=1` (hoặc `?m2=1` khi `npm run dev`) — T-017. Mặc định chỉ lát cắt `m1`.

---

## 7. Định dạng bản đồ (cho `level-designer`)

File: `src/data/levelsM1.ts` (lát cắt M1), `src/data/levelsFull.ts` (M2 nháp, đóng băng); kiểu `LevelDef` ở `src/sim/level.ts`, đăng ký trong `src/data/levels.ts`.
**Mọi tọa độ tính bằng Ô** (1 ô = 16 px), gốc (0,0) góc trên-trái của `grid`. Code tự đổi sang px.

| Trường | Kiểu | Ý nghĩa |
|---|---|---|
| `id` | string | `'m1'`, `'full'`, `'lobby'`… |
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
| `D` / `d` | Cửa gỗ mở / đóng | không / có | không / có | — / `wood` |
| `I` / `i` | Cửa sắt mở / khóa | không / có | không | — / `iron` (tính như song) |
| `V` | Ô thoáng 12 px (cả lỗ rào phía chợ ở đêm 30, D27) | có (trừ Tí đang Chui) | có | `stone` |
| `^` | Mép mái có chỗ bám (D26; chỉ bản `full`). Thuộc tính `climb: true`: **chỉ Út** qua bằng Leo (đứng sát, quay mặt vào, giữ E `CLIMB_RULES.durationMs` 1500 ms → sang ô đi được cách 2 ô theo hướng quay). Người khác và lính coi như tường. **T-047 #20** thêm vào `tiles.ts` (khung tạm, art T-054 #7); không vẽ thẳng vào `grid` — đặt qua `FULL_RESERVED_TILES.onTile` (§7.1) | có | có | `stone` |
| `_` | Rào thấp / mép mái | có | không | — |
| `Y` | Gốc cây bãi lạch (6 điểm W4; chỉ bản `full`, K4, T-033) | có | có (che cả đèn pha) | — (không tính là tường khi dò tiếng) |
| `C` | Chòi gác cổng phụ (chỗ Bảy Thận đứng đêm 30; chỉ bản `full`, T-033) | không | có (người trong chòi không nhìn ra) | — |
| `.` `,` | Sàn đá / sân đất | không | không | — |
| ` ` | Ngoài bản đồ | có | có | `stone` |

**Luật vẽ bắt buộc (GDD 5.8.4, 7.1 — B5):**
- Mọi tường ngăn giữa hai phòng dày **đúng 1 ô** trong `grid` (phần tường cao 2 ô ở góc 3/4 chỉ là hình vẽ, không phải ô đặc). Đặc biệt **góc gõ buồng nam ↔ hầm**.
- Game đếm vật cản theo **đoạn liên tiếp trên tia Bresenham** từ ô người nói → ô người nghe (`countObstaclesOnRay`): một đoạn ô `#` liền nhau = **1 bức**, dày 1 hay 3 ô như nhau; hai đoạn cách nhau ≥ 1 ô không-tường = 2 bức. Song/cửa đếm cùng cách. Ô đứng của hai bên không tính.
- Ô/cửa thay đổi lúc chơi (mở khóa, song đã dũa…) ghi vào `GameState.tileOverrides["x,y"] = 'ký tự'`, không sửa `grid`.
- **Va chạm** (T-004, xong): nhân vật và lính đi bằng `moveWithCollision` (hitbox chân `FOOT_HITBOX` 10×6 ở `data/characters.ts`, dịch X rồi Y, trượt tường); nón nhìn bị tường chặn. Lộ trình lính cắt qua tường sẽ làm lính kẹt (log `patrol_stuck`) — kiểm khi vẽ màn bằng `npm run sim:stuck` (§8.3.4); thời gian đường đêm (cận trên D5, đường A/B, lỗ rào) bằng `npm run sim:paths` (§8.3.3).

### 7.1. Dữ liệu đêm cho đường B và lỗ rào (`levelsFull.ts`, T-036b #22–#24) — định dạng code và `sim:paths` đọc

Level-designer viết; code (T-042 #7, T-043 #6, T-047 #17/#20) và `sim:paths` (e)(f) **chỉ đọc**. Không chỗ nào viết cứng tọa độ các ô này.
Đổi tên trường = báo tech-lead (công cụ `src/sim/tools/simPaths.ts` đọc đúng các tên dưới; thiếu trường thì in "chưa có dữ liệu").

| Hằng số | Trường | Ý nghĩa |
|---|---|---|
| `FULL_RESERVED_TILES[]` | `id`, `flag`, `at`, `tile`, **`onTile`**, **`when`**, `note` | `tile` = ký tự trong lưới khi cờ tắt / ngoài khung giờ; `onTile` = ký tự khi cờ bật (`null` = chỉ là điểm đánh dấu); `when`: `'always'` (từ đầu ván, mọi giai đoạn) hoặc `'night30'` (chỉ trong `enterNight30Full`). Hàm dựng ô dành sẵn của T-047 #20 đặt vào `tileOverrides` (cờ đọc qua `isFeatureEnabled(…, 'reserved_tiles')`, §13.3). Hiện: `mai_noi_1..3` (16..18,21) `'^'` always; `lo_rao_cho` (38,33) `'V'` night30 |
| `FULL_NIGHT_PATH_B` | `unlockable: TilePoint[]` | Cửa Út mở khóa được ban đêm 28–29 (D26 ý 2; hiện chỉ (9,24)) — 8000 ms |
| | `climbStandCorridor`, `climbStandRoof: TilePoint[]` | Ô đứng leo hai phía (hitbox 10×6 không chạm ô đặc, kề ô `^`) — `sim:paths` kiểm |
| | `windowRing: TilePoint[]` | Ô phía ngoài song cửa sổ buồng nam, tâm cách tâm (15,17) ≤ 3 ô — đích đo (e), đối chất có Út (T-043 #6) |
| | `bedStart?`, `roundTripBudgetMs` | Chỗ nằm của Út (mặc định `FULL_BED_SPOTS.ut_ren`); ngân sách khứ hồi đi thường (30 000) |
| | `reachableZones?: string[]` | Vùng Út tới được ban đêm 28–29 (D26 ý 2b; mặc định `buong_nu`, `hanh_lang_buong`, `mai_thap`, `san_trong`) — `sim:paths` (e) kiểm bằng loang |
| `FULL_FENCE_LANE` | `holeId` (mặc định `'lo_rao_cho'`), `zoneId` (mặc định `'ngo_cho'`) | Ô lỗ rào lấy từ dòng `FULL_RESERVED_TILES` có id này (không chép tọa độ); zone của ngõ chợ |
| | `standYard`, `standLane: TilePoint` | Ô đứng chui phía sân / phía ngõ (kề ô lỗ rào) — cửa sổ an toàn (f) đo ở `standYard` |
| | `meetAt`, `meetStand: TilePoint` | Chỗ mạ đứng; ô Tí đứng gặp mạ (≤ 24 px tới `meetAt`) |

Số liệu do T-047 thêm (công cụ dùng mặc định của spec cho tới khi có): `CLIMB_RULES = { durationMs: 1500, entryReachPx? }` ở `data/characters.ts`
(cạnh `CRAWL_RULES`); `fenceMeetHoldMs` (2000), `fenceMeetSceneMs` (6000) trong `NIGHT30_FULL` (`data/night30.ts`).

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

Bật khi `npm run dev`, hoặc bản build với `VITE_DEBUG=1`. Mọi hàm **sửa** trạng thái đi qua lệnh `debug` → nằm trong bản ghi replay. Online: chủ phòng **từ chối cứng** lệnh `debug` từ máy khách.

| Hàm | Việc |
|---|---|
| `getState()` · `hash()` · `getLogs()` · `config` | Đọc bản sao trạng thái / băm FNV / log sim / cờ build |
| `teleport(actor, tx, ty)` · `setClock(h, m)` · `jumpPhase(phaseId?)` · `set('actors.ut_ren.suspicion', 60)` | Sửa trạng thái (áp ở tick kế) |
| `input({moveX:1, run:true})` · `switchActor('ti_sao')` | Điều khiển như người chơi |
| `pause()` · `resume()` · `step(n)` | Dừng vòng lặp, chạy đúng n tick (50 ms/tick) |
| `getRecording()` · `replay(rec)` · `watch(rec)` · `newGame(seed, actor)` | Ghi/phát lại tất định (dưới) |
| `setRun(n)` · `getMetrics()` · `downloadMetrics()` | Log số đo T1–T5 (GDD 5.8.17) |

### 8.3. Test & replay tất định

- `Recording = { version, params (seed, nhân vật, người chơi, levelId), commands[] (có tick), ticks, finalHash }`.
- `replay(rec)` chạy lại **không vẽ** và trả `{ hash, matches }`. `matches: false` = sim không tất định → lỗi chặn (báo tech-lead).
- `watch(rec)` khởi động lại WorldScene và phát lại có hình (bỏ qua bàn phím).

**Bộ test (không thư viện test; mỗi bộ tự `check()` và ném lỗi khi có ca hỏng → exit ≠ 0). T-062: chạy SONG SONG.**

| Lệnh | Chạy gì | Cách chạy |
|---|---|---|
| `npm test` | **Mọi ca nhanh, song song**: sim chia phần (`legacy` = ca cũ §1–§12, `replays` = §13 mọi replay vàng, mỗi `src/sim/tests/*.test.ts` một phần `run()`), `net:test`, `ws:test`. Gom báo cáo một bảng, exit 1 nếu có phần hỏng hoặc vượt ngân sách | `scripts/test-all.mjs`: đóng gói sim + net một lần (song song) vào `dist-ssr/test-<pid>-<…>/`, rồi chạy các phần thành tiến trình `node` riêng, tối đa `min(4, số lõi − 1)` cùng lúc (`--jobs N` / `VNGT_TEST_JOBS=N`), việc lâu chạy trước |
| `npm run sim:test:long` | **Ca dài, song song**: `runLong()` của từng file test + `net:test --shard long` (T-045) + `sim:stuck --strict` mỗi seed (1, 2, 3) một tiến trình | `scripts/test-all.mjs --long` |
| `npm run test:all` | `npm test` + `sim:test:long` + `sim:paths` (kiểm bản đồ đêm, exit 1 nếu hỏng). **Chạy trước khi bàn giao việc có ca dài và ở QA tổng (T-059)** | `scripts/test-all.mjs --all` |
| `npm run sim:test` | Mọi ca nhanh của sim trong **một** tiến trình (tuần tự, để gỡ rối; không chạy `runLong`) | `scripts/ssr-test.mjs`: `vite build --ssr` → `dist-ssr/runSimTests-<pid>-<…>/` → `node` |
| `npm run net:test` · `npm run ws:test` | Riêng từng bộ: `src/net/runNetTests.ts` (snapshot, lọc bí mật, dự đoán, từ chối lệnh, rớt mạng, chuyển chủ phòng) · `server/signaling/local-ws.test.mjs` (cổng tự chọn, chạy song song an toàn) | như trên / `node` trực tiếp |
| `npm run sim:paths` | Đo đường đêm (a)–(f) theo spec M2 D5, D15, D26, D27 (§8.3.3); exit 1 nếu phép kiểm đo được hỏng | `src/sim/tools/runSimPaths.ts` |
| `npm run sim:stuck` | Chạy yên trọn ván `full` seed 1–3, đếm lần kẹt từng lính (~55 s một tiến trình; trong `sim:test:long` chia 3 tiến trình) | `src/sim/tools/runSimStuck.ts` |

Lưu ý: `vite build --ssr` **không kiểm kiểu** — `npm run build` (có `tsc`) vẫn là cổng bắt buộc. Bundle test đóng gói với đích `node20` (`ssr-test.mjs`, T-029: cho phép top-level await, vd. ca bất đồng bộ của `net:test`); bản build game vẫn đích trình duyệt. Tham số sau `--` được chuyển cho bundle:
`npm run sim:paths -- --json`. Với `npm test` / `sim:test:long` / `test:all`, tham số không phải của bộ chạy (vd. **`--t059`**: mọi ca
"CHƯA NỐI" thành hỏng, T-037/T-059) được chuyển cho **mọi** tiến trình sim: `npm test -- --t059`, `npm run test:all -- --t059`.
Tùy chọn của bộ chạy: `--jobs N`, `--verbose` (in cả đầu ra phần ĐẠT; mặc định chỉ in phần hỏng), `--keep` (giữ thư mục bundle).

**Chạy song song an toàn khi nhiều agent cùng test:** mỗi lần chạy (`test-all.mjs`, `ssr-test.mjs`) đóng gói vào thư mục riêng
`dist-ssr/<tên>-<pid>-<thời điểm>/` rồi xóa khi xong, nên hai lệnh cùng lúc không ghi đè bundle của nhau. Ngân sách đo bằng CPU (dưới)
nên máy bận không làm đỏ test.

**Ngân sách `T035-budget-60s` (spec T-035 #8, cách tính từ T-062): THỜI GIAN THỰC ƯỚC TÍNH của phần sim nhanh khi chạy 4 luồng
= max(phần lâu nhất, tổng các phần / 4) ≤ 60 s**, mỗi phần tính bằng **thời gian CPU** của chính nó (`process.cpuUsage`, `cpuTimeMs()`),
không bằng đồng hồ thật. Bắt cả hai kiểu phình: một file test quá dài (→ tách file, hoặc chuyển ca *thật sự* dài sang `runLong`) và tổng
quá lớn. `npm test` tính từ CPU từng tiến trình `--shard`; `npm run sim:test` tính từ CPU đo quanh từng phần trong một tiến trình — cùng công thức,
hằng số ở `runSimTests.ts` (`SIM_TEST_BUDGET_SEC = 60`, `SIM_TEST_BUDGET_REF_JOBS = 4`). Phần nhanh nào tốn > 25 s CPU → bộ chạy in CẢNH BÁO.
Ca dài có ngân sách riêng `T062-long-budget`: tổng CPU các phần `runLong` ≤ 300 s.

Đo 2026-12-24 (máy dev 16 lõi, 4 luồng): trước T-062 `npm test` ≈ 45–55 s thật (sim tuần tự 42–48 s); sau: **≈ 20–22 s thật**
(đóng gói ~5 s + phần lâu nhất `t020` ~15–17 s), ước tính ngân sách ≈ 17–19 s / 60 s. `sim:test:long` ≈ 43 s thật (phần lâu nhất
`long:t037` ~37 s). Không bỏ ca nào: mọi ca vẫn chạy trong `npm run test:all`.

**Ca đã chuyển (T-062):**

| Ca | Từ | Sang | Vì sao |
|---|---|---|---|
| `T038-12-day-length-idle`, `T038-9-rollcall-27-20s-else-4s`, `T038-5-night-max-60s`, `T038-5-day27-no-night`, `T038-2-no-auto-follow` (một ván chạy yên 27 → hết đêm 29, ~31 000 tick, ~11 s) | `t038.test.ts` `run()` | `t038.test.ts` `runLong()` → `sim:test:long` | ca dài thật sự |
| `T020-L5-save-load-continue-full`, `…-m1`, `T020-L5-old-save-null-normalized` (~13 s) | `runSimTests.ts` §12 | `tests/t020.test.ts` `run()` — **vẫn trong `npm test`**, chạy thành phần song song riêng | để song song, không phải ca dài |
| T-037 #5 phần chạy yên trọn ván (đã là `runLong()` của `t037.test.ts`) | `src/sim/tools/runT037Long.ts` (đã xóa) | `sim:test:long` | T-037 để chờ T-062 |
| `sim:stuck --strict` seed 1–3 (trước là công cụ chạy tay) | — | `sim:test:long` (mỗi seed một tiến trình) | thêm độ phủ |

#### 8.3.1. Ca kiểm theo việc (`src/sim/tests/`, T-035)

- Mỗi việc một file **`src/sim/tests/<mã việc>.test.ts`** (vd. `t038.test.ts`), xuất `export function run(): void` (ca nhanh) và/hoặc
  `export function runLong(): void` (ca dài, T-062), cùng (tùy chọn) `export const title = '…'`. `runSimTests.ts` tự nạp theo tên file, in
  `[t038.test.ts] … — n ca, hỏng k, x s`. Mỗi file thành **một phần chạy song song** trong `npm test`. **Không** thêm ca mới vào `runSimTests.ts`.
- `runLong()` chỉ dành cho ca **thật sự dài** (chạy yên nhiều ngày, chạy trọn ván, quét nhiều seed…); ca chậm vừa phải (vài giây) giữ trong `run()`
  — song song lo tốc độ. File nặng quá (CẢNH BÁO > 25 s CPU) thì tách thành hai file (`t0xx.test.ts`, `t0xx-b.test.ts`) thay vì bớt ca.
- Helper dùng chung ở `tests/harness.ts`: `check(name, cond, detail)`, `approx`, `step`, `sendInput`, `switchActor`, `aiOrder`, `makeFixture`,
  `assertNoOverlap`, và các lệnh `debug` (`teleport`, `teleportPx`, `setClock`, `jumpPhase`, `setPath`) **chỉ để dựng tiền điều kiện** (spec M2 §0):
  hành vi được kiểm phải xảy ra qua lệnh người chơi + bước mô phỏng.
- Mã ca: `T0xx-<tiêu chí>-<mô tả>` theo **đúng mã tiêu chí của spec**. Ca `G-M2-01…08` (`g-m2-gemini.test.ts`) là ca đơn vị Gemini gán trạng thái,
  **không phải tiêu chí M2**.
- Chạy một phần riêng (gỡ rối): `node scripts/ssr-test.mjs src/sim/runSimTests.ts --shard suite:t038.test.ts` (hoặc `legacy`, `replays`,
  `long:t038.test.ts`, `long`); `--list` in danh sách phần. Mỗi phần in dòng cuối `##SHARD {json}` (số ca, ca hỏng, CPU) cho bộ chạy.
- Phép thử khứ hồi lưu/tải 5 replay × mọi điểm lưu (T-049) → `npm run sim:roundtrip` riêng (chưa có), không nhét vào `sim:test`.

#### 8.3.2. Replay vàng có `expect` (`docs/qa/replays/*.json`, T-035)

`sim:test` phát lại **mọi** file trong thư mục, mỗi file một ca (`T035-replay-<file>`; 4 file M1 cũ giữ tên `T021-golden-<file>`). Ca hỏng khi:
1. có lệnh `debug` → báo **tên file + tick + loại** (`teleport`, `set`…). Replay vàng chỉ được chứa lệnh người chơi;
2. hash phát lại ≠ `finalHash` trong file;
3. thiếu trường `expect` (4 replay M1 cũ được miễn: điều kiện tương đương chốt ở bảng `LEGACY_M1` trong `runSimTests.ts` §13, kèm hash + số tick);
4. một điều kiện trong `expect` sai.

```json
{
  "version": 1, "params": { "seed": 7, "mainActor": "ti_sao", "levelId": "full", "mode": "solo", "earsOn": true, "players": [...] },
  "commands": [ ... ], "ticks": 41737, "finalHash": "ab12cd34",
  "note": "KT1 bằng input thật, Tí chính, seed 7",
  "expect": {
    "params": { "levelId": "full" },
    "final": {
      "endingId": "KT1",
      "flags": { "chi_diem_lo": true },
      "night30EscapedActors": { "$sameSet": ["ti_sao", "hai_lo", "thay_khai", "ut_ren"] },
      "actors.ut_ren.bag": { "$includes": ["grapple"] }
    },
    "at": [ { "tick": 9200, "match": { "day": 28, "phase": "work_morning" }, "note": "sang ngày 28" } ]
  }
}
```

Luật so (`tests/replays.ts` `matchPartial`): object = khớp **một phần** (chỉ khóa có ghi); khóa có dấu chấm (`"flags.bep_khai"`) đọc theo đường dẫn;
mảng = đủ độ dài và từng phần tử; giá trị đơn so `===`. Toán tử (object đúng 1 khóa `$…`): `$sameSet`, `$includes`, `$excludes`, `$gte`, `$lte`,
`$in` (một trong các giá trị), `$truthy` (`true`/`false` — dùng cho cờ có thể chưa tồn tại). `at[].tick` từ 1 tới `ticks`; kiểm ngay sau tick đó.
Thêm toán tử mới → báo tech-lead.

**Ghi replay vàng — 2 cách:**
- **Tay, trong trình duyệt:** `npm run dev`, chơi bằng bàn phím từ màn tiêu đề, cuối ván `copy(JSON.stringify(__VNGT_DEBUG__.getRecording()))`,
  dán vào file và **tự thêm `expect`**. Không gọi hàm sửa trạng thái nào của `__VNGT_DEBUG__` trong lúc ghi (chúng sinh lệnh `debug`).
- **Kịch bản (khuyên dùng cho T-058):** viết `docs/qa/evidence/T-0xx/make-<tên>.ts`, chạy `node scripts/ssr-test.mjs docs/qa/evidence/T-0xx/make-<tên>.ts`.
  Dùng `src/sim/tools/scenario.ts` — mọi hàm chỉ gửi lệnh bàn phím sinh ra được và **kiểm từng lệnh bằng `validateGuestCommand`** (cùng bộ kiểm máy khách online):

```ts
import { SimSession } from '../../../../src/sim/session';
import { fullParams, LOCAL_PLAYER } from '../../../../src/sim/state';
import { holdInteract, saveReplay, sendPlayerCommand, walkTo } from '../../../../src/sim/tools/scenario';

const s = new SimSession(fullParams('ti_sao', 7));
walkTo(s, 'ti_sao', { x: 45, y: 18 }, { run: true });          // chỉ lệnh di chuyển 8 hướng, không dịch chuyển
holdInteract(s, 1200);                                          // giữ E 1,2 s rồi thả
sendPlayerCommand(s, { type: 'skip_phase', playerId: LOCAL_PLAYER }); // T = Đợi; mọi lệnh khác ngoài debug đều được
saveReplay('docs/qa/replays/m2-kt1-ti.json', s, { final: { endingId: 'KT1' } }, 'KT1, Tí chính');
```

`walkTo(session, actor, tile, { run?, sneak?, arrivePx?, maxTicks?, playerId? })`: tìm đường trên lưới va chạm hiện tại (8 hướng, hitbox 10×6, nới 2 px),
lái vòng kín theo vị trí thật mỗi tick, tự lập lại đường nếu 2 s không tiến; chưa cầm nhân vật thì gửi `switch_actor`. Trả `{ ok, ticks, commands, x, y, reason? }`
— **luôn kiểm `ok`**. Không mở cửa, không Chui, không đẩy thùng (đó là thao tác: dùng `holdInteract`/`setHeld`). Lính vẫn chạy: đi ngang tầm nhìn là bị thấy như người thật.

#### 8.3.3. `npm run sim:paths` — đường đêm (spec M2 D5, D15, D26, D27; T-035 #4, #4b)

Logic ở `src/sim/tools/simPaths.ts` (thư viện, dùng chung với `docs/qa/evidence/T-033/pathcheck.ts` → cùng số), dòng lệnh ở `runSimPaths.ts`.
Bản đồ `full`:
- **(a) Cận trên D5:** 4 nhân vật × 2 đường (mái, cổng phụ), từ ô **ngoài cửa sổ buồng nam (16,17), song đã nhấc** tới lúc **lên xong thúng**;
  đồ đủ cho đường đó; cửa sắt Út mở tính như Út đứng đó mở (+8 s). Yêu cầu **mọi giá trị ≤ 60 s** (T-036b #1). Có danh sách thao tác đã cộng.
- **(b) Đường A khứ hồi** của Tí (D15), trạng thái đêm 28 (lịch ô 21:00): chỗ nằm → nhặt 2 vật trạm xá (thử cả hai thứ tự) → về. ≤ `FULL_NIGHT_PATH_A.roundTripBudgetMs` (38 s).
- **(c) Út tới ngoài cửa sổ** ở đêm 30 (tham khảo): qua sân + chỗ tụt (19,20), và qua mép mái `^` (bắt buộc có một lần Leo).
- **(d) Kiểm hở** (ai tới bãi lạch mà không qua dây móc / cổng phụ → `HỞ BẢN ĐỒ`), **Mốc** (giờ sớm nhất từ đầu đêm 30 tới cửa sổ, sân, thang, điểm móc,
  sân sau, cổng phụ, bãi lạch, thúng), **Báo động** (từ 5 chỗ thường đứng tới lúc lên thúng).
- **(e) Đường B khứ hồi** của Út (D26), đêm 28, **đi thường** 64 px/s: chỗ nằm → mở khóa (9,24) 8 s → hành lang → Leo `^` → `windowRing` → Leo về → chỗ nằm.
  In khứ hồi, một chiều, "thời gian ở cửa sổ còn lại" = khung **45 s** (GDD v2.2, D26-b: hết lần rọi buồng nữ thứ nhất, giây 11 → **bắt đầu** lần thứ hai,
  giây 56; tính từ `NIGHT_PHASE_RULES.nightLampSweep`) − khứ hồi, và đường qua sân để tham khảo. Yêu cầu khứ hồi ≤ `FULL_NIGHT_PATH_B.roundTripBudgetMs` (30 s);
  ô đứng leo đứng được và kề `^`; **vùng đêm của Út** (D26 ý 2b): loang từ chỗ nằm trên lưới đêm 28 (lịch ô 21:00, gồm hai cửa gỗ (40,18), (40,28) đóng),
  cửa `unlockable` coi như mở, `^` qua bằng Leo → chỉ được chạm `reachableZones` (buồng nữ, hành lang buồng, mái thấp, sân trong) và ô cửa giữa chúng.
- **(f) Đường vòng lỗ rào** của Tí (D27), đêm 30, tốc D5: (20,20) → chui lỗ rào → `meetStand` + giữ E `fenceMeetHoldMs` (2 s) + cảnh gặp mạ → chui về →
  cửa xưởng (40,18), trừ đường thẳng. Cảnh tính **từ chữ** (GDD v2.1 §6.3): khung `FENCE_HOLE_STORY.scene` (storyFull.ts), mỗi khung
  `max(fenceMeetFrameMinMs 1500, số ký tự × fenceMeetMsPerChar 60)`; đo với **bản 4 khung dài nhất ở nhịp tự sang** (hiện "letterSelfWritten" 9,9 s);
  in thêm bản 3 khung ngắn nhất và bấm E qua nhanh nhất (`fenceMeetAdvanceMinMs` 800 × số khung). Số ở `NIGHT30_FULL` (`data/night30.ts`).
  Yêu cầu: chênh **25–40 s**, chui đúng lỗ rào 2 lần; **Tí đi mái kèm đường vòng** từ ngoài cửa sổ tới lúc lên thúng (người khác đã móc dây) ≤ 100 s;
  **cửa sổ an toàn** ở `standYard` ≥ 8 s (chạy engine thật, không lệnh: lính đi `R_dem30_k1_san`, Cảnh giác 0, ngoài 48 px liên tục dài nhất trong một vòng);
  ô đứng chui cách mọi gác đứng đêm 30 > 2 ô; **ngõ cụt** (tràn lưới từ ngõ, không qua lỗ rào, không chạm zone nào khác ngoài `ngo_cho`, không tới ô đứng phía sân).
- (e), (f) đọc dữ liệu §7.1; thiếu thì in **"chưa có dữ liệu"** (không làm hỏng, trừ `--strict`). Ô dành sẵn chưa được code đặt (T-047 #20) thì công cụ tự đặt theo
  `onTile`/`when` và in "Ghi chú" (kể cả khi cờ đang tắt — số đo giả định cờ bật).

Bản đồ `m1`: từ vị trí đầu đêm tới ngoài cửa sổ buồng nam.

Mô hình: đường ngắn nhất 8 hướng trên lưới 2 px (hitbox 10×6, đúng phép va chạm của engine); tốc nhanh nhất hợp lệ = giữ Chạy theo **đúng luật thể lực engine
theo tick** (`tools/travelTime.ts`; ca `T035-4` kiểm khớp engine); thao tác lấy từ `data/night30.ts`, `data/items.ts`, `data/characters.ts`; Chui 1000 ms (Tí),
Leo 1500 ms (Út, `CLIMB_RULES`), cửa sắt Út mở 8000 ms; cửa đã mở trong một kế hoạch nhiều chặng không tính lại. Không tính dũa, không tính lính (trừ cửa sổ an toàn).
Mốc đêm 30 (cửa sổ, cửa buồng nữ, cửa và chân thang, điểm móc, chỗ đáp, cổng phụ, ô Út không mở khóa được) **đọc từ `FULL_NIGHT30`** (`levelsFull.ts`); interactable cùng tên lệch dữ liệu → `CẢNH BÁO`. Chỉ hai bán kính tương tác (28 px, cổng phụ 32 px) còn là hằng số của code `night30Full.ts`.
**Thoát mã 1** khi một phép kiểm đo được hỏng (bảng "Tổng kết full"). Tùy chọn: `--map full|m1`, `--json` (bằng chứng QA), `--strict` (thêm: hỏng cả khi còn
"chưa có dữ liệu" hoặc `CẢNH BÁO` — cổng của T-036b). Ca `T035-4b-*` (`t035.test.ts`) chạy (e), (f) trên dữ liệu giả, kèm đối chứng âm (ngõ thông ra phòng thăm).
`sim:paths` nằm trong `npm run test:all`.

#### 8.3.4. `npm run sim:stuck` — lính kẹt

Chạy yên (không lệnh) trọn ván `full` 27 Tết → hết đêm 30 với seed 1, 2, 3; in bảng mỗi lính: `tuan` (log `patrol_stuck` — lộ trình cắt tường/thùng),
`dixem` (Đi xem kẹt 1 s rồi bỏ), `quave` (quay về kẹt 1 s, bỏ điểm vết), kèm lúc kẹt đầu tiên (ngày, giai đoạn, giờ, tick). Ca `T035-5` là đối chứng âm
(bộ đếm phải bắt được cả 3 loại). Tùy chọn: `--seeds 1,2,3,4`, `--actor ut_ren`, `--json`, `--strict` (thoát mã 1 nếu có lần kẹt hoặc ván không chạy hết — T-036 #9).
`npm run sim:test:long` / `test:all` chạy `--strict` mỗi seed một tiến trình (2026-12-24: 0 lần kẹt, ~20 s mỗi seed).

---

## 9. Giọng: một cờ build chọn bậc (GDD 5.8.12)

`VITE_VOICE_TIER = A | B | C` (mặc định **B**) đọc ở `src/config.ts` → `createVoiceModule(tier)` (`src/voice/index.ts`). Phần còn lại của game chỉ thấy `VoiceModule.currentLevel()`; sim chỉ nhận số 0–3 qua lệnh `voice_level`.

| Bậc | Mô-đun | Trạng thái |
|---|---|---|
| C | `NoVoice` — không mở mic, lính không nghe giọng; nói chuyện qua Discord/Zalo | có |
| B | `MicMeter` (`voice/micMeter.ts`): `getUserMedia({echoCancellation:true, noiseSuppression:true, autoGainControl:false, channelCount:1})` → `AnalyserNode` RMS → dBFS → hiệu chỉnh 3 bước (F/W/N) → VAD → bậc 0–3. Giọng thật vẫn qua Discord/Zalo | có (T-010); chưa thử mic phần cứng thật |
| A | `MicMeter` + `ProximityVoice` (`voice/proximityVoice.ts`, toán ở `voice/proximity.ts`): âm thanh thật đi WebRTC; mỗi người nói từ xa `MediaStreamSource → BiquadFilter(lowpass) → Gain → StereoPanner → Compressor/trần −3 dBFS`; suy hao theo khoảng cách + `countObstaclesOnRay` + `VOICE_PARAMS`; khóa mic khi Hầm/cảnh riêng Hai Lò/Nghỉ; nút tắt tiếng đồng đội | có (T-011); `npm run lan` mặc định build bậc A |

Tham số giọng: `src/data/voice.ts`. **Tầm nghe** của lính chỉ ở bảng `EARS` trong `src/data/enemies.ts`. "Tai lính" Bật/Tắt là tùy chọn của **chủ phòng ở phòng chờ** (khách gửi `set_ears_on` bị từ chối — T-018).

**Đường đi của tín hiệu giọng (thực tế code 2026-12-08):**
- Khách → chủ phòng: **1 byte** bậc 0–3 trên kênh `rel` (`encodeVoiceLevelByte`, 5 Hz + khi đổi). Chủ phòng không nhận được gì từ khách quá 400 ms → ép bậc 0 (`VOICE_WATCHDOG_MS`).
- Chủ phòng → khách: **1 byte** trần an toàn (`encodeSafeCeilingByte`) cho vòng đèn dầu.
- Âm thanh thật (chỉ bậc A), **T-029: lưới đầy đủ** (`net/audioMesh.ts`): **mỗi cặp người chơi một `RTCPeerConnection` riêng chỉ có audio**
  (khách ↔ khách và khách ↔ chủ phòng như nhau), nối thẳng P2P (DTLS-SRTP). Kết nối dữ liệu (§10.2) **không** mang âm thanh. Phòng 4 người: mỗi máy 3 kết nối âm thanh
  (+ 1 kết nối dữ liệu ở khách / 3 ở chủ phòng); Opus DTX 32 kbps mono → ≈ 3 × 32 kbps lên mỗi máy khi nói.
  - Báo hiệu qua máy chủ sẵn có: tin `signal` với `payload.channel = 'audio'` (vắng/`'data'` = kết nối dữ liệu). Máy chủ chuyển nguyên, **không nhận âm thanh**
    (kiểm: `docs/qa/evidence/T-029/mesh-e2e-result.json` — mọi tin lên máy chủ là JSON, lớn nhất ≈ 1,8 KB).
  - Thành viên theo máy chủ báo hiệu: `joined` → nối tới mọi người đang ở phòng; `peer_joined` → mọi máy nối tới người mới, **vào lại = đóng kết nối cũ, tạo mới**;
    `peer_disconnected` / rời phòng → đóng (mất báo hiệu thì không ICE restart được); `host_migrated` → chỉ đồng bộ thành viên, **không** đụng kết nối đang chạy
    (lưới không phụ thuộc vai, đổi chủ phòng không đứt tiếng).
  - Perfect negotiation như kết nối dữ liệu (polite = `playerId` nhỏ hơn). Chưa ai mở mic thì chưa thương lượng; mic mở sau đồng thuận → `addTrack` → thương lượng lại;
    đổi luồng mic → `replaceTrack`. Người chưa mở mic vẫn nghe được người khác.
  - **Một track mic dùng cho mọi cặp**: `ProximityVoice` khóa mic (phím M, Hầm, cảnh riêng Hai Lò, Nghỉ) bằng `track.enabled = false` → im với mọi người cùng lúc.
    "Tắt tiếng đồng đội" là `setPeerLocalMute` phía người nghe, theo `peerId`, không phụ thuộc đường truyền.
  - Xử lý theo người nói (khoảng cách, tường, lowpass, pan, nén, trần −3 dBFS) **không đổi**: `PeerSession` bắn `onRemoteAudioStream({ peerId, stream })` →
    `ProximityVoice.attachRemoteStream`; thông số tính từ `GameState` của máy đó (khách: dựng từ snapshot) → máy khách A tính giọng khách B giống hệt chủ phòng tính
    (ca `T029-guest-to-guest-per-speaker-params`). `onRemoteAudioStreamEnded({ peerId })` (mới) báo luồng dừng; `WorldScene` hiện gỡ luồng theo
    `onPeerPresence('disconnected')` của kết nối dữ liệu — khi kết nối dữ liệu hồi lại, `PeerSession` bắn lại `onRemoteAudioStream` cùng luồng để scene gắn lại.
    Đề xuất cho gameplay-programmer: chuyển việc gỡ luồng sang `onRemoteAudioStreamEnded`.
  - Kiểm: `net:test` 13 ca `T029-*` (`src/net/audioMeshTests.ts`, mạng/báo hiệu giả: 3 và 4 người mọi cặp, người vào sau, mic sau đồng thuận, rời phòng, mất mạng + vào lại,
    đổi chủ phòng, một track mic, chỉ SDP/ICE qua máy chủ); kiểm thật 3 tab Chromium headless + mic giả + máy chủ báo hiệu thật:
    `node docs/qa/evidence/T-029/mesh-e2e.mjs` (10 bước, kết quả `mesh-e2e-result.json`).
  - **Còn cần máy thật:** mic phần cứng, tai nghe, vọng tiếng (echo cancellation giữa 3–4 người), NAT/Wi-Fi thật giữa nhiều máy, TURN (§10.5, chưa có),
    tải CPU/băng thông trên máy yếu và điện thoại, nghe thử tường/khoảng cách bằng tai khi 3–4 người nói cùng lúc.

**Log chủ phòng T1–T5** (GDD 5.8.17): `sim/metrics.ts`. `SimSession` ghi `voice_level_sample` mỗi 200 ms, cộng các sự kiện lính/giọng. Log nằm ngoài `GameState`, không gửi mạng, không vào bản lưu. ⚠ Chưa giới hạn kích thước (nợ kỹ thuật).

### 9.1. Riêng tư — cam kết & điều code đảm bảo

Lời cam kết hiện cho người chơi (nguyên văn, `PRIVACY_CONSENT_VERBATIM` ở `src/data/settings.ts`, GDD 5.8.15):
> Không ghi âm, không lưu, không gửi giọng tới máy chủ nào; không nhận dạng tiếng nói. Luật chỉ dùng một con số 0–3 tính trên máy bạn. Giọng đi P2P qua WebRTC, mã hóa DTLS-SRTP; TURN chỉ chuyển gói đã mã hóa. P2P lộ IP công cộng giữa bạn cùng phòng; có tùy chọn "chỉ qua máy chuyển tiếp". Mic chỉ mở trong phòng, biểu tượng mic luôn hiện. Pháp lý NĐ 13/2023/NĐ-CP & Luật Bảo vệ dữ liệu cá nhân: cần kiểm chứng; hỏi chuyên gia trước khi bán.

| Cam kết | Điều kiện trong code (reviewer/QA kiểm bằng grep) |
|---|---|
| Không ghi âm/không tải lên | Không có `MediaRecorder`, `fetch`, `XMLHttpRequest`, `sendBeacon` trong `src/` (grep sạch 2026-12-08). Máy chủ báo hiệu chỉ chuyển SDP/ICE, không nhận audio |
| Chỉ một con số rời máy | Bậc B/C: chỉ byte 0–3. Bậc A: audio đi P2P (DTLS-SRTP), không qua máy chủ báo hiệu |
| Mic chỉ mở sau đồng thuận | `getUserMedia` duy nhất ở `voice/index.ts`; mọi nút mở mic phải kiểm `settings.micConsentAccepted` (lỗi nút Mic HUD bỏ qua đồng thuận: **T-019**) |
| Hiệu chỉnh mic ở lại máy | `localStorage` `vngt.micCalib`, `vngt_voice_calib_v1` — không gửi mạng |
| "Chỉ qua máy chuyển tiếp" | Cài đặt `forceTurnRelay` hoặc URL `?relay=1` → `iceTransportPolicy:'relay'`. ⚠ Chưa có TURN thật (§10.5): bật tùy chọn này lúc này = **không kết nối được** |
| Giới hạn đã biết | Bậc mic do máy khách tự khai → người chơi sửa code có thể luôn gửi 0 (chấp nhận: chơi với bạn bè). P2P lộ IP LAN/công cộng cho người cùng phòng |

---

## 10. Mạng (`src/net/`) & báo hiệu (`server/signaling/`)

### 10.1. Topology & vai

- **Dữ liệu game: hình sao qua chủ phòng.** Chủ phòng chạy `SimSession` thật (20 Hz) như chơi đơn, với nhiều `PlayerSlot`. Khách không mô phỏng luật — chỉ dự đoán di chuyển của chính mình.
- **Âm thanh: lưới đầy đủ giữa mọi cặp** (T-029, `net/audioMesh.ts`, §9), kết nối riêng chỉ có audio, không qua chủ phòng, không phụ thuộc vai.
- **Một lớp duy nhất** `PeerSession` (`net/peerSession.ts`, ~1 800 dòng — kế hoạch tách: báo hiệu / vai chủ / vai khách / tạm nghỉ & chuyển chủ) gồm: client WebSocket báo hiệu, *perfect negotiation* (bên polite = `playerId` nhỏ hơn theo thứ tự từ điển), hai DataChannel, vòng chủ phòng, vòng khách, tạm nghỉ, chuyển chủ phòng, đo NAT.
- `playerId` = UUID lưu ở `localStorage['vngt.playerId']` (vào lại phòng giữ nguyên nhân vật).

| File | Việc |
|---|---|
| `net/protocol.ts` | `NET_CONFIG` (mọi hằng số mạng), kiểu gói WS (`WsClientToServer`/`WsServerToClient`) và `rel` (`RelGuestToHost`/`RelHostToGuest`), mã hóa 1 byte bậc mic/trần an toàn, mã phòng |
| `net/snapshot.ts` | `buildPublicSnapshot(state, người nhận)` — **lọc bí mật theo người nhận**; `buildPrivatePlayerInfo`; codec JSON ↔ nhị phân `DataView` viết tay; `applySnapshotToLocalState` |
| `net/chunking.ts` | Chia gói `rel` > 16 384 B thành mảnh và ghép lại theo kết nối (`ChunkReassembler`, T-028, §10.2) |
| `net/prediction.ts` | `ClientPredictor` (dự đoán bằng chính `moveWithCollision`, reconcile giữ/làm mượt/nhảy), `EntityInterpolator` (đồng đội & lính trễ 100 ms) |
| `net/validateGuestCommand.ts` | Kiểm duyệt lệnh khách trên chủ phòng + giới hạn tốc độ (T-018, §10.3a) |
| `net/peerSession.ts` | Như trên |
| `net/audioMesh.ts` (T-029) | Lưới âm thanh: một `RTCPeerConnection` chỉ audio cho mỗi cặp; perfect negotiation; vào sau / vào lại / rời / đổi chủ phòng (§9) |
| `net/audioMeshTests.ts` (T-029) | Ca `T029-*` của `net:test` (mạng và báo hiệu giả); `runNetTests.ts` nạp bằng một dòng |
| `net/runNetTests.ts` | `npm run net:test` |

### 10.2. Kênh DataChannel (mỗi cặp khách ↔ chủ phòng, `negotiated: true`; kết nối này không mang âm thanh — T-029)

| Kênh | Cấu hình | Nội dung |
|---|---|---|
| `state` (id 0) | `ordered:false, maxRetransmits:0` | Snapshot công khai **15 Hz** (`STATE_HZ`); JSON, > 1 KB (`BINARY_THRESHOLD_BYTES`) thì nhị phân. Đo 2026-12-08: JSON 10,4 KB / nhị phân 4,4 KB ≈ 66 KB/s/khách |
| `rel` (id 1) | tin cậy, có thứ tự | Khách→chủ: `cmd`, `ready`, `lobby_left_external_call`, `pause_action`, `ping_rtt`, byte bậc mic. Chủ→khách: `lobby_state`, `start_match`, `private_info` (**chỉ tới đúng người**, GDD 5.9.2), `stage_save`, `pause_state`, `ready_state`, `ending_truth`, `cmd_rejected`, `pong_rtt`, byte trần an toàn |

Hằng số chính (`NET_CONFIG`): nội suy 100 ms; reconcile giữ ≤ 2 px, làm mượt ≤ 16 px trong 100 ms, lớn hơn thì nhảy; lệnh input trễ > 250 ms bỏ phần di chuyển; rớt mạng > 10 s → AI cầm nhân vật; chủ phòng mất → chờ 60 s rồi mở "Làm chủ phòng"; Esc xin tạm nghỉ 2 s, tiếp tục đếm 3 s.

**Chia mảnh gói `rel` (T-028, `net/chunking.ts`):** gói `rel` > 16 384 byte UTF-8 (`MAX_DC_BYTES`, vd. `stage_save` ~18 KB) được chia thành các mảnh ≤ 16 371 B (đầu mảnh ≤ 19 B) và ghép lại theo từng kết nối bằng `ChunkReassembler`. Giới hạn `NET_CONFIG.CHUNK_*`: tối đa 64 mảnh/gói, 256K ký tự chủ→khách, 32K ký tự khách→chủ, ≤ 4 gói đang ghép dở, hết hạn 15 s; mảnh sai định dạng bị từ chối, không ném lỗi.

### 10.3. Bí mật & snapshot

Snapshot công khai **không** chứa: kẻ chỉ điểm (`chiDiemId`), thẻ bí mật, lựa chọn/cảnh riêng Hai Lò, túi đồ người khác… Thông tin riêng đi `private_info` tới đúng chủ sở hữu; `ending_truth` chỉ gửi khi hết ván. `net:test` có ca kiểm cách ly bí mật.

### 10.3a. Kiểm duyệt lệnh khách (T-018, xong — `net:test` 186/186)

Đường đi: DataChannel `rel` → `handleValidatedGuestCommand` (`peerSession.ts`) → thùng token → `validateGuestCommand(raw, { peerId, state })` → `session.receive(command)`.

| Lớp | Luật |
|---|---|
| Khung | Phải là object; `playerId` = đúng người gửi (`spoofed_player`); người gửi có ô trong ván (`no_slot`); `seq` số nguyên tăng dần (`seq ≤ lastSeq` → `stale`, bỏ im lặng); `tick` số nguyên trong `[0, tick hiện tại + GUEST_CMD_MAX_TICK_LEAD]` (100 tick = 5 s) |
| Chỉ chủ phòng | `debug`, `set_ears_on` → `host_only` |
| Từng loại lệnh | Kiểm **đủ mọi loại** trong union `Command` (thiếu nhánh = `unknown_kind`): kiểu + miền từng trường (hướng di chuyển, bậc mic 0–3, chỉ số ≤ `GUEST_CMD_MAX_INDEX`, gõ tường ≤ `GUEST_CMD_MAX_KNOCK_MS`, từ ≤ `GUEST_CMD_MAX_WORD_LEN`, ping trong bản đồ ± `GUEST_CMD_PING_MARGIN_PX`…) |
| Quyền theo nhân vật | Lệnh/lựa chọn thuộc nhân vật cụ thể (vd. `confront_choice` của Hai Lò) chỉ người cầm đúng nhân vật đó (`not_your_actor`) |
| Tốc độ | Thùng token mỗi khách: `GUEST_CMD_RATE_PER_SEC = 90`/s, chứa tối đa `GUEST_CMD_RATE_BURST = 120` |

- **Từ chối, không kẹp:** lệnh sai bị bỏ nguyên vẹn (không sửa giá trị rồi nhận). Lệnh hợp lệ được **dựng lại** chỉ với các trường đã biết → bản ghi replay luôn sạch.
- Hàm thuần, **không bao giờ ném lỗi** với bất kỳ đầu vào nào.
- Bị từ chối (trừ `stale`): chủ phòng gửi `cmd_rejected { seq, reason }` cho khách + log/`onSecurityReject`, đều qua `RejectLogLimiter` (giới hạn tần suất mỗi khách) để khách độc không làm ngập log.
- Không kiểm điều kiện cốt truyện (đúng giờ, đứng gần…) — sim tự bỏ lệnh vô hiệu như chơi đơn.
- Hằng số nằm ở `NET_CONFIG.GUEST_CMD_*` (`net/protocol.ts`).

### 10.4. `stage_save` — QUYẾT ĐỊNH TẠM (Producer, 2026-12-08)

- Đầu mỗi giai đoạn, chủ phòng `cloneState()` toàn bộ `GameState` và gửi `stage_save` **tới mọi khách** (`captureAndBroadcastStageSave`); khách vào lại cũng nhận bản mới nhất. Mục đích: bất kỳ ai cũng có thể "Làm chủ phòng" khi chủ phòng mất (nạp bản này, giữ nguyên mã phòng).
- **Hệ quả:** mọi khách đều giữ **đủ bí mật** trong bộ nhớ trình duyệt (ai mở DevTools sẽ thấy kẻ chỉ điểm, lựa chọn riêng Hai Lò…) → lọc snapshot ở §10.3 bị vô hiệu với người cố tình xem.
- **Producer chấp nhận tạm thời** cho buổi thử LAN giữa bạn bè (T-012). **Bắt buộc che trước khi phát hành online công khai — T-027**: mỗi máy chỉ nhận phần của mình; bản đủ chỉ ở ứng viên chủ phòng hoặc mã hóa.

### 10.5. Máy chủ báo hiệu

| File | Trạng thái | Ghi chú |
|---|---|---|
| `server/signaling/local-ws.mjs` | **Đang dùng** cho dev và thử LAN | WebSocket RFC 6455 tự viết trên `node:http` (~560 dòng, không thư viện). Cổng `PORT` (mặc định 8787), nghe `HOST` (mặc định `0.0.0.0` khi chạy trực tiếp). Mã phòng 5 ký tự từ `ABCDEFGHJKLMNPQRSTUVWXYZ23456789`; chủ phòng duyệt người vào; chuyển tiếp `signal` (SDP/ICE); vào lại theo `playerId`; phòng hết hạn 6 giờ; nhập sai mã ≤ 10 lần/phút/IP. Gửi kèm STUN Google (`stun.l.google.com:19302`), **không có TURN** |
| `server/signaling/cf-worker.ts` | **Chỉ tham khảo — KHÔNG dùng, KHÔNG triển khai** | Chưa từng chạy; giao thức **không khớp** client (Worker đòi `?room=`/`?action=create`, client gửi `create_room` vào URL trần); `create_room` ghi đè được phòng đang có; cấp TURN cho bất kỳ ai. Sửa hoặc xóa ở **T-026** khi có tài khoản Cloudflare + `wrangler` |

**Giới hạn an ninh đã biết của `local-ws.mjs`** (đủ cho LAN bạn bè, **không** đủ cho Internet — T-025): danh tính = `playerId` công khai (thành viên trong phòng mạo danh được nhau), `host_migrate` không kiểm người gửi, tin `X-Forwarded-For`, không giới hạn bộ nhớ mảnh frame, server tự đóng thì không phát `peer_disconnected`. **Không mở cổng 8787 ra Internet.**

**Client chọn máy chủ báo hiệu** (`LobbyScene.resolveSignalingUrl`): `?ws=<url>` trên thanh địa chỉ → `VITE_SIGNALING_URL` lúc build → mặc định `ws://127.0.0.1:8787`. (`?ws=` sẽ bị giới hạn ở chế độ debug — kiểm toán §4.5; `npm run lan` dùng `VITE_SIGNALING_URL` nên không bị ảnh hưởng.)

### 10.6. Thử LAN (T-012) — từng bước cho chủ dự án trên Windows

Mục tiêu: 2 máy cùng mạng nhà/văn phòng chơi online với nhau qua `local-ws.mjs`, **chưa qua Cloudflare/TURN** (ghi rõ "chưa qua TURN" trong báo cáo T-012).

**A. Chuẩn bị (một lần)**
1. **Máy chủ phòng** (máy có mã nguồn): mở *Command Prompt* hoặc *PowerShell*, gõ `node -v`. Phải ra `v20.x`. Nếu ra `v14…`: mở cửa sổ **Run as administrator**, gõ `nvm use 20.19.4`, rồi mở cửa sổ mới và kiểm lại.
2. Vào thư mục game và cài thư viện (chỉ lần đầu):
   ```
   cd D:\Code\pixel-art\games\vuot-nguc-giao-thua
   npm install
   ```
3. **Mạng:** cả hai máy nối cùng một router (cùng Wi-Fi hoặc dây). **Không** dùng Wi-Fi "Khách/Guest" (thường cấm các máy nói chuyện với nhau). Trên máy chủ phòng đặt mạng là *Riêng tư*: Settings → Network & Internet → (Wi-Fi hoặc Ethernet) → bấm tên mạng → *Network profile* = **Private**.
4. **Máy bạn (máy khách) — cho phép mic trên địa chỉ LAN.** Trình duyệt chỉ cho mở mic trên `https` hoặc `localhost`; trang LAN là `http://192.168…` nên phải bật cờ một lần:
   - Chrome: gõ vào thanh địa chỉ `chrome://flags/#unsafely-treat-insecure-origin-as-secure` (Edge: `edge://flags/#unsafely-treat-insecure-origin-as-secure`).
   - Ô chữ: điền đúng địa chỉ mà bước 6 in ra, ví dụ `http://192.168.1.10:4173` (không có dấu `/` cuối).
   - Chọn **Enabled** → bấm **Relaunch**.
   - Chỉ cần làm lại nếu IP máy chủ phòng đổi. Máy chủ phòng không cần bước này (dùng `localhost`).
5. **Tai nghe:** buổi thử giọng (V1–V10) cần mỗi người **ngồi phòng khác nhau và đeo tai nghe** — ngồi chung phòng sẽ nghe nhau bằng tai thật và bị vọng tiếng.

**B. Mỗi buổi thử**

6. Trên máy chủ phòng:
   ```
   cd D:\Code\pixel-art\games\vuot-nguc-giao-thua
   npm run lan
   ```
   Đợi ~30 giây (kiểm kiểu + build) đến khi hiện khung **"THỬ LAN ĐANG CHẠY"** với 2 địa chỉ. **Giữ cửa sổ này mở** suốt buổi.
   - Lần đầu Windows hiện "Windows Defender Firewall has blocked some features of Node.js": tích **Private networks** → **Allow access**. (Lỡ bấm Cancel: Control Panel → Windows Defender Firewall → *Allow an app or feature…* → *Change settings* → tích cột *Private* cho **Node.js JavaScript Runtime**.)
   - Báo `tsc báo lỗi` = code đang có lỗi, chưa thử được → báo Producer.
7. Máy chủ phòng mở Chrome/Edge: **`http://localhost:4173/`**.
8. Máy bạn mở Chrome/Edge: **`http://<IP>:4173/`** (đúng dòng "MÁY BẠN" trong khung, ví dụ `http://192.168.1.10:4173/`).
9. Trong game:
   1. Cả hai: màn tiêu đề → **Chơi Online [O]** → đọc và đồng ý màn quyền riêng tư.
   2. Máy chủ phòng: **Tạo phòng mới** → màn hình hiện **mã 5 ký tự** → đọc cho bạn.
   3. Máy bạn: gõ mã vào ô nhập mã → **Vào bằng mã**.
   4. Máy chủ phòng: **Nhận người xin vào**.
   5. Cả hai: **Bật Mic thử** → trình duyệt hỏi quyền mic → **Allow**. Đi WASD lại gần Lính rơm, giữ H xem vòng nghe 3 ô, nói thử xem đèn dầu đổi mức.
   6. Cả hai: tắt Discord/Zalo, bấm **Đã rời gọi ngoài**.
   7. Máy chủ phòng: chọn **Tai lính** Bật/Tắt theo kịch bản A/B → **Bắt đầu trận M1b**.
10. Hết buổi: chọn cửa sổ lệnh, bấm **Ctrl+C**. Buổi sau nếu **không đổi code và IP không đổi**: `npm run lan -- --no-build` (khởi động trong vài giây).

**Sự cố thường gặp**

| Hiện tượng | Xử lý |
|---|---|
| Máy bạn không mở được trang `http://<IP>:4173` | Kiểm tường lửa (bước 6), mạng Private (bước 3), không dùng Wi-Fi Khách. Máy chủ phòng có nhiều card mạng (VirtualBox, VMware, WSL…) → khung in thêm các IP khác: tắt cửa sổ, chạy `npm run lan -- --ip <IP khác>` (nhớ đổi lại cờ ở bước 4) |
| Vào được trang nhưng "Vào bằng mã" không phản hồi | Cổng 8787 bị chặn (cùng cách xử lý tường lửa). Thử trên máy chủ phòng: mở tab thứ hai `http://localhost:4173/` và vào bằng mã — nếu được thì lỗi nằm ở mạng/tường lửa |
| Đã vào phòng nhưng kẹt "đang kết nối", không thấy nhau | WebRTC không nối được: cả hai bấm **Bật Mic thử** và cho phép mic **trước** (Chrome mới để lộ IP LAN thật cho WebRTC), rồi tạo phòng lại. Không bật "chỉ qua máy chuyển tiếp"/`?relay=1` (chưa có TURN) |
| Máy bạn không có nút mic / báo lỗi mic | Chưa bật cờ bước 4, hoặc điền sai địa chỉ (phải đúng `http://IP:4173`, đúng cổng) |
| `Không mở được cổng 8787/4173` | Một cửa sổ `npm run lan` khác đang chạy → tắt nó |
| Cửa sổ lệnh báo cần Node 20 | Làm lại bước 1 |

Chỉ cần máy chủ báo hiệu (khi dev bằng `npm run dev` trên một máy, hai tab): `npm run lan:signal`.
Thử bậc giọng khác: `npm run lan -- --tier B`. Đợt 1 của T-012 (chơi đơn, nhiều người mới) không cần LAN; nếu muốn người thử chơi đơn trên máy khác thì dùng cùng địa chỉ `http://<IP>:4173/`.

---

## 11. Lưu game (`src/systems/storage.ts`)

Mọi thứ ở `localStorage` của trình duyệt (mỗi trình duyệt/máy riêng; xóa dữ liệu duyệt web = mất bản lưu).

| Khóa | Nội dung |
|---|---|
| `vngt.save.1` · `.2` · `.3` | `SaveSlotRecord` (dưới) |
| `vngt.activeSlot` | Ô đang dùng (1–3) |
| `vngt.profile` | `NotebookMetaData` v1: kết thúc đã mở, đố đã giải, từ gõ đã học, manh mối — dùng chung mọi ô |
| `vngt.settings` | `SettingsData` (`src/data/settings.ts`, `SETTINGS_VERSION = 1`): âm lượng, PTT, phím, `forceTurnRelay`, `micConsentAccepted` |
| `vngt.micCalib`, `vngt_voice_calib_v1`, `vngt_ears_on_v1` | Hiệu chỉnh mic, tùy chọn giọng, Tai lính |
| `vngt.playerId` | UUID người chơi online |

```ts
SaveSlotRecord = {
  schemaVersion: number,            // = SCHEMA_VERSION lúc lưu (hiện 9)
  slot: 1 | 2 | 3,
  summary: { day, clockText, phaseLabel, mainActor, mode: 'solo'|'online', canhGiac, savedAtIso,
             hasNight30Checkpoint?, finished? },   // hiện ở màn chọn ô, không cần parse payload
  payload: GameState,               // điểm lưu đầu giai đoạn hiện tại
  night30Checkpoint?: GameState,    // điểm thử lại đầu Đêm 30
}
```

- **Khi nào lưu:** đầu mỗi giai đoạn (`WorldScene` → `writeSaveSlot`), khi vào Đêm 30 (thêm `night30Checkpoint`), khi kết thúc ván; người chơi có thể chép/xóa ô ở modal ô lưu. Không lưu giữa giai đoạn (đúng GDD: điểm lưu giai đoạn).
- **Đọc:** `inspectSaveSlot` → `empty` / `ok` / `incompatible` (khác `SCHEMA_VERSION` → báo "bản lưu cũ", **không** nạp bừa, không tự chuyển đổi) / `corrupted`.
- **Đầy bộ nhớ:** thử lại với `logs` cắt còn 20 dòng; vẫn lỗi → báo "Bộ nhớ trình duyệt đầy". Một ô ~20–60 KB, xa dưới giới hạn ~5 MB.
- **Bí mật:** bản lưu chứa bí mật của mọi người (thẻ bí mật, lựa chọn riêng, kẻ chỉ điểm) — chấp nhận (GDD 5.9.2, 10). Online: xem `stage_save` §10.4.
- Đổi cấu trúc `GameState` = tăng `SCHEMA_VERSION` → mọi bản lưu cũ thành `incompatible`. Muốn giữ bản lưu cũ thì phải viết hàm chuyển đổi (chưa có; hỏi tech-lead).

---

## 12. Cách thêm nội dung

**Kẻ địch mới**
1. `src/sim/types.ts`: thêm id vào `EnemyId` (tech-lead/gameplay).
2. `src/data/enemies.ts`: thêm chỉ số (tốc độ, nón nhìn) + hồ sơ tai trong `EARS` — designer.
3. `src/data/levels*.ts`: thêm `enemySpawns` + `patrolRoutes` — level-designer.
4. Sprite `spr-<id>` (pixel-artist) + dòng load ở `BootScene`; hành vi đặc biệt → nhánh trong `sim/stealth.ts`/`vision.ts` (gameplay).
5. Nếu lính có trường trạng thái mới cần hiện ở máy khách: thêm vào `PublicEnemyState` + build/write/read/apply trong `net/snapshot.ts` (5 chỗ — chạy `npm run net:test`).

**Đồ vật / công thức mới**
1. `ItemId` trong `types.ts`; `ITEMS[id]` (cấm, nặng, tên) và `RECIPES` trong `src/data/items.ts`.
2. Icon `item-<id>`; điểm lấy đồ = `interactables` trong bản đồ.

**Giai đoạn / lịch:** `src/data/schedule.ts` (`DAY_SCHEDULE`, `secPerHour`, `durationRealSec`). Thêm `PhaseId` mới ở `types.ts`.

**Còn nợ:** xem BACKLOG mục "Nợ kỹ thuật" và `studio/reviews/code-audit-2026-12-08.md` (số liệu/lời thoại viết cứng trong `sim/full/*.ts` — trước là `m2Features.ts` —, `interact.ts`, HUD; bảng dữ liệu chết; file quá lớn). Mốc tọa độ đêm 30 đã có ở `FULL_NIGHT30` (T-036b); `sim:paths` đọc từ đó. Code `night30Full.ts` chuyển sang đọc dữ liệu là việc của T-047.

---

## 13. Lệnh & cờ

### 13.1. Lệnh (chạy trong `games/vuot-nguc-giao-thua/`, **Node ≥ 20**)

| Lệnh | Việc |
|---|---|
| `npm install` | Cài phaser, vite, typescript |
| `npm run dev` | Dev server http://localhost:5174 (móc debug bật; chỉ máy này) |
| `npm run build` | Kiểm Node → `tsc` (kiểm kiểu) → `vite build` → `dist/`. **Cổng bắt buộc** trước khi bàn giao |
| `npm run preview` | Xem bản build `dist/` |
| `npm test` | Mọi ca nhanh **song song** (sim chia phần + net + ws), một bảng tổng, exit 1 nếu có phần hỏng / vượt ngân sách (§8.3). `-- --t059`, `--jobs N`, `--verbose` |
| `npm run sim:test:long` | Ca dài song song: `runLong()` + `sim:stuck --strict` seed 1–3 (§8.3) |
| `npm run test:all` | `npm test` + `sim:test:long` + `sim:paths` — chạy trước khi bàn giao việc có ca dài, và ở QA tổng |
| `npm run sim:test` · `net:test` · `ws:test` | Từng bộ test, một tiến trình (§8.3); `npm run sim:test -- --t059`: mọi ca "CHƯA NỐI" thành hỏng |
| `npm run sim:paths` | Đường đêm (a)–(f): cận trên D5, đường A, Út tới cửa sổ, kiểm hở + mốc + báo động, đường B, lỗ rào; bản đồ `full` và `m1` (§8.3.3). `-- --map full\|m1`, `--json`, `--strict` |
| `npm run sim:stuck` | Chạy yên ván `full` seed 1–3, đếm lính kẹt (§8.3.4). `-- --seeds 1,2,3`, `--actor`, `--json`, `--strict` |
| `node scripts/ssr-test.mjs <file.ts> [tham số]` | Đóng gói + chạy một file `.ts` bất kỳ trong Node (kịch bản sinh replay vàng của QA, script kiểm của level-designer) |
| `npm run lan` | Build bản LAN (`dist-lan/`, bậc A, báo hiệu `ws://<IP>:8787`) + máy chủ báo hiệu + máy chủ web cổng 4173 (§10.6). Tùy chọn `-- --ip X`, `--tier A/B/C`, `--no-build`, `--port`, `--ws-port` |
| `npm run lan:signal` | Chỉ chạy máy chủ báo hiệu `local-ws.mjs` (cổng 8787, mọi card mạng) |
| `npm run preflight` | Chỉ kiểm phiên bản Node |
| `npm run assets` · `npm run audio` | Sinh phông + sprite/tile · sinh WAV |

### 13.2. Cờ build & tham số URL

Cờ build đặt trong `.env.local` (đã `.gitignore`) hoặc biến môi trường khi build. Lưu ý: trên Windows `cmd`, cú pháp `VITE_X=1 npm run build` **không chạy** — dùng `.env.local`, hoặc Git Bash.

| Cờ / tham số | Giá trị | Tác dụng |
|---|---|---|
| `VITE_VOICE_TIER` | `A` \| `B` (mặc định) \| `C` | Bậc giọng (§9) |
| `VITE_DEBUG` | `1` | Bật `window.__VNGT_DEBUG__` ở bản build (dev luôn bật) |
| `VITE_ENABLE_M2` | `1` | Mở bản nháp M2 "Đầy đủ" + "Ghi chú lịch sử" (T-017; mặc định tắt) |
| `VITE_SIGNALING_URL` | `ws://…` | Máy chủ báo hiệu mặc định (`npm run lan` tự đặt). Chưa khai trong `vite-env.d.ts` (nợ nhỏ) |
| URL `?m2=1` | — | Như `VITE_ENABLE_M2`, **chỉ** khi `npm run dev` |
| URL `?ws=<url>` | — | Ghi đè máy chủ báo hiệu (sẽ chỉ còn ở chế độ debug) |
| URL `?relay=1` | — | Ép WebRTC qua TURN (`iceTransportPolicy:'relay'`). Chưa có TURN → không kết nối được |

Mọi thay đổi code phải qua `npm run build` (và nên `npm test`) trước khi bàn giao.

### 13.3. Cờ tính năng trong ván (T-037: `enableNightPathB`, `enableMarketFenceHole`)

- Mặc định ở `FEATURE_FLAGS` (`src/data/schedule.ts`, cả hai `true` — quyết định chủ dự án 2026-12-24); đây là **công tắc khẩn**, không phải tùy chọn người chơi.
- **Chỉ đọc qua** `isFeatureEnabled(state, cờ, '<móc>')` (`src/sim/featureFlags.ts`), với mã móc **viết nguyên chữ** trong code tại đúng nhánh rẽ
  (kể cả khi cờ đang bật). Các móc: `reserved_tiles` (dựng ô dành sẵn §7.1, T-047 #17/#20), `night_unlock` (mở khóa buồng nữ đêm 28–29, T-042 #7),
  `confront_close` (giờ đóng nút đối chất ngày 29, T-043 #6), `story_line` (dòng chữ chỉ có khi cờ bật, T-056 #8). **Cấm** đọc `FEATURE_FLAGS` trực tiếp
  trong `src/sim/`, `src/ui/`, `src/scenes/` (ngoại lệ: `featureFlags.ts`; công cụ `sim:paths` đo như cờ bật và ghi chú khi cờ tắt).
- **Ghi đè theo ván:** `NewGameParams.featureFlags` (đi theo `params` của bản ghi replay, nên replay tất định). Lúc tạo ván chép vào
  `state.featureFlagOverrides`; **không dùng thì trường này vắng mặt trong state** → hash của mọi replay cũ không đổi.
- `npm run sim:test -- --t059` (hoặc `npm test -- --t059`, `npm run test:all -- --t059`; bộ chạy chuyển cờ cho mọi tiến trình sim): mọi ca "CHƯA NỐI"
  (hiện: các móc chưa được đọc ở ca `t037.test.ts`; ca mới có "CHƯA NỐI" đọc `hasFlag('--t059')` từ `tools/cli.ts`) thành **hỏng** — dùng ở QA tổng T-059. Không có cờ thì chỉ in.
