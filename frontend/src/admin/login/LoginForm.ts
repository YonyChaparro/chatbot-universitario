/**
 * LoginForm (Tarea 6.6).
 *
 * design.md, "LoginForm": captura usuario y clave, invoca
 * `ClienteAdministrativo.iniciarSesion` y comunica el resultado con un
 * mensaje de error GENÉRICO único (Requirement 6.3, 6.4), sin distinguir
 * cuál campo falló. Deshabilita el control de envío y muestra un
 * indicador de carga durante la solicitud (Requirement 6.7). Al éxito,
 * invoca `onExito(sesion)`, que la capa de enrutamiento usa para iniciar
 * la `SesionAdministrativa` (vía `establecerSesion`/temporizador) y
 * navegar a `/admin` (Requirement 6.2).
 *
 * Este módulo es una capa delgada de renderizado DOM sobre la lógica pura
 * de `logicaLogin.ts` (Property 7): toda traducción de
 * éxito/fallo a mensaje se calcula ahí, nunca aquí.
 */

import { ClienteAdministrativo } from '../../shared/clienteAdministrativo';
import { interpretarResultadoLogin } from './logicaLogin';
import type { SesionAdministrativa } from '../../shared/models';

export interface OpcionesLoginForm {
  clienteAdministrativo?: ClienteAdministrativo;
  /** Mensaje mostrado arriba del formulario (por ejemplo, tras un cierre de sesión). */
  mensajeInicial?: string;
  onExito: (sesion: SesionAdministrativa) => void;
}

/**
 * Renderiza el formulario de login administrativo dentro de `contenedor`.
 */
export function renderLoginForm(contenedor: HTMLElement, opciones: OpcionesLoginForm): void {
  const clienteAdministrativo = opciones.clienteAdministrativo ?? new ClienteAdministrativo();

  contenedor.innerHTML = '';

  const seccion = document.createElement('section');
  seccion.setAttribute('aria-label', 'Inicio de sesión administrativo');
  seccion.className = 'login-admin';

  const titulo = document.createElement('h1');
  titulo.textContent = 'Panel Administrativo — Inicio de sesión';
  seccion.appendChild(titulo);

  if (opciones.mensajeInicial) {
    const bannerInicial = document.createElement('p');
    bannerInicial.setAttribute('role', 'status');
    bannerInicial.setAttribute('data-testid', 'login-mensaje-inicial');
    bannerInicial.className = 'login-admin__mensaje-inicial';
    bannerInicial.textContent = opciones.mensajeInicial;
    seccion.appendChild(bannerInicial);
  }

  const formulario = document.createElement('form');
  formulario.className = 'login-admin__formulario';
  formulario.setAttribute('aria-label', 'Formulario de inicio de sesión');

  const etiquetaUsuario = document.createElement('label');
  etiquetaUsuario.textContent = 'Usuario';
  etiquetaUsuario.htmlFor = 'login-admin-usuario';

  const inputUsuario = document.createElement('input');
  inputUsuario.id = 'login-admin-usuario';
  inputUsuario.type = 'text';
  inputUsuario.setAttribute('aria-label', 'Usuario');
  inputUsuario.setAttribute('data-testid', 'login-usuario');
  inputUsuario.autocomplete = 'username';

  const etiquetaClave = document.createElement('label');
  etiquetaClave.textContent = 'Clave';
  etiquetaClave.htmlFor = 'login-admin-clave';

  const inputClave = document.createElement('input');
  inputClave.id = 'login-admin-clave';
  inputClave.type = 'password';
  inputClave.setAttribute('aria-label', 'Clave');
  inputClave.setAttribute('data-testid', 'login-clave');
  inputClave.autocomplete = 'current-password';

  const botonEnviar = document.createElement('button');
  botonEnviar.type = 'submit';
  botonEnviar.textContent = 'Iniciar sesión';
  botonEnviar.setAttribute('aria-label', 'Iniciar sesión');
  botonEnviar.setAttribute('data-testid', 'login-enviar');

  const bannerError = document.createElement('p');
  bannerError.setAttribute('role', 'alert');
  bannerError.setAttribute('data-testid', 'login-error');
  bannerError.className = 'login-admin__error';
  bannerError.hidden = true;

  formulario.appendChild(etiquetaUsuario);
  formulario.appendChild(inputUsuario);
  formulario.appendChild(etiquetaClave);
  formulario.appendChild(inputClave);
  formulario.appendChild(botonEnviar);
  formulario.appendChild(bannerError);
  seccion.appendChild(formulario);
  contenedor.appendChild(seccion);

  function mostrarError(mensaje: string): void {
    bannerError.textContent = mensaje;
    bannerError.hidden = false;
  }

  function ocultarError(): void {
    bannerError.hidden = true;
    bannerError.textContent = '';
  }

  function establecerEnviando(enviando: boolean): void {
    botonEnviar.disabled = enviando;
    inputUsuario.disabled = enviando;
    inputClave.disabled = enviando;
    botonEnviar.textContent = enviando ? 'Iniciando sesión…' : 'Iniciar sesión';
    botonEnviar.setAttribute('aria-busy', enviando ? 'true' : 'false');
  }

  formulario.addEventListener('submit', (evento) => {
    evento.preventDefault();
    ocultarError();
    establecerEnviando(true);

    void clienteAdministrativo
      .iniciarSesion(inputUsuario.value, inputClave.value)
      .then((resultado) => {
        establecerEnviando(false);
        const interpretado = interpretarResultadoLogin(resultado);
        if (interpretado.exito) {
          opciones.onExito(interpretado.sesion);
        } else {
          mostrarError(interpretado.mensaje);
        }
      })
      .catch(() => {
        // Requirement 6.7: nunca deja el envío deshabilitado
        // indefinidamente ante un fallo inesperado de la propia promesa.
        establecerEnviando(false);
        mostrarError('Usuario o clave incorrectos. Verifica tus credenciales e inténtalo de nuevo.');
      });
  });
}
