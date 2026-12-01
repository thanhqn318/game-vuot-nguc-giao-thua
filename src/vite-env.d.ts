/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_VOICE_TIER?: string;
  readonly VITE_DEBUG?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
