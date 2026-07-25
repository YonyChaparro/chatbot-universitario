/**
 * Punto de entrada de la App Pública ( / ).
 *
 * Requirement 1.4: este archivo, y todo lo que importa transitivamente,
 * NUNCA debe importar nada de `src/admin/**`.
 */
import { montarAppPublica } from './router';

const contenedor = document.getElementById('app');

if (contenedor) {
  montarAppPublica(contenedor);
}
