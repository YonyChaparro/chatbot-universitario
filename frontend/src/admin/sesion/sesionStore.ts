/**
 * Store en memoria de SesionAdministrativa (Tarea 6.1).
 *
 * design.md, "Manejo de estado de sesión en memoria": el estado de la
 * Sesion_Administrativa vive EXCLUSIVAMENTE en memoria de la aplicación,
 * nunca en localStorage, sessionStorage ni cookies (Requirement 6.6, 17.2,
 * 17.3). Este módulo modela ese estado como una variable de módulo
 * privada: no expone ningún mecanismo de serialización a almacenamiento
 * persistente del navegador, ni lee ni escribe ninguna de esas APIs.
 *
 * `limpiarSesion` es una limpieza SÍNCRONA y total: al retornar, ninguna
 * credencial de sesión previa permanece accesible a través de este módulo
 * (Requirement 7.7, 17.3).
 */

import type { SesionAdministrativa } from '../../shared/models';

/** Estado privado de módulo: única representación en memoria de la sesión. */
let sesionActual: SesionAdministrativa | null = null;

/**
 * Reemplaza el estado de sesión en memoria por `sesion`. Se invoca
 * únicamente tras un login exitoso (Requirement 7.1).
 */
export function establecerSesion(sesion: SesionAdministrativa): void {
  sesionActual = sesion;
}

/** Retorna la `SesionAdministrativa` vigente en memoria, o `null` si no hay ninguna. */
export function obtenerSesion(): SesionAdministrativa | null {
  return sesionActual;
}

/**
 * Limpieza síncrona y total del estado de sesión (Requirement 7.7, 17.3):
 * tras esta llamada, `obtenerSesion()` retorna `null` y ninguna credencial
 * anterior permanece accesible en memoria a través de este módulo. Se
 * reutiliza de forma idéntica para las tres causas de finalización de
 * sesión (expiración, cierre manual, no autorizado) — ver `cierreSesion.ts`.
 */
export function limpiarSesion(): void {
  sesionActual = null;
}
