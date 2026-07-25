/**
 * ClienteRAG (Tarea 2.1).
 *
 * design.md, "Chat_Publico" / "Interfaz de datos consumida —
 * ClienteRAG.preguntar(texto)": envía la pregunta del visitante como texto
 * plano, sin selector de fuentes ni filtros adicionales, y espera recibir el
 * texto de la respuesta del asistente y, opcionalmente, una lista de
 * fuentes. Contrato: pendiente de confirmación (Supuesto #8 de
 * requirements.md).
 *
 * Como el contrato real de Backend_RAG no existe todavía, esta capa opera
 * exclusivamente contra un mock configurable con los modos requeridos por
 * la Tarea 2.1: éxito con fuentes, éxito sin fuentes, error de red, timeout
 * y error de código de backend. La URL/config del backend real vive en un
 * único punto de ajuste (`configuracionClientes.ts`), usando exclusivamente
 * `https://` (Requirement 17.4), para que el día que se confirme el
 * contrato solo haya que tocar este archivo.
 */

import type { FuenteRespuesta } from './models';
import type { ErrorCrudoCliente } from './clasificadorErrores';
import { URL_BASE_BACKEND_RAG } from './configuracionClientes';

/**
 * Forma de la solicitud enviada (conceptualmente) al Backend_RAG.
 *
 * Property 3 (design.md): esta solicitud nunca debe incluir un campo de
 * selector de fuente ni de filtro RAG, sin importar el contenido del texto.
 * Se modela con un tipo cerrado (un único campo `pregunta`) precisamente
 * para que sea imposible, a nivel de tipos, agregar un selector de fuentes
 * o un filtro sin tocar deliberadamente este archivo.
 */
export interface SolicitudPreguntaRAG {
  pregunta: string;
}

/**
 * Construye la solicitud que ClienteRAG.preguntar enviaría al Backend_RAG.
 * Función pura, expuesta para poder verificar la Property 3 sin depender
 * de la capa de transporte simulada.
 */
export function construirSolicitudPreguntaRAG(texto: string): SolicitudPreguntaRAG {
  return { pregunta: texto };
}

/** Modos de mock configurables para ClienteRAG.preguntar (Tarea 2.1). */
export type ModoMockRAG =
  | 'exito-con-fuentes'
  | 'exito-sin-fuentes'
  | 'error-red'
  | 'timeout'
  | 'error-codigo-backend';

export interface RespuestaRAGExitosa {
  ok: true;
  texto: string;
  fuentes?: FuenteRespuesta[];
}

export interface RespuestaRAGError {
  ok: false;
  error: ErrorCrudoCliente;
}

export type RespuestaRAG = RespuestaRAGExitosa | RespuestaRAGError;

/**
 * ClienteRAG — único punto de acceso al Backend_RAG desde la UI. Ningún
 * componente construye la solicitud ni interpreta el resultado crudo
 * directamente (design.md, "Components and Interfaces").
 */
export class ClienteRAG {
  constructor(private modoMock: ModoMockRAG = 'exito-sin-fuentes') {}

  /** Cambia el modo de mock usado por las siguientes llamadas a `preguntar`. */
  configurarModoMock(modo: ModoMockRAG): void {
    this.modoMock = modo;
  }

  /**
   * Envía `texto` al Backend_RAG (mock configurable) y retorna el
   * resultado. Nunca lanza: cualquier fallo se representa como
   * `{ ok: false, error }` para que el llamador lo traduzca vía
   * `clasificarError`.
   */
  async preguntar(texto: string): Promise<RespuestaRAG> {
    // Único punto donde se construye la solicitud: nunca incluye selector
    // de fuentes ni filtros (Property 3). `URL_BASE_BACKEND_RAG` es el
    // único punto de ajuste de configuración de red (Requirement 17.4).
    const solicitud = construirSolicitudPreguntaRAG(texto);
    void URL_BASE_BACKEND_RAG;
    void solicitud;

    switch (this.modoMock) {
      case 'exito-con-fuentes':
        return {
          ok: true,
          texto: `Respuesta simulada a: ${texto}`,
          fuentes: [{ etiqueta: 'Fuente simulada (mock)' }],
        };
      case 'exito-sin-fuentes':
        return { ok: true, texto: `Respuesta simulada a: ${texto}` };
      case 'error-red':
        return {
          ok: false,
          error: { categoria: 'red-o-timeout', detalleTecnico: 'Fallo de red (simulado)' },
        };
      case 'timeout':
        return {
          ok: false,
          error: { categoria: 'red-o-timeout', detalleTecnico: 'Tiempo de espera agotado (simulado)' },
        };
      case 'error-codigo-backend':
        return {
          ok: false,
          error: { categoria: 'codigo-backend', detalleTecnico: 'HTTP 500 (simulado)' },
        };
    }
  }
}
