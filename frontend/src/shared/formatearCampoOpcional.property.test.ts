import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import { formatearCampoOpcional, TEXTO_CAMPO_NO_DISPONIBLE } from './formatearCampoOpcional';

/**
 * Feature: chatbot-rag-frontend, Property 13: Ningún dato administrativo se
 * infiere; los campos ausentes se muestran individualmente como
 * "No disponible"
 *
 * Validates: Requirements 9.2, 9.3, 13.2, 13.3, 14.2, 14.4, 14.5
 */
describe('Property 13 — campos ausentes se muestran como "No disponible", presentes tal cual', () => {
  it('para cualquier valor ausente (undefined, null, cadena vacía/solo espacios, arreglo vacío), retorna exactamente "No disponible"', () => {
    const generadorAusente = fc.oneof(
      fc.constant(undefined),
      fc.constant(null),
      fc.constant(''),
      fc.stringMatching(/^[ \t]*$/),
      fc.constant([] as string[]),
    );

    fc.assert(
      fc.property(generadorAusente, (valorAusente) => {
        expect(formatearCampoOpcional(valorAusente)).toBe(TEXTO_CAMPO_NO_DISPONIBLE);
      }),
      { numRuns: 100 },
    );
  });

  it('para cualquier valor presente no vacío (string, número, boolean, arreglo no vacío), retorna el valor real sin alterarlo ni inferir nada', () => {
    const generadorPresente = fc.oneof(
      fc.string({ minLength: 1 }).filter((s) => s.trim().length > 0),
      fc.integer(),
      fc.boolean(),
      fc.array(fc.string({ minLength: 1 }), { minLength: 1 }),
    );

    fc.assert(
      fc.property(generadorPresente, (valorPresente) => {
        const resultado = formatearCampoOpcional(valorPresente);

        // Nunca se muestra "No disponible" para un valor realmente presente.
        expect(resultado).not.toBe(TEXTO_CAMPO_NO_DISPONIBLE);

        if (Array.isArray(valorPresente)) {
          expect(resultado).toBe(valorPresente.join(', '));
        } else {
          expect(resultado).toBe(String(valorPresente));
        }
      }),
      { numRuns: 100 },
    );
  });
});
