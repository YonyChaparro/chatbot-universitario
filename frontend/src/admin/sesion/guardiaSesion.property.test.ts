import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import { esSesionValida, puedeAccederARutaProtegida } from './guardiaSesion';
import type { SesionAdministrativa } from '../../shared/models';

const TRES_HORAS_MS = 3 * 60 * 60 * 1000;

function construirSesion(inicioSesion: number): SesionAdministrativa {
  return {
    usuario: 'yony-dev',
    credencialDeSesion: 'credencial-test',
    inicioSesion,
    expiraEn: inicioSesion + TRES_HORAS_MS,
  };
}

/**
 * Feature: chatbot-rag-frontend, Property 8: La sesión administrativa es
 * válida antes de las 3 horas y expira exactamente a las 3 horas
 *
 * Validates: Requirements 7.2
 */
describe('Property 8 — esSesionValida es válida antes de 3 horas y expira exactamente a las 3 horas', () => {
  it('para cualquier inicioSesion e instante de evaluación, válida si instante < inicioSesion+3h, inválida si instante >= ese límite', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 0, max: 10_000_000_000 }),
        fc.integer({ min: -TRES_HORAS_MS, max: TRES_HORAS_MS * 2 }),
        (inicioSesion, deltaDesdeInicio) => {
          const sesion = construirSesion(inicioSesion);
          const instanteActual = inicioSesion + deltaDesdeInicio;
          const limite = sesion.expiraEn;

          const resultado = esSesionValida(sesion, instanteActual);
          if (instanteActual < limite) {
            expect(resultado).toBe(true);
          } else {
            expect(resultado).toBe(false);
          }
        },
      ),
      { numRuns: 100 },
    );
  });

  it('el instante exactamente igual a expiraEn siempre es inválido (límite exclusivo)', () => {
    fc.assert(
      fc.property(fc.integer({ min: 0, max: 10_000_000_000 }), (inicioSesion) => {
        const sesion = construirSesion(inicioSesion);
        expect(esSesionValida(sesion, sesion.expiraEn)).toBe(false);
        expect(esSesionValida(sesion, sesion.expiraEn - 1)).toBe(true);
      }),
      { numRuns: 100 },
    );
  });

  it('una sesión null siempre es inválida, para cualquier instante', () => {
    fc.assert(
      fc.property(fc.integer(), (instanteActual) => {
        expect(esSesionValida(null, instanteActual)).toBe(false);
      }),
      { numRuns: 100 },
    );
  });
});

/**
 * Feature: chatbot-rag-frontend, Property 1: La guardia de sesión bloquea
 * todo contenido administrativo sin sesión válida
 *
 * Validates: Requirements 1.3, 1.5, 6.1, 11.1
 */
describe('Property 1 — puedeAccederARutaProtegida bloquea sin sesión válida', () => {
  it('para cualquier estado de sesión (nula/válida/expirada) y cualquier ruta protegida, retorna true si y solo si hay sesión con instanteActual < expiraEn', () => {
    const generadorEstadoSesion = fc.oneof(
      fc.constant(null),
      fc
        .tuple(
          fc.integer({ min: 0, max: 10_000_000_000 }),
          fc.integer({ min: -TRES_HORAS_MS, max: TRES_HORAS_MS * 2 }),
        )
        .map(([inicioSesion, delta]) => ({
          sesion: construirSesion(inicioSesion),
          instanteActual: inicioSesion + delta,
        })),
    );

    fc.assert(
      fc.property(generadorEstadoSesion, (caso) => {
        if (caso === null) {
          // Sin sesión: cualquier instante evaluado debe bloquear el acceso.
          fc.assert(
            fc.property(fc.integer(), (instanteActual) => {
              expect(puedeAccederARutaProtegida(null, instanteActual)).toBe(false);
            }),
            { numRuns: 10 },
          );
          return;
        }

        const { sesion, instanteActual } = caso;
        const esperado = instanteActual < sesion.expiraEn;
        expect(puedeAccederARutaProtegida(sesion, instanteActual)).toBe(esperado);
      }),
      { numRuns: 100 },
    );
  });
});
