/**
 * Modelo puro de rutas de la App Administrativa (Tarea 6.4).
 *
 * Elección de mecanismo de ruteo: se usa `window.location.hash` (ver
 * `router.ts`) en lugar de `window.location.pathname`, porque el
 * `Frontend_Estatico` se despliega como un conjunto de archivos estáticos
 * sin servidor propio (Requirement 17, sin backend propio): un hosting
 * estático típico no reescribe rutas como `/admin/api-keys` hacia
 * `admin/index.html` sin configuración adicional del servidor, mientras
 * que el fragmento (`#/api-keys`) siempre se resuelve del lado del
 * cliente contra el mismo archivo `admin/index.html`, funcionando igual
 * para navegación interna y para carga directa de la URL (Requirement 1.3,
 * 1.5) sin depender de reglas de reescritura del hosting.
 *
 * Este módulo solo modela el mapeo puro cadena-de-hash <-> ruta lógica y
 * cuáles rutas son protegidas; no toca `window` ni el DOM.
 */

/** Rutas lógicas de la App Administrativa (ver design.md, "Enrutamiento"). */
export type RutaAdmin = 'login' | 'dashboard' | 'api-keys' | 'pinecone' | 'sync-state';

/** Fragmento de hash correspondiente a cada ruta lógica. */
const HASH_POR_RUTA: Readonly<Record<RutaAdmin, string>> = Object.freeze({
  login: '#/login',
  dashboard: '#/',
  'api-keys': '#/api-keys',
  pinecone: '#/pinecone',
  'sync-state': '#/sync-state',
});

/** Ruta protegida por defecto cuando el hash no coincide con ninguna conocida. */
const RUTA_POR_DEFECTO: RutaAdmin = 'dashboard';

/**
 * Interpreta el `hash` actual de la ubicación del navegador (por ejemplo
 * `"#/api-keys"`) como una `RutaAdmin`. Cualquier valor no reconocido
 * (incluida la cadena vacía) se interpreta como la ruta protegida por
 * defecto (`dashboard`, equivalente a `/admin`), nunca como una excepción.
 */
export function parsearRuta(hash: string): RutaAdmin {
  const normalizado = hash === '' ? '#/' : hash;
  for (const [ruta, valor] of Object.entries(HASH_POR_RUTA) as [RutaAdmin, string][]) {
    if (valor === normalizado) {
      return ruta;
    }
  }
  return RUTA_POR_DEFECTO;
}

/** Fragmento de hash a asignar para navegar a `ruta`. */
export function construirHash(ruta: RutaAdmin): string {
  return HASH_POR_RUTA[ruta];
}

/**
 * Toda ruta bajo `/admin/*` distinta de `/admin/login` se considera
 * protegida (Requirement 1.3, 1.5, design.md "Enrutamiento").
 */
export function esRutaProtegida(ruta: RutaAdmin): boolean {
  return ruta !== 'login';
}

/** Las cuatro rutas protegidas, en el orden descrito en design.md. */
export const RUTAS_PROTEGIDAS: readonly RutaAdmin[] = Object.freeze([
  'dashboard',
  'api-keys',
  'pinecone',
  'sync-state',
]);
