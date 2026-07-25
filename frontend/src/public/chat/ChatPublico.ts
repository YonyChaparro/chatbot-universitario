/**
 * Chat_Publico (Tarea 4).
 *
 * design.md, "Chat_Publico": permite a cualquier visitante enviar preguntas
 * al `Backend_RAG` y visualizar el ciclo de vida completo de cada pregunta
 * (enviado → cargando → {respondido | error}, con reintento y descarte de
 * error). Requirement 1.2: no requiere ninguna `Sesion_Administrativa` ni
 * verificación de autenticación.
 *
 * Este módulo es una capa delgada de renderizado DOM sobre la máquina de
 * estados pura de `maquinaEstadosChat.ts` (Tarea 4.5, Property 2): toda
 * transición de estado se calcula con `reducirEstadoChat`, nunca
 * directamente aquí.
 *
 * Importante: este módulo (y todo lo que importa) vive bajo `src/public/**`
 * y NO debe importar nada de `src/admin/**` (Requirement 1.4).
 */

import { ClienteRAG } from '../../shared/clienteRag';
import { clasificarError } from '../../shared/clasificadorErrores';
import type { FuenteRespuesta, MensajeChat } from '../../shared/models';
import {
  crearEstadoInicialChat,
  envioHabilitado,
  obtenerTextoPreguntaOriginal,
  puedeEnviarPregunta,
  reducirEstadoChat,
  type EstadoChat,
} from './maquinaEstadosChat';

let contadorIds = 0;

/** Generador de ids locales de `MensajeChat`, nunca depende del backend. */
function generarId(prefijo: string): string {
  contadorIds += 1;
  return `${prefijo}-${Date.now()}-${contadorIds}`;
}

/**
 * Renderiza el Chat_Publico completo dentro de `contenedor`. No requiere
 * ninguna `Sesion_Administrativa` ni verificación de autenticación.
 *
 * `clienteRag` es inyectable para pruebas; por defecto usa una instancia
 * real de `ClienteRAG` (contra el mock configurable de la Tarea 2.1).
 */
