import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import { clasificarError, type CategoriaErrorCliente } from './clasificadorErrores';

const categorias: CategoriaErrorCliente[] = [
  'red-o-timeout',
  'codigo-backend',
  'no-autorizado',
  'interno-no-cubierto',
];

/**
 * Feature: chatbot-rag-frontend, Property 5: Los mensajes de error nunca
 * exponen el detalle técnico crudo
 *
 * Validates: Requirements 5.2
 */
describe('Property 5 — los mensajes de error nunca exponen el detalle técnico crudo', () => {
  it('para cualquier error crudo (categoría + detalle técnico arbitrario, con forma de texto técnico realista), el mensaje curado nunca contiene el texto técnico original', () => {
    // El detalle técnico se modela con una forma mínimamente realista
    // (stack traces, URLs internas, nombres de tabla suelen tener más de un
    // carácter y no son puro espacio en blanco) para no generar falsos
    // contraejemplos triviales, como un único carácter que por casualidad
    // aparezca dentro del texto en español del mensaje curado.
    const generadorDetalleTecnico = fc
      .string({ minLength: 8, maxLength: 200 })
      .filter((s) => s.trim().length >= 8);

    fc.assert(
      fc.property(
        fc.constantFrom(...categorias),
        generadorDetalleTecnico,
        (categoria, detalleTecnico) => {
          const mensaje = clasificarError({ categoria, detalleTecnico });

          // El mensaje curado es siempre no vacío...
          expect(mensaje.length).toBeGreaterThan(0);

          // ...y nunca contiene el detalle técnico crudo, sin importar su
          // contenido (stack traces, URLs internas, nombres de tablas, etc.).
          expect(mensaje.includes(detalleTecnico)).toBe(false);
        },
      ),
      { numRuns: 100 },
    );
  });

  it('el mensaje curado siempre pertenece al conjunto cerrado de mensajes predefinidos', () => {
    fc.assert(
      fc.property(
        fc.constantFrom(...categorias),
        fc.string(),
        (categoria, detalleTecnico) => {
          const mensaje = clasificarError({ categoria, detalleTecnico });
          const mensajesPosibles = categorias.map((c) => clasificarError({ categoria: c }));
          expect(mensajesPosibles).toContain(mensaje);
        },
      ),
      { numRuns: 100 },
    );
  });
});
