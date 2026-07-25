/**
 * Máquina de estados pura del Chat_Publico (Tarea 4.5).
 *
 * design.md, "Chat_Publico" / "Estado local": `MensajeChat` transiciona
 * únicamente entre "enviado" (visitante) y "cargando" → "respondido" |
 * "error" (asistente). Este módulo no toca el DOM: recibe eventos
 * (enviar, exito, error, descartarError, reintentar) y produce el nuevo
 * `EstadoChat` (lista de `MensajeChat` + si el envío global está
 * habilitado), para que `ChatPublico.ts` sea una capa delgada de
 * renderizado sobre esta lógica (Property 2, Tarea 4.6).
 *
 * Ningún evento de este módulo llama a `ClienteRAG`: eso es
 * responsabilidad exclusiva de la capa DOM, que decide qué evento producir
 * a partir del resultado de `ClienteRAG.preguntar`.
 */

import type { FuenteRespuesta, MensajeChat } from '../../shared/models';

/** Identificador fijo del mensaje introductorio mostrado en el estado inicial. */
export const ID_MENSAJE_INTRODUCTORIO = 'mensaje-introductorio';

/**
 * Texto del mensaje introductorio del asistente (Requirement 2.2): explica
 * el propósito del asistente sin requerir ninguna acción previa del
 * visitante.
 */
export const TEXTO_MENSAJE_INTRODUCTORIO =
  'Hola, soy el asistente virtual de la Universidad Nacional de Colombia. ' +
  'Escribe tu pregunta y con gusto te ayudo.';

/**
 * Estado completo del área de mensajes del Chat_Publico.
 *
 * `vinculos` y `erroresDescartados` son bookkeeping interno de este módulo
 * (no forman parte del modelo `MensajeChat` expuesto a la UI):
 * - `vinculos`: asocia el id de cada mensaje del asistente con el id del
 *   mensaje del visitante que lo originó, para poder recuperar el texto
 *   exacto de la pregunta original en un reintento (Property 6).
 * - `erroresDescartados`: ids de mensajes del asistente en estado "error"
 *   cuyo banner de error ya fue descartado explícitamente por el
 *   visitante. Requirement 5.5 exige que el envío global permanezca
 *   deshabilitado mientras el error está mostrado y solo se re-habilite
 *   tras el descarte explícito (no de forma inmediata al aparecer el
 *   error) — ver `envioHabilitado`.
 */
export interface EstadoChat {
  mensajes: MensajeChat[];
  vinculos: Record<string, string>;
  erroresDescartados: Set<string>;
}

export type EventoChat =
  | { tipo: 'enviar'; texto: string; idVisitante: string; idAsistente: string }
  | { tipo: 'exito'; idAsistente: string; texto: string; fuentes?: FuenteRespuesta[] }
  | { tipo: 'error'; idAsistente: string; mensajeError: string }
  | { tipo: 'descartarError'; idAsistente: string }
  | { tipo: 'reintentar'; idAsistente: string };

/**
 * Estado inicial del Chat_Publico (Requirement 2.1, 2.2): área de mensajes
 * con únicamente el mensaje introductorio del asistente, ya en estado
 * "respondido" (no requiere ninguna acción previa del visitante).
 */
export function crearEstadoInicialChat(): EstadoChat {
  return {
    mensajes: [
      {
        id: ID_MENSAJE_INTRODUCTORIO,
        autor: 'asistente',
        texto: TEXTO_MENSAJE_INTRODUCTORIO,
        estado: 'respondido',
      },
    ],
    vinculos: {},
    erroresDescartados: new Set(),
  };
}

/**
 * Predicado puro de validación de entrada (Requirement 2.3, 3.5, Property 4):
 * una pregunta solo puede enviarse si, tras quitar espacios en blanco
 * (incluidas tabulaciones), queda al menos un carácter.
 */
export function puedeEnviarPregunta(texto: string): boolean {
  return texto.trim().length > 0;
}

/**
 * Control de envío global (Requirement 3.4, 4.5, 4.6, 5.5; Property 2):
 * está deshabilitado si existe al menos un mensaje del asistente en estado
 * "cargando", o si existe un mensaje en estado "error" cuyo banner de error
 * todavía no fue descartado explícitamente (Requirement 5.5: el envío no se
 * re-habilita de forma inmediata al aparecer el error, solo tras el
 * descarte o el reintento).
 */
export function envioHabilitado(estado: EstadoChat): boolean {
  return !estado.mensajes.some(
    (mensaje) =>
      mensaje.estado === 'cargando' ||
      (mensaje.estado === 'error' && !estado.erroresDescartados.has(mensaje.id)),
  );
}

