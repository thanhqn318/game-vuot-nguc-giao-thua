const store = new Map<string, string>();
(globalThis as any).localStorage = { get length() { return store.size; }, clear() { store.clear(); }, key(i: number) { return [...store.keys()][i] ?? null; }, getItem(k: string) { return store.has(k) ? store.get(k)! : null; }, removeItem(k: string) { store.delete(k); }, setItem(k: string, v: string) { store.set(k, v); } };
import { SimSession } from 'D:/Code/pixel-art/games/vuot-nguc-giao-thua/src/sim/session';
import { LOCAL_PLAYER, fullParams, stateHash, SCHEMA_VERSION } from 'D:/Code/pixel-art/games/vuot-nguc-giao-thua/src/sim/state';
import { writeSaveSlot, inspectSaveSlot, getMostRecentValidSlot } from 'D:/Code/pixel-art/games/vuot-nguc-giao-thua/src/systems/storage';
const a = new SimSession(fullParams('hai_lo', 555));
const inp = (s: SimSession, i: any) => s.enqueue({ type: 'input', playerId: LOCAL_PLAYER, input: { moveX: 0, moveY: 0, sneak: false, run: false, interact: false, ...i } });
for (let i = 0; i < 3300; i++) { if (i % 50 === 0) inp(a, { moveX: (i / 50) % 3 - 1, moveY: ((i / 50) >> 1) % 3 - 1 }); a.stepOnce(); }
const phase = a.state.phase;
const w = writeSaveSlot(1, a.state);
const ins = inspectSaveSlot(1);
const sizeKB = (store.get('vngt.save.1')?.length ?? 0) / 1024;
const b = new SimSession(fullParams('hai_lo', 555), (ins as any).record.payload);
const h0a = stateHash(a.state), h0b = stateHash(b.state);
for (let i = 0; i < 4000; i++) { a.stepOnce(); b.stepOnce(); }
const latest = getMostRecentValidSlot();
console.log(JSON.stringify({ SCHEMA_VERSION, phase, wOk: w.ok, status: ins.status, sizeKB: sizeKB.toFixed(1), h0Equal: h0a === h0b, afterEqual: stateHash(a.state) === stateHash(b.state), phaseAfter: [a.state.phase, b.state.phase], latestSlot: latest?.slot, keys: [...store.keys()] }));
