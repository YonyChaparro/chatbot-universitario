/**
 * Utilidad compartida de renderizado de campos ausentes (Tarea 2.8).
 *
 * design.md, Data Models: "cuando un campo esperado no está presente en la
 * respuesta, el frontend lo representa explícitamente como 'No disponible'
 * en la UI en lugar de omitirlo silenciosamente o inferir un valor"
 * (Requirement 9.2, 9.3, 13.2, 13.3, 14.2, 14.4, 14.5).
 *
 * Esta función NUNCA infiere ni completa un valor ausente: solo distingue
 * entre "el valor está presente" (se retorna tal cual, sin alterarlo) y
 * "el valor está ausente" (se retorna el texto fijo "No disponible").
 */

export const TEXTO_CAMPO_NO_DISPONIBLE = 'No disponible';

/**
 * Retorna la representación textual de `valor` para mostrar en la UI:
 * - Si `valor` es `undefined`, `null`, o una cadena vacía/solo espacios en
 *   blanco, retorna "No disponible" (sin inferir ni completar el dato).
 * - Si `valor` es un arreglo vacío, también se considera ausente y retorna
 *   "No disponible" (una lista sin elementos no es un dato presente que
 *   deba mostrarse como "[]").
 * - En cualquier otro caso, retorna `valor` convertido a texto exactamente
 *   como llegó, sin alterarlo.
 */
export function formatearCampoOpcional(
  valor: string | number | boolean | readonly string[] | null | undefined,
): string {
  if (valor === undefined || valor === null) {
    return TEXTO_CAMPO_NO_DISPONIBLE;
  }

  if (typeof valor === 'string' && valor.trim().length === 0) {
    return TEXTO_CAMPO_NO_DISPONIBLE;
  }

  if (Array.isArray(valor)) {
    return valor.length === 0 ? TEXTO_CAMPO_NO_DISPONIBLE : valor.join(', ');
  }

  return String(valor);
}