/**
 * Recupera el texto exacto de la pregunta del visitante asociada al mensaje
 * del asistente `idAsistente` (típicamente uno en estado "error"), para que
 * un reintento reenvíe exactamente ese texto, sin alteración (Property 6).
 * Retorna `undefined` si no existe vínculo o el mensaje del visitante ya no
 * está presente.
 */
export function obtenerTextoPreguntaOriginal(
  estado: EstadoChat,
  idAsistente: string,
): string | undefined {
  const idVisitante = estado.vinculos[idAsistente];
  if (idVisitante === undefined) {
    return undefined;
  }
  return estado.mensajes.find((mensaje) => mensaje.id === idVisitante)?.texto;
}

/**
 * Construye la versión "respondido" de un mensaje del asistente. Se evita
 * asignar `fuentes: undefined` explícitamente (el proyecto compila con
 * `exactOptionalPropertyTypes`), por lo que la propiedad `fuentes` solo se
 * incluye cuando realmente hay fuentes.
 */
function construirMensajeRespondido(
  mensaje: MensajeChat,
  texto: string,
  fuentes: FuenteRespuesta[] | undefined,
): MensajeChat {
  const base: MensajeChat = { id: mensaje.id, autor: mensaje.autor, texto, estado: 'respondido' };
  return fuentes !== undefined ? { ...base, fuentes } : base;
}

/**
 * Construye la versión "cargando" de un mensaje del asistente, limpiando
 * cualquier `fuentes`/`mensajeError` previo (sin asignarles `undefined`
 * explícitamente).
 */
function construirMensajeCargando(mensaje: MensajeChat): MensajeChat {
  return { id: mensaje.id, autor: mensaje.autor, texto: '', estado: 'cargando' };
}

/**
 * Reductor puro de la máquina de estados del Chat_Publico. No realiza
 * ninguna llamada de red ni acceso al DOM.
 */
export function reducirEstadoChat(estado: EstadoChat, evento: EventoChat): EstadoChat {
  switch (evento.tipo) {
    case 'enviar': {
      const mensajeVisitante: MensajeChat = {
        id: evento.idVisitante,
        autor: 'visitante',
        texto: evento.texto,
        estado: 'enviado',
      };
      const mensajeAsistente: MensajeChat = {
        id: evento.idAsistente,
        autor: 'asistente',
        texto: '',
        estado: 'cargando',
      };
      return {
        ...estado,
        mensajes: [...estado.mensajes, mensajeVisitante, mensajeAsistente],
        vinculos: { ...estado.vinculos, [evento.idAsistente]: evento.idVisitante },
      };
    }

    case 'exito': {
      return {
        ...estado,
        mensajes: estado.mensajes.map((mensaje) =>
          mensaje.id === evento.idAsistente
            ? construirMensajeRespondido(mensaje, evento.texto, evento.fuentes)
            : mensaje,
        ),
      };
    }

    case 'error': {
      const erroresDescartados = new Set(estado.erroresDescartados);
      // Un error recién producido nunca empieza como "ya descartado", ni
      // siquiera si ese mismo id fue descartado en un intento anterior.
      erroresDescartados.delete(evento.idAsistente);
      return {
        ...estado,
        erroresDescartados,
        mensajes: estado.mensajes.map((mensaje) =>
          mensaje.id === evento.idAsistente
            ? { ...mensaje, estado: 'error' as const, mensajeError: evento.mensajeError }
            : mensaje,
        ),
      };
    }

    case 'descartarError': {
      // Descartar el mensaje de error no modifica la lista de mensajes:
      // solo marca su banner como descartado, lo que re-habilita el envío
      // global (Requirement 5.5) — ver `envioHabilitado`.
      const erroresDescartados = new Set(estado.erroresDescartados);
      erroresDescartados.add(evento.idAsistente);
      return { ...estado, erroresDescartados };
    }

    case 'reintentar': {
      // Reutiliza el mismo mensaje del asistente: vuelve a "cargando" para
      // repetir el ciclo carga → {respondido | error} (Requirement 5.4).
      const erroresDescartados = new Set(estado.erroresDescartados);
      erroresDescartados.delete(evento.idAsistente);
      return {
        ...estado,
        erroresDescartados,
        mensajes: estado.mensajes.map((mensaje) =>
          mensaje.id === evento.idAsistente ? construirMensajeCargando(mensaje) : mensaje,
        ),
      };
    }
  }
}
