// QA T-038 — thăm dò: người chơi thật (chỉ phím) ở lúc 18:30, AI Chờ ngoài buồng, huýt sáo ban đêm.
import { SimSession } from '../../../../src/sim/session';
import { fullParams, LOCAL_PLAYER } from '../../../../src/sim/state';
import { findZoneAtPx, getLevel, tileCharAt, tileCenterPx } from '../../../../src/sim/level';
import { ActorId, GameState } from '../../../../src/sim/types';
import { walkTo, sendPlayerCommand, setHeld } from '../../../../src/sim/tools/scenario';
import { jumpPhase, setClock, setPath, step, teleport } from '../../../../src/sim/tests/harness';

const P = LOCAL_PLAYER;
const IDS: ActorId[] = ['ti_sao', 'hai_lo', 'thay_khai', 'ut_ren'];
const zone = (s: SimSession, id: ActorId) => findZoneAtPx(getLevel('full'), s.state.actors[id].x, s.state.actors[id].y)?.id ?? '-';
const clock = (m: number) => `${Math.floor(m / 60)}:${String(Math.floor(m % 60)).padStart(2, '0')}`;
const line = (s: SimSession) => `ngày ${s.state.day} ${clock(s.state.clockMinutes)} ${s.state.phase} | ` + IDS.map((i) => `${i}@${zone(s, i)}(${s.state.actors[i].aiMode}${s.state.players[P].actorId === i ? '*' : ''},ng=${Math.round(s.state.actors[i].suspicion)}${s.state.actors[i].inCellar ? ',HẦM' : ''})`).join(' ') + ` cg=${s.state.canhGiac}`;
const T = (s: SimSession) => { sendPlayerCommand(s, { type: 'skip_phase', playerId: P }); step(s, 1); };
const drain = (s: SimSession) => { let n = 0; while ((s.state.h1State.active || s.state.h3State.active || s.state.haiLoPrivate.modalOpen || s.state.h5State.active) && n++ < 4000) s.stepOnce(); };

console.log('=== A. Chỉ bấm T từ đầu ván tới hoạt cảnh ngày 30 (Tí), không dịch chuyển, không debug ===');
{
  const s = new SimSession(fullParams('ti_sao', 2026));
  step(s, 5);
  console.log(line(s));
  let last = '';
  for (let i = 0; i < 80 && s.state.phase !== 'day30_montage' && s.state.phase !== 'night30'; i++) {
    drain(s);
    const before = s.state.clockMinutes + s.state.day * 1440;
    T(s);
    const l = line(s);
    if (s.state.clockMinutes + s.state.day * 1440 === before) { step(s, 20); }
    if (l !== last) console.log(l);
    last = l;
  }
  console.log(s.state.logs.filter((l) => ['rollcall', 'lamp', 'wait', 'cellar', 'forbidden', 'alert'].includes(l.tag)).slice(-40).map((l) => `   [${l.clockText}] ${l.tag}: ${l.message}`).join('\n'));
}

console.log('\n=== B. Người chơi (Tí) ở sân lúc tắm giặt ngày 27; 18:30 cửa buồng khóa: có đi bộ vào buồng được không? ===');
for (const day of [27, 28, 29]) {
  const s = new SimSession(fullParams('ti_sao', 31));
  setPath(s, 'day', day); setPath(s, 'h3State.triggered', true); setPath(s, 'haiLoPrivate.triggered', true);
  setClock(s, 17, 30); step(s, 2);
  teleport(s, 'ti_sao', 29, 16); step(s, 1);
  console.log(`ngày ${day} trước: ${line(s)} cửa(9,21)=${tileCharAt(getLevel('full'), s.state, 9, 21)}`);
  T(s); step(s, 2);
  const door = tileCharAt(getLevel('full'), s.state, 9, 21);
  const r = walkTo(s, 'ti_sao', { x: 10, y: 17 }, { maxTicks: 1500 });
  console.log(`   18:30: cửa=${door} đi về giường: ok=${r.ok} lý do=${r.reason ?? ''} vùng=${zone(s, 'ti_sao')} ng=${s.state.actors.ti_sao.suspicion.toFixed(1)}`);
  while (s.state.phase === 'evening') s.stepOnce();
  console.log(`   hết tối: ${line(s)}`);
  if (s.state.phase === 'night') { while (s.state.phase === 'night') s.stepOnce(); console.log(`   hết đêm: ${line(s)}`); }
}

