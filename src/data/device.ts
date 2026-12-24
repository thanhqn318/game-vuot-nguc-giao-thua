/**
 * T-037 #3 (spec M2 D28) — Điện thoại không vào phòng online ở v1. Nhận diện "thiết bị chỉ cảm ứng" bằng hai truy vấn media
 * (`systems/deviceCaps.ts`): con trỏ chính thô **và** không có con trỏ mịn nào (chuột, bút cảm ứng, touchpad).
 * Laptop màn cảm ứng có touchpad/chuột → `any-pointer: fine` đúng → KHÔNG bị chặn.
 */
export const DEVICE_MEDIA_QUERIES = {
  primaryCoarse: '(pointer: coarse)',
  anyFine: '(any-pointer: fine)',
} as const;

export const DEVICE_TEXT = {
  /** Câu khi thiết bị chỉ cảm ứng bấm "Tạo phòng mới" / "Vào bằng mã" (D28, chữ khóa ở spec). */
  touchOnlyOnlineBlocked: 'Bản điện thoại hiện chỉ chơi đơn.',
} as const;
