/**
 * Controlador de sesión con temporizador (Tarea 6.8).
 *
 * Une las tres causas de finalización de la Sesion_Administrativa
 * (expiración activa por temporizador, cierre manual, cierre por
 * respuesta de no autorizado/401 de cualquier operación de
 * ClienteAdministrativo) en la única limpieza síncrona definida por
 * `cerrarSesionUnificado` (`cierreSesion.ts`) sobre `limpiarSesion`
 * (`sesionStore.ts`) — Requirement 7.3, 7.4, 7.6, 7.7, 7.8; Property 9.
 *
 * Este módulo SÍ depende del store real de sesión y de temporizadores del
 * entorno de ejecución (setTimeout/clearTimeout); es la capa "con estado
 * de aplicación" que `router.ts` usa para reaccionar a un cierre de
 * sesión, sin duplicar la lógica pura de unificación.
 */

import { limpiarSesion, obtenerSesion, establecerSesion } from './sesionStore';
import {
  cerrarSesionUnificado,
  type CausaCierreSesion,
  type ResultadoCierreSesion,
} from './cierreSesion';
import type { SesionAdministrativa } from '../../shared/models';

type OyenteCierreSesion = (resultado: ResultadoCierreSesion) => void;

let temporizadorExpiracion: ReturnType<typeof setTimeout> | null = null;
const oyentes = new Set<OyenteCierreSesion>();

function cancelarTemporizador(): void {
  if (temporizadorExpiracion !== null) {
    clearTimeout(temporizadorExpiracion);
    temporizadorExpiracion = null;
  }
}

/** Permite que la capa DOM (router) reaccione a cualquier cierre de sesión. */
export function suscribirCierreSesion(oyente: OyenteCierreSesion): () => void {
  oyentes.add(oyente);
  return () => oyentes.delete(oyente);
}

function notificar(resultado: ResultadoCierreSesion): void {
  for (const oyente of oyentes) {
    oyente(resultado);
  }
}

/**
 * Ejecuta la limpieza unificada para `causa` (Property 9): sin importar
 * cuál de las tres causas la origine, el resultado siempre es la misma
 * limpieza síncrona total sobre el store de sesión.
 */
export function ejecutarCierreSesion(causa: CausaCierreSesion): void {
  cancelarTemporizador();
  const resultado = cerrarSesionUnificado(causa, limpiarSesion);
  notificar(resultado);
}

/**
 * Inicia una `SesionAdministrativa` y programa su expiración activa
 * (Requirement 7.2, 7.3): un `setTimeout` dispara el cierre por
 * "expiracion" exactamente al llegar a `sesion.expiraEn`, sin esperar a
 * que el Usuario_Administrativo interactúe.
 */
export function iniciarSesionConTemporizador(sesion: SesionAdministrativa): void {
  cancelarTemporizador();
  establecerSesion(sesion);
  const retraso = Math.max(0, sesion.expiraEn - Date.now());
  temporizadorExpiracion = setTimeout(() => {
    ejecutarCierreSesion('expiracion');
  }, retraso);
}

/** Control explícito de cierre de sesión manual (Requirement 7.5, 7.6). */
export function cerrarSesion(): void {
  ejecutarCierreSesion('manual');
}

/**
 * Se invoca cuando cualquier operación de `ClienteAdministrativo` retorna
 * un error clasificado como "no-autorizado" (Requirement 7.4). Es un
 * no-op si ya no había sesión activa, para evitar cierres/notificaciones
 * duplicadas.
 */
export function manejarRespuestaNoAutorizada(): void {
  if (obtenerSesion() !== null) {
    ejecutarCierreSesion('no-autorizado');
  }
}
