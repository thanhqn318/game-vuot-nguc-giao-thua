/**
 * T-019: luật thuần (không phụ thuộc Phaser/trình duyệt) cho luồng bật mic — để `sim:test` kiểm được.
 */

/** Lời nhắc bật mic chỉ hiện khi chơi đơn, bậc có đo mic, chưa từng đồng ý và chưa chọn Không mic. */
export function shouldShowSoloMicPrompt(o: {
  online: boolean;
  metersMic: boolean;
  consentAccepted: boolean;
  noMicMode: boolean;
}): boolean {
  return !o.online && o.metersMic && !o.consentAccepted && !o.noMicMode;
}

/** Đổi lỗi getUserMedia thành câu tiếng Việt dễ hiểu (L7). */
export function describeMicError(err: unknown): string {
  const name = err && typeof err === 'object' && 'name' in err ? String((err as { name: unknown }).name) : '';
  switch (name) {
    case 'NotAllowedError':
    case 'SecurityError':
    case 'PermissionDeniedError':
      return 'trình duyệt/hệ thống đã từ chối quyền micro.';
    case 'NotFoundError':
    case 'DevicesNotFoundError':
    case 'OverconstrainedError':
      return 'không tìm thấy micro trên máy.';
    case 'NotReadableError':
    case 'TrackStartError':
    case 'AbortError':
      return 'micro đang bị ứng dụng khác dùng.';
    case 'NotSupportedError':
    case 'TypeError':
      return 'trình duyệt này không hỗ trợ micro (thử Chrome/Edge/Safari bản mới, trang https).';
    default:
      // T-030 G3: lỗi lạ không hiện nguyên văn tiếng Anh cho người chơi; giữ lỗi gốc ở console để gỡ lỗi.
      if (typeof console !== 'undefined') console.warn('[mic] lỗi getUserMedia không xác định:', err);
      return 'trình duyệt không mở được micro (lỗi không rõ).';
  }
}