export function renderChatPublico(
  contenedor: HTMLElement,
  clienteRag: ClienteRAG = new ClienteRAG(),
): void {
  contenedor.innerHTML = '';

  let estado: EstadoChat = crearEstadoInicialChat();

  const seccion = document.createElement('section');
  seccion.setAttribute('aria-label', 'Chat con el asistente RAG');
  seccion.className = 'chat-publico';

  const titulo = document.createElement('h1');
  titulo.textContent = 'Asistente RAG - Universidad Nacional de Colombia';
  seccion.appendChild(titulo);

  // Área de mensajes: role="log" + aria-live="polite" para que lectores de
  // pantalla anuncien mensajes nuevos y errores sin interrumpir al usuario.
  const areaMensajes = document.createElement('div');
  areaMensajes.className = 'chat-publico__mensajes';
  areaMensajes.setAttribute('role', 'log');
  areaMensajes.setAttribute('aria-live', 'polite');
  areaMensajes.setAttribute('aria-label', 'Mensajes del chat');
  areaMensajes.setAttribute('data-testid', 'chat-mensajes');
  seccion.appendChild(areaMensajes);

  const formulario = document.createElement('form');
  formulario.className = 'chat-publico__formulario';
  formulario.setAttribute('aria-label', 'Enviar pregunta al asistente');

  const etiquetaInput = document.createElement('label');
  etiquetaInput.textContent = 'Escribe tu pregunta';
  etiquetaInput.htmlFor = 'chat-publico-input';
  etiquetaInput.className = 'chat-publico__etiqueta-input';

  const input = document.createElement('textarea');
  input.id = 'chat-publico-input';
  input.className = 'chat-publico__input';
  input.setAttribute('aria-label', 'Escribe tu pregunta');
  input.setAttribute('data-testid', 'chat-input');
  input.rows = 2;

  const botonEnviar = document.createElement('button');
  botonEnviar.type = 'submit';
  botonEnviar.textContent = 'Enviar';
  botonEnviar.setAttribute('aria-label', 'Enviar pregunta');
  botonEnviar.setAttribute('data-testid', 'chat-enviar');

  formulario.appendChild(etiquetaInput);
  formulario.appendChild(input);
  formulario.appendChild(botonEnviar);
  seccion.appendChild(formulario);
  contenedor.appendChild(seccion);

  /**
   * Recalcula si el control de envío debe estar deshabilitado: además de
   * `envioHabilitado(estado)` (Property 2), la pregunta actual del input
   * debe ser válida (Requirement 2.3, Property 4).
   */
  function actualizarControlEnvio(): void {
    botonEnviar.disabled = !envioHabilitado(estado) || !puedeEnviarPregunta(input.value);
  }

  /** Renderiza un único `MensajeChat` como nodo DOM. */
  function renderizarMensaje(mensaje: MensajeChat): HTMLElement {
    const nodo = document.createElement('div');
    nodo.className = `chat-publico__mensaje chat-publico__mensaje--${mensaje.autor} chat-publico__mensaje--${mensaje.estado}`;
    nodo.setAttribute('data-message-id', mensaje.id);
    nodo.setAttribute('data-autor', mensaje.autor);
    nodo.setAttribute('data-estado', mensaje.estado);

    if (mensaje.estado === 'cargando') {
      nodo.setAttribute('role', 'status');
      nodo.setAttribute('aria-label', 'Cargando respuesta del asistente');
      const indicador = document.createElement('span');
      indicador.textContent = 'El asistente está escribiendo...';
      nodo.appendChild(indicador);
      return nodo;
    }

    if (mensaje.estado === 'error') {
      nodo.setAttribute('role', 'alert');

      const textoError = document.createElement('p');
      textoError.textContent = mensaje.mensajeError ?? '';
      textoError.setAttribute('data-testid', 'chat-mensaje-error');
      nodo.appendChild(textoError);

      const botonReintentar = document.createElement('button');
      botonReintentar.type = 'button';
      botonReintentar.textContent = 'Reintentar';
      botonReintentar.setAttribute('aria-label', 'Reintentar pregunta');
      botonReintentar.setAttribute('data-testid', 'chat-reintentar');
      botonReintentar.addEventListener('click', () => manejarReintento(mensaje.id));

      const botonDescartar = document.createElement('button');
      botonDescartar.type = 'button';
      botonDescartar.textContent = 'Descartar';
      botonDescartar.setAttribute('aria-label', 'Descartar mensaje de error');
      botonDescartar.setAttribute('data-testid', 'chat-descartar');
      botonDescartar.addEventListener('click', () => manejarDescarte(mensaje.id));

      nodo.appendChild(botonReintentar);
      nodo.appendChild(botonDescartar);
      return nodo;
    }

    // "enviado" (visitante) o "respondido" (asistente): mostrar el texto.
    const textoMensaje = document.createElement('p');
    textoMensaje.textContent = mensaje.texto;
    nodo.appendChild(textoMensaje);

    if (mensaje.autor === 'asistente' && mensaje.estado === 'respondido') {
      renderizarFuentes(nodo, mensaje.fuentes);
    }

    return nodo;
  }

  /**
   * Renderiza la lista de fuentes si están presentes (Requirement 4.2); si
   * no lo están, no agrega nada (Requirement 4.3: nunca inventar fuentes).
   */
  function renderizarFuentes(nodo: HTMLElement, fuentes: FuenteRespuesta[] | undefined): void {
    if (fuentes === undefined || fuentes.length === 0) {
      return;
    }

    const listaFuentes = document.createElement('ul');
    listaFuentes.className = 'chat-publico__fuentes';
    listaFuentes.setAttribute('data-testid', 'chat-fuentes');

    for (const fuente of fuentes) {
      const item = document.createElement('li');
      item.textContent = fuente.detalle
        ? `${fuente.etiqueta} — ${fuente.detalle}`
        : fuente.etiqueta;
      listaFuentes.appendChild(item);
    }

    nodo.appendChild(listaFuentes);
  }

  /** Vuelve a pintar el área de mensajes completa y aplica auto-scroll. */
  function render(): void {
    areaMensajes.innerHTML = '';
    for (const mensaje of estado.mensajes) {
      areaMensajes.appendChild(renderizarMensaje(mensaje));
    }
    // Requirement 4.4: desplazar automáticamente el área de mensajes para
    // mostrar el mensaje más reciente al recibir cualquier respuesta nueva.
    areaMensajes.scrollTop = areaMensajes.scrollHeight;
    actualizarControlEnvio();
  }

  /** Ejecuta una pregunta (envío inicial o reintento) contra `clienteRag`. */
  async function ejecutarPregunta(texto: string, idAsistente: string): Promise<void> {
    try {
      const respuesta = await clienteRag.preguntar(texto);
      if (respuesta.ok) {
        estado = reducirEstadoChat(
          estado,
          respuesta.fuentes !== undefined
            ? { tipo: 'exito', idAsistente, texto: respuesta.texto, fuentes: respuesta.fuentes }
            : { tipo: 'exito', idAsistente, texto: respuesta.texto },
        );
      } else {
        estado = reducirEstadoChat(estado, {
          tipo: 'error',
          idAsistente,
          mensajeError: clasificarError(respuesta.error),
        });
      }
    } catch {
      // Requirement 4.6: un fallo en la propia visualización/solicitud de
      // la respuesta nunca deja el envío deshabilitado indefinidamente.
      estado = reducirEstadoChat(estado, {
        tipo: 'error',
        idAsistente,
        mensajeError: clasificarError({ categoria: 'interno-no-cubierto' }),
      });
    }
    render();
  }

  function manejarEnvio(): void {
    const texto = input.value;
    // Requirement 2.3, 3.5, Property 4: rechazar sin contactar a ClienteRAG
    // ni modificar el área de mensajes cuando el texto es vacío/solo
    // espacios, o mientras el envío global está deshabilitado.
    if (!puedeEnviarPregunta(texto) || !envioHabilitado(estado)) {
      return;
    }

    const idVisitante = generarId('visitante');
    const idAsistente = generarId('asistente');

    estado = reducirEstadoChat(estado, { tipo: 'enviar', texto, idVisitante, idAsistente });
    input.value = '';
    render();

    void ejecutarPregunta(texto, idAsistente);
  }

  function manejarReintento(idAsistente: string): void {
    const textoOriginal = obtenerTextoPreguntaOriginal(estado, idAsistente);
    if (textoOriginal === undefined) {
      return;
    }

    estado = reducirEstadoChat(estado, { tipo: 'reintentar', idAsistente });
    render();

    // Requirement 5.4, Property 6: reenvía exactamente el texto original,
    // sin alteración, truncamiento ni concatenación adicional.
    void ejecutarPregunta(textoOriginal, idAsistente);
  }

  function manejarDescarte(idAsistente: string): void {
    estado = reducirEstadoChat(estado, { tipo: 'descartarError', idAsistente });
    render();
  }

  formulario.addEventListener('submit', (evento) => {
    evento.preventDefault();
    manejarEnvio();
  });

  input.addEventListener('input', () => {
    actualizarControlEnvio();
  });

  render();
}
