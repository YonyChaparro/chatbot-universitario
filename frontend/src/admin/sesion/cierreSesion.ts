/**
 * Unificación pura de las tres causas de cierre de sesión (Tarea 6.8).
 *
 * design.md, "Manejo de estado de sesión en memoria": expiración por
 * temporizador, cierre manual y cierre por respuesta de no autorizado
 * (401) se unifican en una única operación síncrona de limpieza
 * (Requirement 7.3, 7.4, 7.6, 7.7, 7.8; Property 9).
 *
 * Este módulo es intencionalmente independiente del DOM y del store real
 * de sesión (`sesionStore.ts`): recibe la función de limpieza (`limpiar`)
 * como parámetro, para poder testear la lógica de unificación con
 * fast-check sin depender de un store con estado global mutable
 * compartido entre pruebas.
 */

/** Las tres causas posibles de finalización de una Sesion_Administrativa. */
export type CausaCierreSesion = 'expiracion' | 'manual' | 'no-autorizado';

/**
 * Mensaje mostrado en la pantalla de login tras el cierre de sesión
 * (Requirement 7.8): distingue el cierre manual ("Sesión cerrada") de la
 * expiración/no autorizado ("Tu sesión se cerró automáticamente...").
 */
export function mensajeCierreSesion(causa: CausaCierreSesion): string {
  if (causa === 'manual') {
    return 'Sesión cerrada.';
  }
  return 'Tu sesión se cerró automáticamente. Inicia sesión nuevamente para continuar.';
}

/**
 * Resultado puro de unificar una causa de cierre de sesión: qué limpieza
 * debe ejecutarse (delegada a `limpiar`, típicamente `limpiarSesion` de
 * `sesionStore.ts`) y qué mensaje debe mostrarse en el login resultante.
 */
export interface ResultadoCierreSesion {
  causa: CausaCierreSesion;
  mensaje: string;
}

/**
 * Ejecuta la limpieza síncrona (`limpiar`) y calcula el mensaje asociado a
 * `causa`, sin importar cuál de las tres causas la originó (Property 9:
 * terminación de sesión es total e irreversible sin nuevo login, sin
 * importar la causa).
 */
export function cerrarSesionUnificado(
  causa: CausaCierreSesion,
  limpiar: () => void,
): ResultadoCierreSesion {
  limpiar();
  return { causa, mensaje: mensajeCierreSesion(causa) };
}
