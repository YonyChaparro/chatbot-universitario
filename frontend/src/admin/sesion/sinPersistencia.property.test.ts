import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import fc from 'fast-check';
import {
  cerrarSesion,
  ejecutarCierreSesion,
  manejarRespuestaNoAutorizada,
  suscribirCierreSesion,
} from './controladorSesion';
import { establecerSesion, limpiarSesion } from './sesionStore';
import type { SesionAdministrativa } from '../../shared/models';

/**
 * Feature: chatbot-rag-frontend, Property 10: Ningún secreto persiste en
 * almacenamiento del navegador tras ninguna secuencia de operaciones
 *
 * Validates: Requirements 6.6, 17.2, 17.5
 *
 * Verifica que, tras cualquier secuencia simulada de operaciones de
 * sesión (login exitoso, revelar/ocultar [simulado como valor sensible
 * arbitrario], logout manual, expiración, no autorizado), `localStorage`,
 * `sessionStorage` y `document.cookie` NUNCA contienen la credencial de
 * sesión ni ningún otro valor relacionado. Los módulos de sesión
 * (`sesionStore.ts`, `controladorSesion.ts`, `cierreSesion.ts`) nunca
 * leen ni escriben ninguna de esas tres APIs; esta property lo confirma
 * de forma exhaustiva sobre secuencias arbitrarias de operaciones.
 */

type OperacionSimulada =
  | { tipo: 'login'; credencial: string }
  | { tipo: 'revelar-key'; valorCompleto: string }
  | { tipo: 'logout-manual' }
  | { tipo: 'expiracion' }
  | { tipo: 'no-autorizado' };

const generadorOperacion: fc.Arbitrary<OperacionSimulada> = fc.oneof(
  fc.string({ minLength: 1, maxLength: 20 }).map((credencial) => ({
    tipo: 'login' as const,
    credencial,
  })),
  fc.string({ minLength: 1, maxLength: 20 }).map((valorCompleto) => ({
    tipo: 'revelar-key' as const,
    valorCompleto,
  })),
  fc.constant({ tipo: 'logout-manual' as const }),
  fc.constant({ tipo: 'expiracion' as const }),
  fc.constant({ tipo: 'no-autorizado' as const }),
);

function crearSesion(credencial: string): SesionAdministrativa {
  const ahora = Date.now();
  return {
    usuario: 'yony-dev',
    credencialDeSesion: credencial,
    inicioSesion: ahora,
    expiraEn: ahora + 3 * 60 * 60 * 1000,
  };
}

/**
 * `localStorage`/`sessionStorage` no siempre están disponibles como
 * globales directos en el entorno jsdom de Vitest (dependen de flags de
 * Node como `--experimental-webstorage`), pero SIEMPRE están disponibles
 * en `globalThis.jsdom.window`, la instancia real de jsdom que Vitest usa
 * para poblar `global`. Se accede por ahí para no depender de esos flags.
 */
function obtenerAlmacenamientoJsdom(): { local: Storage; sesion: Storage } {
  const ventana = (globalThis as unknown as { jsdom?: { window: Window } }).jsdom?.window;
  const local = ventana?.localStorage ?? window.localStorage;
  const sesion = ventana?.sessionStorage ?? window.sessionStorage;
  return { local, sesion };
}

function verificarAusenciaDeSecretos(valoresSensibles: string[]): void {
  const { local, sesion } = obtenerAlmacenamientoJsdom();
  const contenidoLocalStorage = JSON.stringify(local);
  const contenidoSessionStorage = JSON.stringify(sesion);
  const contenidoCookies = document.cookie;

  for (const valor of valoresSensibles) {
    expect(contenidoLocalStorage.includes(valor)).toBe(false);
    expect(contenidoSessionStorage.includes(valor)).toBe(false);
    expect(contenidoCookies.includes(valor)).toBe(false);
  }

  // Ninguna clave conocida usada por error debería aparecer tampoco.
  expect(local.getItem('credencialDeSesion')).toBeNull();
  expect(sesion.getItem('credencialDeSesion')).toBeNull();
}

describe('Property 10 — ningún secreto persiste en almacenamiento del navegador', () => {
  beforeEach(() => {
    const { local, sesion } = obtenerAlmacenamientoJsdom();
    local.clear();
    sesion.clear();
    ejecutarCierreSesion('manual');
  });

  afterEach(() => {
    const { local, sesion } = obtenerAlmacenamientoJsdom();
    local.clear();
    sesion.clear();
    ejecutarCierreSesion('manual');
  });

  it('para cualquier secuencia de login/revelar/logout/expiración/no-autorizado, el almacenamiento del navegador nunca contiene ningún secreto', () => {
    fc.assert(
      fc.property(
        fc.array(generadorOperacion, { minLength: 0, maxLength: 15 }),
        (secuencia) => {
          const desuscribir = suscribirCierreSesion(() => {
            /* no-op: solo se usa para ejercitar la ruta de notificación */
          });

          const valoresSensiblesUsados: string[] = [];

          for (const operacion of secuencia) {
            switch (operacion.tipo) {
              case 'login': {
                valoresSensiblesUsados.push(operacion.credencial);
                establecerSesion(crearSesion(operacion.credencial));
                break;
              }
              case 'revelar-key': {
                // Simula que un valor completo de ApiKeyGemini queda en
                // memoria (no en el store de sesión, pero se incluye en
                // esta property por ser otro secreto cubierto por el
                // Requirement 17.5): nunca debe escribirse a storage.
                valoresSensiblesUsados.push(operacion.valorCompleto);
                break;
              }
              case 'logout-manual': {
                cerrarSesion();
                break;
              }
              case 'expiracion': {
                ejecutarCierreSesion('expiracion');
                break;
              }
              case 'no-autorizado': {
                manejarRespuestaNoAutorizada();
                break;
              }
            }

            // Verificación tras CADA operación, no solo al final.
            verificarAusenciaDeSecretos(valoresSensiblesUsados);
          }

          desuscribir();
          limpiarSesion();
        },
      ),
      { numRuns: 100 },
    );
  });
});
