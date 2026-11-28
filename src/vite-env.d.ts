/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Origin of the game server when the pages are hosted elsewhere (see .env.production). */
  readonly VITE_GAME_SERVER?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
