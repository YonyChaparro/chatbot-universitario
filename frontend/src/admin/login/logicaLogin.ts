/**
 * Lógica pura del LoginForm (Tarea 6.6, 6.7).
 *
 * design.md, "LoginForm": mensaje de error GENÉRICO único, que nunca
 * distingue "usuario inválido" de "clave inválida" (Requirement 6.3, 6.4).
 *
 * NOTA de interpretación (Tarea 6.7, Property 7): `ClienteAdministrativo.
 * iniciarSesion` es un mock configurable genérico (no valida usuario/clave
 * reales todavía; ese contrato está pendiente de confirmación — Supuesto
 * #1 de requirements.md). Por lo tanto, esta property NO se prueba contra
 * una validación real de usuario/clave (que no existe en el cliente), sino
 * sobre la LÓGICA del LoginForm: dado cualquier resultado simulado de
 * éxito/fallo de `ClienteAdministrativo.iniciarSesion` (éxito, error de
 * red, timeout, error de código de backend, no autorizado), el LoginForm
 * SIEMPRE traduce cualquier fallo al mismo mensaje genérico único,
 * reutilizando `clasificarError` (que ya garantiza mensajes curados,
 * Requirement 5.2) — nunca inventa una distinción de campo adicional. El
 * día que el contrato real confirme la validación de usuario/clave en el
 * backend, esta capa seguirá siendo correcta sin cambios, porque no
 * depende de esa validación.
 */

import { clasificarError } from '../../shared/clasificadorErrores';
import type { ResultadoAdministrativo } from '../../shared/clienteAdministrativo';
import type { SesionAdministrativa } from '../../shared/models';

/**
 * Mensaje de error único mostrado ante CUALQUIER fallo de login
 * (Requirement 6.3, 6.4): no varía según la categoría de error subyacente,
 * para no filtrar información sobre cuál campo (usuario o clave) causó el
 * fallo.
 */
export const MENSAJE_ERROR_LOGIN_GENERICO =
  'Usuario o clave incorrectos. Verifica tus credenciales e inténtalo de nuevo.';

export type ResultadoLogicaLogin =
  | { exito: true; sesion: SesionAdministrativa }
  | { exito: false; mensaje: string };

/**
 * Traduce el `ResultadoAdministrativo<SesionAdministrativa>` de
 * `ClienteAdministrativo.iniciarSesion` al resultado que consume la capa
 * DOM del LoginForm. Reutiliza `clasificarError` únicamente para mantener
 * la clasificación curada centralizada (Requirement 5.2), pero SIEMPRE
 * sobrescribe el mensaje final con `MENSAJE_ERROR_LOGIN_GENERICO`: ningún
 * modo de fallo (red, timeout, código de backend, no autorizado) debe
 * producir un mensaje distinto entre sí a nivel de UI de login (Property 7).
 */
export function interpretarResultadoLogin(
  resultado: ResultadoAdministrativo<SesionAdministrativa>,
): ResultadoLogicaLogin {
  if (resultado.ok) {
    return { exito: true, sesion: resultado.datos };
  }
  // Se invoca clasificarError por consistencia con el resto del proyecto
  // (garantiza que nunca se propague un detalle técnico crudo), pero el
  // mensaje final expuesto al usuario es siempre el mismo, sin importar
  // la categoría de error clasificada.
  void clasificarError(resultado.error);
  return { exito: false, mensaje: MENSAJE_ERROR_LOGIN_GENERICO };
}
