/**
 * Placeholder de "próximamente" para las cuatro rutas protegidas (Tarea 6.4).
 *
 * Dashboard_Administrativo, GestionApiKeysGemini, Panel_Pinecone y
 * Panel_Sync_State se implementan en las Secciones 8-12 del plan de
 * tareas. Lo importante en esta sección es que la guardia de sesión ya
 * bloquea correctamente el acceso; el contenido real de cada ruta llega
 * después. Incluye el control de cierre de sesión (Requirement 7.5),
 * visible mientras la Sesion_Administrativa está activa.
 */

import { cerrarSesion } from '../sesion/controladorSesion';
import type { RutaAdmin } from '../rutasAdmin';

const TITULOS: Readonly<Record<Exclude<RutaAdmin, 'login'>, string>> = Object.freeze({
  dashboard: 'Dashboard administrativo',
  'api-keys': 'Gestión de API Keys Gemini',
  pinecone: 'Panel Pinecone',
  'sync-state': 'Panel Sync State',
});

export function renderPantallaProtegida(
  contenedor: HTMLElement,
  ruta: Exclude<RutaAdmin, 'login'>,
): void {
  contenedor.innerHTML = '';

  const seccion = document.createElement('section');
  seccion.setAttribute('aria-label', TITULOS[ruta]);
  seccion.className = 'panel-administrativo';
  seccion.setAttribute('data-testid', 'pantalla-protegida');
  seccion.setAttribute('data-ruta', ruta);

  const cabecera = document.createElement('header');
  cabecera.className = 'panel-administrativo__cabecera';

  const titulo = document.createElement('h1');
  titulo.textContent = TITULOS[ruta];
  cabecera.appendChild(titulo);

  const botonCerrarSesion = document.createElement('button');
  botonCerrarSesion.type = 'button';
  botonCerrarSesion.textContent = 'Cerrar sesión';
  botonCerrarSesion.setAttribute('aria-label', 'Cerrar sesión');
  botonCerrarSesion.setAttribute('data-testid', 'boton-cerrar-sesion');
  botonCerrarSesion.addEventListener('click', () => {
    cerrarSesion();
  });
  cabecera.appendChild(botonCerrarSesion);

  seccion.appendChild(cabecera);

  const nota = document.createElement('p');
  nota.textContent =
    'Esta sección se implementará en una etapa posterior del proyecto. ' +
    'La guardia de sesión ya protege este contenido.';
  seccion.appendChild(nota);

  contenedor.appendChild(seccion);
}
