/**
 * Enrutamiento real de la App Administrativa (Tarea 6.4).
 *
 * design.md, "Enrutamiento" / "Guardas de ruta": `/admin/login` no tiene
 * guardia (redirige a `/admin` si ya hay una Sesion_Administrativa
 * válida); las cuatro rutas protegidas (`/admin`, `/admin/api-keys`,
 * `/admin/pinecone`, `/admin/sync-state`) se evalúan con
 * `puedeAccederARutaProtegida` ANTES de montar cualquier contenido: si
 * retorna falso, se muestra el login sin montar ni solicitar datos del
 * componente protegido (Requirement 1.3, 1.5).
 *
 * Mecanismo de ruteo elegido: `window.location.hash` (ver
 * `rutasAdmin.ts` para la justificación completa). Este módulo escucha el
 * evento `hashchange` para navegación interna y lee el hash actual al
 * montar para carga directa de la URL, cubriendo ambos casos con la misma
 * función `renderRutaActual`.
 *
 * Las cuatro rutas protegidas todavía usan un placeholder de "próximamente"
 * (`PantallaProtegida.ts`): Dashboard_Administrativo, GestionApiKeysGemini,
 * Panel_Pinecone y Panel_Sync_State se implementan en las Secciones 8-12.
 * Lo que esta tarea garantiza es que la guardia ya está en su lugar.
 */

import { renderLoginForm } from './login/LoginForm';
import { renderPantallaProtegida } from './paginas/PantallaProtegida';
import { puedeAccederARutaProtegida } from './sesion/guardiaSesion';
import { obtenerSesion } from './sesion/sesionStore';
import { iniciarSesionConTemporizador, suscribirCierreSesion } from './sesion/controladorSesion';
import { construirHash, esRutaProtegida, parsearRuta } from './rutasAdmin';
import type { ResultadoCierreSesion } from './sesion/cierreSesion';

let contenedorActual: HTMLElement | null = null;
/** Mensaje pendiente a mostrar en el login (ej. tras un cierre de sesión). */
let mensajeLoginPendiente: string | undefined;

function navegarA(ruta: ReturnType<typeof parsearRuta>): void {
  window.location.hash = construirHash(ruta);
}

/**
 * Redirige a `ruta` y renderiza inmediatamente el resultado en el mismo
 * ciclo síncrono, sin esperar al evento `hashchange` (que en jsdom, y en
 * algunos navegadores, puede no dispararse de forma sincrónica cuando el
 * hash cambia desde código en lugar de una interacción real del usuario).
 * Esto garantiza que la guardia de sesión bloquee correctamente tanto en
 * navegación interna como en carga directa de la URL (Requirement 1.3,
 * 1.5), sin depender de que `hashchange` se dispare.
 */
function redirigirA(ruta: ReturnType<typeof parsearRuta>): void {
  navegarA(ruta);
  renderRutaActual();
}

/**
 * Renderiza la ruta correspondiente al hash actual, evaluando la guardia
 * de sesión ANTES de montar cualquier componente protegido (Requirement
 * 1.3, 1.5). Cubre tanto navegación interna (hashchange) como carga
 * directa de la URL (primera invocación al montar).
 */
function renderRutaActual(): void {
  if (!contenedorActual) {
    return;
  }
  const contenedor = contenedorActual;
  const ruta = parsearRuta(window.location.hash);
  const sesion = obtenerSesion();
  const ahora = Date.now();

  if (ruta === 'login') {
    // Requirement: /admin/login redirige a /admin si ya hay sesión válida.
    if (puedeAccederARutaProtegida(sesion, ahora)) {
      redirigirA('dashboard');
      return;
    }
    const mensaje = mensajeLoginPendiente;
    mensajeLoginPendiente = undefined;
    renderLoginForm(contenedor, {
      ...(mensaje !== undefined ? { mensajeInicial: mensaje } : {}),
      onExito: (sesionIniciada) => {
        iniciarSesionConTemporizador(sesionIniciada);
        navegarA('dashboard');
      },
    });
    return;
  }

  if (esRutaProtegida(ruta)) {
    if (!puedeAccederARutaProtegida(sesion, ahora)) {
      // Sin sesión válida: se muestra el login SIN montar ni solicitar
      // datos del componente protegido (Requirement 1.3, 1.5).
      redirigirA('login');
      return;
    }
    renderPantallaProtegida(contenedor, ruta);
    return;
  }
}

/**
 * Monta la App Administrativa dentro de `contenedor`, instalando el
 * escuchador de `hashchange` para navegación interna y suscribiéndose al
 * cierre de sesión unificado (expiración/manual/no-autorizado) para
 * redirigir a `/admin/login` con el mensaje correspondiente (Requirement
 * 7.3, 7.4, 7.6, 7.8).
 */
export function montarAppAdministrativa(contenedor: HTMLElement): void {
  contenedorActual = contenedor;

  window.addEventListener('hashchange', renderRutaActual);
  suscribirCierreSesion((resultado: ResultadoCierreSesion) => {
    mensajeLoginPendiente = resultado.mensaje;
    redirigirA('login');
  });

  // Carga directa de la URL: usa el hash presente al momento de montar.
  renderRutaActual();
}
