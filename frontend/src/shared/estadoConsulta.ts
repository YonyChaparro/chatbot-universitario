/**
 * Estado compartido de ciclo cargando|listo|error con control de reintento
 * (Tarea 2.6).
 *
 * design.md, "Dashboard_Administrativo": "tres subestados independientes
 * (resumenKeys, resumenPinecone, resumenSync), cada uno con su propio ciclo
 * cargando | listo | error". Este mismo patrón se reutiliza en el listado de
 * API_Keys_Gemini (Requirement 9.5, 9.6, 9.7), en Panel_Pinecone
 * (Requirement 13.5, 13.6) y en Panel_Sync_State.
 *
 * `crearEstadoConsulta` es la factory reutilizable: envuelve cualquier
 * solicitud administrativa de listado/consulta y expone exactamente uno de
 * los tres estados en todo momento, nunca un estado indefinido, y siempre
 * que el estado sea "error" expone también un mensaje curado y un control
 * de reintento (`reintentar`, alias de `ejecutar`) — Property 12.
 */

import { clasificarError } from './clasificadorErrores';
import type { ResultadoAdministrativo } from './clienteAdministrativo';

export type CicloConsulta = 'cargando' | 'listo' | 'error';

export interface EstadoConsulta<T> {
  ciclo: CicloConsulta;
  /** Solo poblado cuando `ciclo === 'listo'`. */
  datos?: T;
  /**
   * Mensaje curado (nunca el detalle técnico crudo, Requirement 5.2). Solo
   * poblado cuando `ciclo === 'error'`; el control de reintento siempre
   * está disponible en ese caso vía `reintentar()`.
   */
  mensajeError?: string;
}

export interface ControladorEstadoConsulta<T> {
  /** Estado actual, siempre exactamente uno de los tres definidos. */
  obtenerEstado(): EstadoConsulta<T>;
  /** Se invoca con cada transición de estado. Retorna una función para desuscribirse. */
  suscribir(oyente: (estado: EstadoConsulta<T>) => void): () => void;
  /** Dispara la solicitud subyacente, transicionando a 'cargando' y luego a 'listo'/'error'. */
  ejecutar(): Promise<void>;
  /** Alias semántico de `ejecutar`, expuesto como el control de reintento tras un error. */
  reintentar(): Promise<void>;
}

/**
 * Crea un controlador de estado `cargando | listo | error` en torno a
 * `solicitar`, que representa cualquier operación de listado/consulta de
 * `ClienteAdministrativo` (o `ClienteRAG`).
 */
export function crearEstadoConsulta<T>(
  solicitar: () => Promise<ResultadoAdministrativo<T>>,
): ControladorEstadoConsulta<T> {
  let estadoActual: EstadoConsulta<T> = { ciclo: 'cargando' };
  const oyentes = new Set<(estado: EstadoConsulta<T>) => void>();

  function actualizar(nuevoEstado: EstadoConsulta<T>): void {
    estadoActual = nuevoEstado;
    for (const oyente of oyentes) {
      oyente(estadoActual);
    }
  }

  async function ejecutar(): Promise<void> {
    actualizar({ ciclo: 'cargando' });

    let resultado: ResultadoAdministrativo<T>;
    try {
      resultado = await solicitar();
    } catch {
      // Error interno del cliente no cubierto por los casos de red/backend
      // (Requirement 9.7): igualmente transiciona a 'error', nunca deja el
      // estado en 'cargando' de forma indefinida ni propaga la excepción.
      actualizar({
        ciclo: 'error',
        mensajeError: clasificarError({ categoria: 'interno-no-cubierto' }),
      });
      return;
    }

    if (resultado.ok) {
      actualizar({ ciclo: 'listo', datos: resultado.datos });
    } else {
      actualizar({ ciclo: 'error', mensajeError: clasificarError(resultado.error) });
    }
  }

  return {
    obtenerEstado: () => estadoActual,
    suscribir: (oyente) => {
      oyentes.add(oyente);
      return () => oyentes.delete(oyente);
    },
    ejecutar,
    reintentar: ejecutar,
  };
}
