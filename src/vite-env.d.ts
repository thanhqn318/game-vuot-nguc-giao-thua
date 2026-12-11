/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_VOICE_TIER?: string;
  readonly VITE_DEBUG?: string;
  readonly VITE_ENABLE_M2?: string;
  /** URL máy chủ báo hiệu WebSocket (vd. `ws://192.168.1.10:8787`), đặt bởi `npm run lan` — TECH.md §10.5. */
  readonly VITE_SIGNALING_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