console.log('\n=== C. Người chơi tự về buồng TRƯỚC 18:30 (đi bộ trong giờ tắm giặt) ===');
{
  const s = new SimSession(fullParams('ti_sao', 32));
  setPath(s, 'day', 28); setPath(s, 'h3State.triggered', true); setPath(s, 'haiLoPrivate.triggered', true);
  setClock(s, 17, 30); step(s, 2);
  teleport(s, 'ti_sao', 29, 16); step(s, 1);
  const t0 = s.state.phaseElapsedMs;
  const r = walkTo(s, 'ti_sao', { x: 10, y: 17 }, { maxTicks: 1500 });
  console.log(`đi: ok=${r.ok} ${r.reason ?? ''} mất ${(r.ticks * 50) / 1000}s (đồng hồ ${clock(s.state.clockMinutes)}), ng=${s.state.actors.ti_sao.suspicion.toFixed(1)} vùng=${zone(s, 'ti_sao')} từ ${t0}`);
}

console.log('\n=== D. Đổi nhân vật ban ngày: người vừa rời (Chờ) có được đưa về buồng 18:30 không ===');
{
  const s = new SimSession(fullParams('ti_sao', 33));
  setPath(s, 'day', 28); setPath(s, 'h3State.triggered', true); setPath(s, 'haiLoPrivate.triggered', true);
  setClock(s, 17, 35); step(s, 2);
  teleport(s, 'ti_sao', 29, 16); step(s, 1);
  sendPlayerCommand(s, { type: 'switch_actor', playerId: P, actorId: 'hai_lo' }); step(s, 2);
  console.log(line(s));
  T(s); step(s, 5); console.log(line(s));
  while (s.state.phase === 'evening') s.stepOnce(); console.log(line(s));
  while (s.state.phase === 'night') s.stepOnce(); console.log(line(s));
  console.log(s.state.logs.filter((l) => ['rollcall', 'lamp', 'cellar', 'forbidden', 'alert'].includes(l.tag)).map((l) => `   [${l.clockText}] ${l.tag}: ${l.message}`).join('\n'));
}

console.log('\n=== E. Huýt sáo: tầm 6 ô, giờ ngủ ×1,5 = 9 ô. Lính sân cách 7,5 ô ===');
{
  const probe = (phase: 'work' | 'night', dist: number) => {
    const s = new SimSession(fullParams('ti_sao', 34));
    setPath(s, 'day', 28); setPath(s, 'h3State.triggered', true); setPath(s, 'haiLoPrivate.triggered', true);
    if (phase === 'night') jumpPhase(s, 'night'); else setClock(s, 7, 0);
    step(s, 1);
    setPath(s, 'enemies', s.state.enemies.filter((e) => e.uid === 'g_k1_san'));
    teleport(s, 'ti_sao', 24, 17); step(s, 1);
    const p = tileCenterPx({ x: 24, y: 17 });
    setPath(s, 'enemies.0.x', p.x + dist * 16); setPath(s, 'enemies.0.y', p.y);
    setPath(s, 'enemies.0.angleDeg', 0); setPath(s, 'enemies.0.savedAngleDeg', 0); setPath(s, 'enemies.0.patrolId', 'NONE'); setPath(s, 'enemies.0.alertState', 'idle');
    step(s, 1);
    sendPlayerCommand(s, { type: 'skill', playerId: P }); step(s, 1);
    return s.state.enemies[0].alertState;
  };
  for (const d of [5.5, 7.5, 8.9]) console.log(`cách ${d} ô: ngày=${probe('work', d)} đêm 28=${probe('night', d)}`);
}
void setHeld; void (0 as unknown as GameState);
