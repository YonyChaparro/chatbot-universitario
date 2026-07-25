/**
 * Clasificador de errores compartido (Tarea 2.4).
 *
 * design.md, "Error Handling": la estrategia de manejo de errores es
 * consistente entre Chat_Publico y Panel_Administrativo, con una capa común
 * de clasificación de errores implementada dentro de ClienteRAG/
 * ClienteAdministrativo. En todos los casos, el mensaje mostrado al usuario
 * es siempre uno de un CONJUNTO CERRADO de mensajes curados por categoría,
 * nunca una interpolación directa del error crudo recibido (Requirement 5.2).
 *
 * Categorías cubiertas (Requirement 5.1, 5.2, 7.4, 9.7):
 *   1. Error de red o timeout.
 *   2. Respuesta de error del backend (código de error explícito).
 *   3. No autorizado (401 o equivalente).
 *   4. Error interno del cliente no cubierto por los casos anteriores.
 */

/** Categorías cerradas de error reconocidas por el clasificador. */
export type CategoriaErrorCliente =
  | 'red-o-timeout'
  | 'codigo-backend'
  | 'no-autorizado'
  | 'interno-no-cubierto';

/**
 * Error crudo tal como puede producirse en la capa de transporte o en el
 * mock configurable de un cliente. Nunca se expone directamente al usuario:
 * solo sirve de entrada al clasificador.
 */
export interface ErrorCrudoCliente {
  categoria: CategoriaErrorCliente;
  /**
   * Detalle técnico original (mensaje de excepción, cuerpo crudo del
   * backend, stack trace, etc.). El clasificador NUNCA debe incluir este
   * valor, ni una parte de él, en el mensaje curado retornado.
   */
  detalleTecnico?: string;
}

/**
 * Conjunto cerrado y predefinido de mensajes curados. Este es el único
 * lugar donde se definen los textos mostrados al usuario ante un error;
 * ninguna otra parte del código debe construir un mensaje de error
 * distinto a partir de un detalle técnico crudo.
 */
const MENSAJES_CURADOS: Readonly<Record<CategoriaErrorCliente, string>> = Object.freeze({
  'red-o-timeout':
    'No se pudo conectar con el servidor. Verifica tu conexión e inténtalo de nuevo.',
  'codigo-backend':
    'El servidor no pudo procesar la solicitud. Inténtalo de nuevo más tarde.',
  'no-autorizado': 'Tu sesión ya no es válida. Inicia sesión nuevamente.',
  'interno-no-cubierto':
    'Ocurrió un error inesperado. Inténtalo de nuevo más tarde.',
});

/**
 * Traduce un ErrorCrudoCliente a un mensaje curado del conjunto cerrado
 * anterior, sin exponer nunca `detalleTecnico` (Requirement 5.2).
 *
 * Cualquier categoría no reconocida (por ejemplo, si en el futuro se agrega
 * una categoría nueva sin actualizar este clasificador) se trata de forma
 * segura como "interno-no-cubierto", nunca lanzando una excepción ni
 * devolviendo el detalle crudo (Requirement 9.7).
 */
export function clasificarError(errorCrudo: ErrorCrudoCliente): string {
  const mensaje = MENSAJES_CURADOS[errorCrudo.categoria];
  return mensaje ?? MENSAJES_CURADOS['interno-no-cubierto'];
}
