/// <reference types="vite/client" />

import type { VaultApi } from '../main/preload'

declare global {
  interface Window {
    vault: VaultApi
  }
}

export {}