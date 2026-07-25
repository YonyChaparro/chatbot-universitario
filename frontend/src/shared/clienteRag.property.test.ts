import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import { construirSolicitudPreguntaRAG } from './clienteRag';

/**
 * Feature: chatbot-rag-frontend, Property 3: El envío al Backend_RAG nunca
 * incluye selector de fuentes ni filtros
 *
 * Validates: Requirements 3.2
 */
describe('Property 3 — ClienteRAG nunca incluye selector de fuentes ni filtros', () => {
  it('para cualquier texto de pregunta no vacío, la solicitud construida nunca contiene un campo de selector de fuente ni de filtro RAG', () => {
    fc.assert(
      fc.property(fc.string({ minLength: 1 }), (texto) => {
        const solicitud = construirSolicitudPreguntaRAG(texto);

        // La solicitud es exactamente { pregunta: texto }: ninguna clave
        // adicional relacionada con selección de fuentes o filtros.
        const claves = Object.keys(solicitud);
        expect(claves).toEqual(['pregunta']);
        expect(solicitud.pregunta).toBe(texto);

        const clavesProhibidas = [
          'fuente',
          'fuentes',
          'filtro',
          'filtros',
          'selectorFuente',
          'selectorFuentes',
          'source',
          'sources',
          'filter',
          'filters',
        ];
        for (const clave of clavesProhibidas) {
          expect(Object.prototype.hasOwnProperty.call(solicitud, clave)).toBe(false);
        }
      }),
      { numRuns: 100 },
    );
  });
});
