import { DEVICE_MEDIA_QUERIES } from '../data/device';

/**
 * T-037 #3 (spec M2 D28) — Nhận diện thiết bị chỉ cảm ứng để chặn phòng online. KHÔNG phụ thuộc cờ tính năng nào.
 *
 * Hàm thuần (ca `t037.test.ts` kiểm 3 trường hợp):
 * - điện thoại / máy tính bảng: `pointer: coarse` đúng, `any-pointer: fine` sai → chặn;
 * - laptop màn cảm ứng: `pointer: coarse` có thể đúng nhưng còn touchpad/chuột (`any-pointer: fine` đúng) → không chặn;
 * - máy không cảm ứng: `pointer: coarse` sai → không chặn.
 */
export function isTouchOnlyDevice(primaryCoarse: boolean, anyFine: boolean): boolean {
  return primaryCoarse && !anyFine;
}

/** Đọc hai truy vấn media của trình duyệt. Không có `matchMedia` (Node, trình duyệt rất cũ) → coi như máy có chuột. */
export function readPointerCaps(): { primaryCoarse: boolean; anyFine: boolean } {
  const mm = typeof window !== 'undefined' && typeof window.matchMedia === 'function' ? window.matchMedia.bind(window) : null;
  if (!mm) return { primaryCoarse: false, anyFine: true };
  return {
    primaryCoarse: mm(DEVICE_MEDIA_QUERIES.primaryCoarse).matches,
    anyFine: mm(DEVICE_MEDIA_QUERIES.anyFine).matches,
  };
}

/** Thiết bị đang chạy có phải loại chỉ cảm ứng (bị chặn online, D28) không. */
export function detectTouchOnlyDevice(): boolean {
  const caps = readPointerCaps();
  return isTouchOnlyDevice(caps.primaryCoarse, caps.anyFine);
}
