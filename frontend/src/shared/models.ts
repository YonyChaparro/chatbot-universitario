/**
 * Modelos de datos compartidos del Frontend_Estatico.
 *
 * Reflejan exactamente la sección "Data Models" de design.md.
 * Todos los campos marcados como opcionales lo son porque su disponibilidad
 * depende de un contrato de Backend_Administrativo o Backend_RAG aún no
 * confirmado (ver "Supuestos y Preguntas Bloqueantes" de requirements.md).
 *
 * Ningún campo aquí definido debe inferirse ni completarse artificialmente:
 * cuando un dato esperado no está presente en la respuesta del backend, el
 * frontend lo representa explícitamente como "No disponible" en la UI en
 * lugar de omitirlo silenciosamente (Requirement 13.3, 14.5).
 */

// ---------------------------------------------------------------------------
// MensajeChat (Chat_Publico)
// ---------------------------------------------------------------------------

/** Autor de un MensajeChat dentro del área de mensajes del Chat_Publico. */
export type AutorMensajeChat = 'visitante' | 'asistente';

/** Ciclo de vida de un MensajeChat. */
export type EstadoMensajeChat = 'enviado' | 'cargando' | 'respondido' | 'error';

/**
 * Referencia de fuente asociada a una respuesta del Backend_RAG.
 * Forma exacta pendiente de confirmación (Supuesto #8 de requirements.md);
 * se modela como un registro abierto de metadatos con al menos un campo
 * de texto identificable, para no inventar una forma más específica que
 * el contrato real aún no confirma.
 */
export interface FuenteRespuesta {
  /** Texto identificable de la fuente (título, nombre de documento, etc.). */
  etiqueta: string;
  /** Metadatos adicionales opcionales, forma exacta pendiente de confirmación. */
  detalle?: string;
}

/**
 * MensajeChat:
 *   id: identificador local (generado en el frontend, no depende del backend)
 *   autor: "visitante" | "asistente"
 *   texto: string
 *   estado: "enviado" | "cargando" | "respondido" | "error"
 *   fuentes: lista opcional de referencias (solo presente si el Backend_RAG las incluyó)
 *   mensajeError: string opcional (mensaje curado, nunca el detalle técnico crudo)
 */
export interface MensajeChat {
  id: string;
  autor: AutorMensajeChat;
  texto: string;
  estado: EstadoMensajeChat;
  fuentes?: FuenteRespuesta[];
  mensajeError?: string;
}

// ---------------------------------------------------------------------------
// SesionAdministrativa (en memoria únicamente, nunca persistida)
// ---------------------------------------------------------------------------

/** Usuarios administrativos aprobados para esta versión. */
export type UsuarioAdministrativo = 'yony-dev' | 'camilo-dev';

/**
 * SesionAdministrativa (en memoria, no persistida):
 *   usuario: "yony-dev" | "camilo-dev"
 *   credencialDeSesion: valor opaco recibido del Backend_Administrativo tras login
 *     (forma exacta pendiente de confirmación)
 *   inicioSesion: instante local en que se registró el login exitoso
 *   expiraEn: inicioSesion + 3 horas (calculado localmente como respaldo; si el
 *     Backend_Administrativo retorna un instante de expiración explícito, se usa
 *     ese valor con preferencia sobre el cálculo local, sujeto a confirmación del
 *     contrato de login)
 *
 * No persiste en localStorage, sessionStorage ni cookies. No tiene
 * representación serializada fuera de la memoria del proceso de la aplicación.
 */
export interface SesionAdministrativa {
  usuario: UsuarioAdministrativo;
  credencialDeSesion: string;
  inicioSesion: number;
  expiraEn: number;
}

// ---------------------------------------------------------------------------
// ApiKeyGemini (GestionApiKeysGemini)
// ---------------------------------------------------------------------------

/**
 * Estado de una ApiKeyGemini dentro de la Cadena_Fallback.
 * Vocabulario exacto pendiente de confirmación; se asume que el backend
 * calcula este valor, no el frontend.
 */
export type EstadoApiKeyGemini = 'activa' | 'inactiva' | 'fallback';

/**
 * ApiKeyGemini:
 *   id: identificador (forma exacta pendiente de confirmación)
 *   nombre: string (asignado por el usuario o automáticamente por el backend)
 *   estado: "activa" | "inactiva" | "fallback"
 *   posicionEnCadena: número entero que indica el orden relativo dentro de la Cadena_Fallback
 *   valorEnmascarado: representación parcial/enmascarada mostrada por defecto
 *   valorCompleto: string opcional — solo se puebla en memoria tras una acción
 *     explícita de revelar exitosa; nunca se incluye en el estado inicial ni se persiste
 *   esUltimaKeyActiva: boolean opcional — se asume que el backend indica esta condición
 */
export interface ApiKeyGemini {
  id: string;
  nombre: string;
  estado: EstadoApiKeyGemini;
  posicionEnCadena: number;
  valorEnmascarado: string;
  valorCompleto?: string;
  esUltimaKeyActiva?: boolean;
}

// ---------------------------------------------------------------------------
// InfoPinecone (Panel_Pinecone)
// ---------------------------------------------------------------------------

/**
 * InfoPinecone:
 *   estadoConexion, nombreIndice, host, dimensiones, metrica,
 *   cantidadVectoresAproximada, namespaces, camposMetadataDetectados,
 *   fechaUltimaConsultaExitosa, fechaUltimoIntento, mensajeError.
 *
 * Ninguno de estos campos se calcula ni se infiere en el frontend; cada campo
 * ausente en la respuesta del Backend_Administrativo se muestra individualmente
 * como "No disponible" (Requirement 13.3). `host` nunca incluye la API key de
 * Pinecone.
 */
export interface InfoPinecone {
  estadoConexion?: string;
  nombreIndice?: string;
  host?: string;
  dimensiones?: number;
  metrica?: string;
  cantidadVectoresAproximada?: number;
  namespaces?: string[];
  camposMetadataDetectados?: string[];
  fechaUltimaConsultaExitosa?: number;
  /** Se puebla también en caso de fallo. */
  fechaUltimoIntento?: number;
  /** Solo presente si la última consulta falló. */
  mensajeError?: string;
}

// ---------------------------------------------------------------------------
// RegistroSyncState (Panel_Sync_State)
// ---------------------------------------------------------------------------

/**
 * Clasificación total del estado derivado de una fuente de Sync_State.
 * Cualquier valor crudo no reconocido por el frontend se clasifica como
 * "no-disponible" en lugar de asumirse como uno de los cuatro estados
 * confirmados por el backend (Requirement 14.3).
 */
export type EstadoDerivadoSync =
  | 'correcto'
  | 'pendiente'
  | 'nunca-ejecutado'
  | 'error'
  | 'no-disponible';

/**
 * RegistroSyncState:
 *   fuente: string
 *   fechaUltimaSincronizacion: instante opcional
 *   totalProcesado: número opcional
 *   ultimoIdProcesado: string opcional
 *   estadoDerivado: "correcto" | "pendiente" | "nunca-ejecutado" | "error" | "no-disponible"
 *   mensajeError: string opcional (presente solo cuando estadoDerivado es "error")
 *
 * Ninguno de estos registros se deriva de la tabla `unal-chatbot-documents`.
 */
export interface RegistroSyncState {
  fuente: string;
  fechaUltimaSincronizacion?: number;
  totalProcesado?: number;
  ultimoIdProcesado?: string;
  estadoDerivado: EstadoDerivadoSync;
  mensajeError?: string;
}
