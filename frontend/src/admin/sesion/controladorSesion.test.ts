import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  cerrarSesion,
  ejecutarCierreSesion,
  iniciarSesionConTemporizador,
  manejarRespuestaNoAutorizada,
  suscribirCierreSesion,
} from './controladorSesion';
import { obtenerSesion } from './sesionStore';
import type { SesionAdministrativa } from '../../shared/models';

/**
 * Pruebas unitarias del control de cierre de sesión (Tarea 6.10).
 * Validates: Requirements 7.5, 7.6, 7.8
 */

function crearSesion(duracionMs: number): SesionAdministrativa {
  const ahora = Date.now();
  return {
    usuario: 'yony-dev',
    credencialDeSesion: 'credencial-test',
    inicioSesion: ahora,
    expiraEn: ahora + duracionMs,
  };
}

describe('controladorSesion — cierre manual vs expiración/no autorizado', () => {
  afterEach(() => {
    // Limpieza defensiva: asegura que ninguna sesión de una prueba anterior
    // quede activa ni ningún temporizador pendiente afecte a la siguiente.
    ejecutarCierreSesion('manual');
    vi.useRealTimers();
  });

  it('el control de cierre manual finaliza la sesión y notifica con el mensaje "Sesión cerrada."', () => {
    iniciarSesionConTemporizador(crearSesion(3 * 60 * 60 * 1000));
    expect(obtenerSesion()).not.toBeNull();

    const mensajes: string[] = [];
    const desuscribir = suscribirCierreSesion((resultado) => {
      mensajes.push(resultado.mensaje);
      expect(resultado.causa).toBe('manual');
    });

    cerrarSesion();

    expect(obtenerSesion()).toBeNull();
    expect(mensajes).toEqual(['Sesión cerrada.']);
    desuscribir();
  });

  it('la expiración activa por temporizador finaliza la sesión automáticamente con el mensaje de expiración/no-autorizado', () => {
    vi.useFakeTimers();
    const sesion = crearSesion(1000);
    iniciarSesionConTemporizador(sesion);
    expect(obtenerSesion()).not.toBeNull();

    const mensajes: string[] = [];
    const desuscribir = suscribirCierreSesion((resultado) => {
      mensajes.push(resultado.mensaje);
      expect(resultado.causa).toBe('expiracion');
    });

    vi.advanceTimersByTime(1001);

    expect(obtenerSesion()).toBeNull();
    expect(mensajes).toEqual([
      'Tu sesión se cerró automáticamente. Inicia sesión nuevamente para continuar.',
    ]);
    desuscribir();
  });

  it('manejarRespuestaNoAutorizada finaliza la sesión con el mismo mensaje que la expiración, distinto del cierre manual', () => {
    iniciarSesionConTemporizador(crearSesion(3 * 60 * 60 * 1000));

    const mensajes: string[] = [];
    const desuscribir = suscribirCierreSesion((resultado) => {
      mensajes.push(resultado.mensaje);
      expect(resultado.causa).toBe('no-autorizado');
    });

    manejarRespuestaNoAutorizada();

    expect(obtenerSesion()).toBeNull();
    expect(mensajes).toEqual([
      'Tu sesión se cerró automáticamente. Inicia sesión nuevamente para continuar.',
    ]);
    desuscribir();
  });

  it('manejarRespuestaNoAutorizada es un no-op (no notifica) si ya no había sesión activa', () => {
    ejecutarCierreSesion('manual');
    expect(obtenerSesion()).toBeNull();

    let notificado = false;
    const desuscribir = suscribirCierreSesion(() => {
      notificado = true;
    });

    manejarRespuestaNoAutorizada();

    expect(notificado).toBe(false);
    desuscribir();
  });
});

describe('controladorSesion — beforeEach limpio', () => {
  beforeEach(() => {
    ejecutarCierreSesion('manual');
  });

  it('no hay sesión activa al iniciar cada prueba', () => {
    expect(obtenerSesion()).toBeNull();
  });
});
