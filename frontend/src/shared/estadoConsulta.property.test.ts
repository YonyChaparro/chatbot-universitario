import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import { crearEstadoConsulta } from './estadoConsulta';
import type { ErrorCrudoCliente } from './clasificadorErrores';
import type { ResultadoAdministrativo } from './clienteAdministrativo';

type ResultadoSimulado =
  | { tipo: 'exito'; datos: number }
  | { tipo: 'error'; categoria: ErrorCrudoCliente['categoria'] }
  | { tipo: 'excepcion' };

const generadorResultado: fc.Arbitrary<ResultadoSimulado> = fc.oneof(
  fc.record({ tipo: fc.constant('exito' as const), datos: fc.integer() }),
  fc.record({
    tipo: fc.constant('error' as const),
    categoria: fc.constantFrom(
      'red-o-timeout',
      'codigo-backend',
      'no-autorizado',
      'interno-no-cubierto',
    ),
  }),
  fc.record({ tipo: fc.constant('excepcion' as const) }),
);

function solicitudSimulada(
  resultado: ResultadoSimulado,
): () => Promise<ResultadoAdministrativo<number>> {
  return async () => {
    if (resultado.tipo === 'exito') {
      return { ok: true, datos: resultado.datos };
    }
    if (resultado.tipo === 'error') {
      return { ok: false, error: { categoria: resultado.categoria } };
    }
    throw new Error('fallo interno simulado');
  };
}

/**
 * Feature: chatbot-rag-frontend, Property 12: Toda solicitud administrativa
 * de listado/consulta produce exactamente uno de tres estados, y el estado
 * de error siempre expone reintento
 *
 * Validates: Requirements 9.5, 9.6, 9.7, 13.5, 13.6
 */
describe('Property 12 — estadoConsulta produce exactamente uno de tres estados', () => {
  it('para cualquier resultado simulado (éxito, error de red/timeout, error de código de backend, no autorizado, o excepción interna), el estado resultante es exactamente uno de {cargando, listo, error}, y en error siempre hay control de reintento + mensaje', async () => {
    await fc.assert(
      fc.asyncProperty(generadorResultado, async (resultado) => {
        const controlador = crearEstadoConsulta(solicitudSimulada(resultado));

        // Antes de ejecutar, el estado inicial es 'cargando' (nunca indefinido).
        expect(controlador.obtenerEstado().ciclo).toBe('cargando');

        await controlador.ejecutar();
        const estadoFinal = controlador.obtenerEstado();

        expect(['cargando', 'listo', 'error']).toContain(estadoFinal.ciclo);

        if (resultado.tipo === 'exito') {
          expect(estadoFinal.ciclo).toBe('listo');
          expect(estadoFinal.datos).toBe(resultado.datos);
          expect(estadoFinal.mensajeError).toBeUndefined();
        } else {
          // Tanto errores explícitos como excepciones internas no cubiertas
          // transicionan a 'error', nunca dejan el ciclo indefinido
          // (Requirement 9.7).
          expect(estadoFinal.ciclo).toBe('error');
          expect(typeof estadoFinal.mensajeError).toBe('string');
          expect(estadoFinal.mensajeError!.length).toBeGreaterThan(0);
          // El control de reintento siempre está disponible en estado error.
          expect(typeof controlador.reintentar).toBe('function');
        }
      }),
      { numRuns: 100 },
    );
  });
});
