import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import { cerrarSesionUnificado, mensajeCierreSesion, type CausaCierreSesion } from './cierreSesion';
import { esSesionValida } from './guardiaSesion';
import type { SesionAdministrativa } from '../../shared/models';

const generadorCausa: fc.Arbitrary<CausaCierreSesion> = fc.constantFrom(
  'expiracion',
  'manual',
  'no-autorizado',
);

const generadorSesion: fc.Arbitrary<SesionAdministrativa> = fc.record({
  usuario: fc.constantFrom('yony-dev', 'camilo-dev'),
  credencialDeSesion: fc.string({ minLength: 1, maxLength: 20 }),
  inicioSesion: fc.integer({ min: 0, max: 10_000_000_000 }),
  expiraEn: fc.integer({ min: 0, max: 10_000_000_000 }),
});

/**
 * Feature: chatbot-rag-frontend, Property 9: Terminación de sesión es
 * total e irreversible sin nuevo login, sin importar la causa
 *
 * Validates: Requirements 7.3, 7.4, 7.6, 7.7, 17.3
 */
describe('Property 9 — terminación de sesión es total e irreversible sin nuevo login', () => {
  it('para cualquier sesión activa y cualquier causa de finalización, la limpieza se ejecuta exactamente una vez y el estado resultante queda vacío (sin usuario, credencial ni instantes)', () => {
    fc.assert(
      fc.property(generadorSesion, generadorCausa, (sesionActiva, causa) => {
        let sesionEnMemoria: SesionAdministrativa | null = sesionActiva;
        let llamadasLimpieza = 0;

        const limpiar = () => {
          llamadasLimpieza += 1;
          sesionEnMemoria = null;
        };

        const resultado = cerrarSesionUnificado(causa, limpiar);

        // La limpieza se ejecutó exactamente una vez.
        expect(llamadasLimpieza).toBe(1);
        // El estado de sesión resultante queda completamente vacío.
        expect(sesionEnMemoria).toBeNull();
        // Ninguna operación protegida tiene éxito hasta un nuevo login:
        // esSesionValida(null, *) siempre es falso.
        expect(esSesionValida(sesionEnMemoria, Date.now())).toBe(false);
        // El resultado expone la causa y un mensaje no vacío.
        expect(resultado.causa).toBe(causa);
        expect(resultado.mensaje.length).toBeGreaterThan(0);
      }),
      { numRuns: 100 },
    );
  });

  it('el mensaje de cierre manual siempre difiere del mensaje de expiración/no-autorizado', () => {
    const mensajeManual = mensajeCierreSesion('manual');
    const mensajeExpiracion = mensajeCierreSesion('expiracion');
    const mensajeNoAutorizado = mensajeCierreSesion('no-autorizado');

    expect(mensajeManual).not.toBe(mensajeExpiracion);
    expect(mensajeExpiracion).toBe(mensajeNoAutorizado);
  });
});
