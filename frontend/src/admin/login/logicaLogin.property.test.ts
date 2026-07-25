import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import { interpretarResultadoLogin, MENSAJE_ERROR_LOGIN_GENERICO } from './logicaLogin';
import type { ErrorCrudoCliente } from '../../shared/clasificadorErrores';
import type { ResultadoAdministrativo } from '../../shared/clienteAdministrativo';
import type { SesionAdministrativa } from '../../shared/models';

/**
 * Feature: chatbot-rag-frontend, Property 7: El login solo tiene éxito con
 * un usuario válido y la clave correcta, y el fallo es indistinguible en
 * su causa
 *
 * Validates: Requirements 6.2, 6.3, 6.4
 *
 * NOTA de interpretación (ver logicaLogin.ts): ClienteAdministrativo.
 * iniciarSesion es un mock configurable genérico que no valida
 * usuario/clave reales todavía (contrato pendiente de confirmación,
 * Supuesto #1). Por eso esta property se prueba sobre la LÓGICA del
 * LoginForm (`interpretarResultadoLogin`): dado cualquier resultado
 * simulado de éxito/fallo del cliente (representando, respectivamente, un
 * usuario/clave válidos y cualquier otra combinación inválida — red,
 * timeout, código de backend, no autorizado), el LoginForm SIEMPRE
 * traduce el fallo al mismo mensaje genérico único, sin ninguna variación
 * que permita distinguir la causa.
 */
describe('Property 7 — el fallo de login es siempre indistinguible en su causa', () => {
  const generadorSesion: fc.Arbitrary<SesionAdministrativa> = fc.record({
    usuario: fc.constantFrom('yony-dev', 'camilo-dev'),
    credencialDeSesion: fc.string({ minLength: 1, maxLength: 20 }),
    inicioSesion: fc.integer({ min: 0, max: 10_000_000_000 }),
    expiraEn: fc.integer({ min: 0, max: 10_000_000_000 }),
  });

  const generadorCategoriaError: fc.Arbitrary<ErrorCrudoCliente['categoria']> = fc.constantFrom(
    'red-o-timeout',
    'codigo-backend',
    'no-autorizado',
    'interno-no-cubierto',
  );

  const generadorResultado: fc.Arbitrary<ResultadoAdministrativo<SesionAdministrativa>> = fc.oneof(
    generadorSesion.map((sesion) => ({ ok: true as const, datos: sesion })),
    generadorCategoriaError.map((categoria) => ({
      ok: false as const,
      error: { categoria, detalleTecnico: `detalle-crudo-${categoria}` },
    })),
  );

  it('para cualquier resultado simulado, el éxito retorna exactamente la sesión recibida y cualquier fallo produce siempre el mismo mensaje genérico', () => {
    fc.assert(
      fc.property(generadorResultado, (resultado) => {
        const interpretado = interpretarResultadoLogin(resultado);

        if (resultado.ok) {
          expect(interpretado.exito).toBe(true);
          if (interpretado.exito) {
            expect(interpretado.sesion).toEqual(resultado.datos);
          }
        } else {
          expect(interpretado.exito).toBe(false);
          if (!interpretado.exito) {
            expect(interpretado.mensaje).toBe(MENSAJE_ERROR_LOGIN_GENERICO);
            // Nunca expone el detalle técnico crudo ni la categoría de error.
            expect(interpretado.mensaje).not.toContain('detalle-crudo');
            expect(interpretado.mensaje).not.toContain(resultado.error.categoria);
          }
        }
      }),
      { numRuns: 100 },
    );
  });

  it('para cualquier par de categorías de error distintas, el mensaje producido es idéntico (indistinguible en su causa)', () => {
    fc.assert(
      fc.property(
        generadorCategoriaError,
        generadorCategoriaError,
        (categoriaA, categoriaB) => {
          const resultadoA = interpretarResultadoLogin({
            ok: false,
            error: { categoria: categoriaA },
          });
          const resultadoB = interpretarResultadoLogin({
            ok: false,
            error: { categoria: categoriaB },
          });

          expect(resultadoA.exito).toBe(false);
          expect(resultadoB.exito).toBe(false);
          if (!resultadoA.exito && !resultadoB.exito) {
            expect(resultadoA.mensaje).toBe(resultadoB.mensaje);
          }
        },
      ),
      { numRuns: 100 },
    );
  });
});
