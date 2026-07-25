import { afterEach, describe, expect, it } from 'vitest';
import { montarAppAdministrativa } from './router';
import { ejecutarCierreSesion } from './sesion/controladorSesion';
import { establecerSesion, obtenerSesion } from './sesion/sesionStore';
import type { SesionAdministrativa } from '../shared/models';

/**
 * Pruebas unitarias del enrutamiento real de la App Administrativa
 * (Tarea 6.4): la guardia de sesión bloquea las cuatro rutas protegidas
 * sin sesión válida, tanto en navegación interna como en carga directa de
 * la URL (Requirement 1.3, 1.5).
 */

function crearSesionValida(): SesionAdministrativa {
  const ahora = Date.now();
  return {
    usuario: 'yony-dev',
    credencialDeSesion: 'credencial-test',
    inicioSesion: ahora,
    expiraEn: ahora + 3 * 60 * 60 * 1000,
  };
}

describe('router administrativo — guardia de sesión', () => {
  afterEach(() => {
    ejecutarCierreSesion('manual');
    window.location.hash = '';
  });

  it('carga directa de una ruta protegida sin sesión muestra el login, sin montar la pantalla protegida', () => {
    window.location.hash = '#/api-keys';
    const contenedor = document.createElement('div');
    montarAppAdministrativa(contenedor);

    expect(contenedor.querySelector('[data-testid="pantalla-protegida"]')).toBeNull();
    expect(contenedor.querySelector('[data-testid="login-usuario"]')).not.toBeNull();
  });

  it('carga directa de una ruta protegida con sesión válida monta la pantalla protegida correspondiente', () => {
    establecerSesion(crearSesionValida());
    window.location.hash = '#/pinecone';
    const contenedor = document.createElement('div');
    montarAppAdministrativa(contenedor);

    const pantalla = contenedor.querySelector('[data-testid="pantalla-protegida"]');
    expect(pantalla).not.toBeNull();
    expect(pantalla!.getAttribute('data-ruta')).toBe('pinecone');
  });

  it('navegación interna (hashchange) a una ruta protegida sin sesión también muestra el login', () => {
    const contenedor = document.createElement('div');
    window.location.hash = '#/login';
    montarAppAdministrativa(contenedor);

    window.location.hash = '#/sync-state';
    window.dispatchEvent(new Event('hashchange'));

    expect(contenedor.querySelector('[data-testid="pantalla-protegida"]')).toBeNull();
    expect(contenedor.querySelector('[data-testid="login-usuario"]')).not.toBeNull();
  });

  it('/admin/login redirige a /admin (dashboard) si ya hay una sesión válida', () => {
    establecerSesion(crearSesionValida());
    window.location.hash = '#/login';
    const contenedor = document.createElement('div');
    montarAppAdministrativa(contenedor);

    expect(window.location.hash).toBe('#/');
    const pantalla = contenedor.querySelector('[data-testid="pantalla-protegida"]');
    expect(pantalla).not.toBeNull();
    expect(pantalla!.getAttribute('data-ruta')).toBe('dashboard');
  });

  it('el botón "Cerrar sesión" de una pantalla protegida finaliza la sesión y redirige al login', () => {
    establecerSesion(crearSesionValida());
    window.location.hash = '#/';
    const contenedor = document.createElement('div');
    montarAppAdministrativa(contenedor);

    const boton = contenedor.querySelector<HTMLButtonElement>('[data-testid="boton-cerrar-sesion"]');
    expect(boton).not.toBeNull();
    boton!.click();

    expect(obtenerSesion()).toBeNull();
    expect(contenedor.querySelector('[data-testid="login-mensaje-inicial"]')?.textContent).toBe(
      'Sesión cerrada.',
    );
  });
});
