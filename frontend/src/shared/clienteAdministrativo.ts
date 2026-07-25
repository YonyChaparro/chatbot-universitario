/**
 * ClienteAdministrativo (Tarea 2.3).
 *
 * design.md, "Components and Interfaces": todo acceso del Panel_Administrativo
 * al Backend_Administrativo pasa por esta capa de adaptador única. Ningún
 * contrato de Backend_Administrativo es real todavía (Requirement 18,
 * Supuestos #1-#7 de requirements.md): cada operación opera exclusivamente
 * contra un mock configurable con los cinco modos requeridos por la Tarea
 * 2.3 (éxito, error de red, timeout, error de código de backend, no
 * autorizado/401).
 *
 * Deliberadamente NO se implementa ninguna operación de mutación hacia
 * Pinecone ni hacia Sync_State: solo existen `consultarPinecone` y
 * `consultarSyncState`, ambas de solo lectura (Requirement 13.4, 14.6).
 *
 * La URL/config real vive en un único punto de ajuste
 * (`configuracionClientes.ts`), usando exclusivamente `https://`
 * (Requirement 17.4).
 */

import type {
  ApiKeyGemini,
  InfoPinecone,
  RegistroSyncState,
  SesionAdministrativa,
  UsuarioAdministrativo,
} from './models';
import type { ErrorCrudoCliente } from './clasificadorErrores';
import { URL_BASE_BACKEND_ADMINISTRATIVO } from './configuracionClientes';

/** Modos de mock configurables, compartidos por todas las operaciones. */
export type ModoMockAdministrativo =
  | 'exito'
  | 'error-red'
  | 'timeout'
  | 'error-codigo-backend'
  | 'no-autorizado';

export type ResultadoAdministrativo<T> =
  | { ok: true; datos: T }
  | { ok: false; error: ErrorCrudoCliente };

/** Nombre de cada operación administrativa mockeable, para configurar su modo individualmente. */
export type OperacionAdministrativa =
  | 'iniciarSesion'
  | 'listarApiKeysGemini'
  | 'agregarApiKeyGemini'
  | 'revelarApiKeyGemini'
  | 'eliminarApiKeyGemini'
  | 'consultarPinecone'
  | 'consultarSyncState';

function resolverMock<T>(modo: ModoMockAdministrativo, construirExito: () => T): ResultadoAdministrativo<T> {
  switch (modo) {
    case 'exito':
      return { ok: true, datos: construirExito() };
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
    case 'no-autorizado':
      return {
        ok: false,
        error: { categoria: 'no-autorizado', detalleTecnico: 'HTTP 401 (simulado)' },
      };
  }
}

/**
 * ClienteAdministrativo — único punto de acceso al Backend_Administrativo
 * desde la UI del Panel_Administrativo.
 */
export class ClienteAdministrativo {
  private modos: Record<OperacionAdministrativa, ModoMockAdministrativo> = {
    iniciarSesion: 'exito',
    listarApiKeysGemini: 'exito',
    agregarApiKeyGemini: 'exito',
    revelarApiKeyGemini: 'exito',
    eliminarApiKeyGemini: 'exito',
    consultarPinecone: 'exito',
    consultarSyncState: 'exito',
  };

  /** Cambia el modo de mock usado por las siguientes llamadas a `operacion`. */
  configurarModoMock(operacion: OperacionAdministrativa, modo: ModoMockAdministrativo): void {
    this.modos[operacion] = modo;
  }

  async iniciarSesion(
    usuario: string,
    clave: string,
  ): Promise<ResultadoAdministrativo<SesionAdministrativa>> {
    void URL_BASE_BACKEND_ADMINISTRATIVO;
    void clave;
    const ahora = Date.now();
    return resolverMock(this.modos.iniciarSesion, () => ({
      usuario: usuario as UsuarioAdministrativo,
      credencialDeSesion: 'credencial-simulada',
      inicioSesion: ahora,
      expiraEn: ahora + 3 * 60 * 60 * 1000,
    }));
  }

  async listarApiKeysGemini(): Promise<ResultadoAdministrativo<ApiKeyGemini[]>> {
    return resolverMock(this.modos.listarApiKeysGemini, () => []);
  }

  async agregarApiKeyGemini(
    valor: string,
    nombre?: string,
  ): Promise<ResultadoAdministrativo<ApiKeyGemini>> {
    void valor;
    return resolverMock(this.modos.agregarApiKeyGemini, () => ({
      id: 'key-simulada',
      nombre: nombre ?? 'gemini-api-key',
      estado: 'activa',
      posicionEnCadena: 1,
      valorEnmascarado: '****',
    }));
  }

  async revelarApiKeyGemini(id: string): Promise<ResultadoAdministrativo<string>> {
    void id;
    return resolverMock(this.modos.revelarApiKeyGemini, () => 'valor-completo-simulado');
  }

  async eliminarApiKeyGemini(id: string): Promise<ResultadoAdministrativo<void>> {
    void id;
    return resolverMock(this.modos.eliminarApiKeyGemini, () => undefined);
  }

  /** Solo lectura (Requirement 13.4): no existe ninguna operación de mutación equivalente. */
  async consultarPinecone(): Promise<ResultadoAdministrativo<InfoPinecone>> {
    return resolverMock(this.modos.consultarPinecone, () => ({}));
  }

  /** Solo lectura (Requirement 14.6): no existe ninguna operación de mutación equivalente. */
  async consultarSyncState(): Promise<ResultadoAdministrativo<RegistroSyncState[]>> {
    return resolverMock(this.modos.consultarSyncState, () => []);
  }
}
