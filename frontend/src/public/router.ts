/**
 * Enrutamiento base de la App Pública (Tarea 1.3).
 *
 * design.md, "Enrutamiento": la ruta raíz `/` monta el Chat_Publico sin
 * ninguna autenticación (Requirement 1.2). La App Pública no conoce ni
 * referencia ninguna ruta del Panel_Administrativo (`/admin/*`): esa app
 * vive en un bundle/punto de entrada completamente separado
 * (ver admin/index.html + src/admin/main.ts).
 *
 * Este módulo, y todo lo que importa transitivamente, NUNCA debe importar
 * nada de `src/admin/**` (Requirement 1.4).
 */

import { renderChatPublico } from './chat/ChatPublico';

/**
 * Monta la App Pública dentro de `contenedor` según la ruta actual.
 *
 * Por ahora la App Pública solo conoce una ruta (`/`, y cualquier otra ruta
 * dentro de este bundle se trata también como el Chat_Publico, ya que este
 * punto de entrada nunca sirve contenido administrativo).
 */
export function montarAppPublica(contenedor: HTMLElement): void {
  renderChatPublico(contenedor);
}
