/**
 * Funciones puras de guardia de sesión (Tareas 6.2, 6.4).
 *
 * design.md, "Guardas de ruta": `esSesionValida` y
 * `puedeAccederARutaProtegida` son funciones puras, sin dependencia del
 * store de sesión (`sesionStore.ts`) ni del DOM, para poder testearse
 * limpiamente con fast-check (Property 1, Property 8), siguiendo el mismo
 * patrón de "capa pura + capa delgada DOM" usado por
 * `maquinaEstadosChat.ts` en la Sección 4.
 */

import type { SesionAdministrativa } from '../../shared/models';

/**
 * esSesionValida (Tarea 6.2, Requirement 7.2, Property 8):
 * `instanteActual < sesion.expiraEn`. Una sesión `null` siempre es
 * inválida.
 */
export function esSesionValida(
  sesion: SesionAdministrativa | null,
  instanteActual: number,
): boolean {
  if (sesion === null) {
    return false;
  }
  return instanteActual < sesion.expiraEn;
}

/**
 * puedeAccederARutaProtegida (Tarea 6.4, Requirement 1.3, 1.5, 6.1, 11.1;
 * Property 1): guardia reutilizada de forma idéntica para cada ruta
 * protegida (`/admin`, `/admin/api-keys`, `/admin/pinecone`,
 * `/admin/sync-state`) y para cada acción sensible dentro de ellas (por
 * ejemplo, revelar una API_Key_Gemini). Es equivalente a `esSesionValida`
 * con el manejo explícito de `sesion === null` ya incluido en esa función.
 */
export function puedeAccederARutaProtegida(
  sesion: SesionAdministrativa | null,
  instanteActual: number,
): boolean {
  return esSesionValida(sesion, instanteActual);
}
