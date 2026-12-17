/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Dirección de la app de tutores. Sin esto se usa la de producción en Railway. */
  readonly VITE_URL_APP?: string;
  /** Dirección del panel. Si está definida, el pie muestra un acceso discreto para el equipo. */
  readonly VITE_URL_PANEL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
