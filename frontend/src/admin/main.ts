/**
 * Punto de entrada de la App Administrativa ( /admin/* ).
 *
 * Este bundle es completamente independiente del punto de entrada público
 * (src/public/main.ts). Puede importar libremente de src/shared/**.
 */
import { montarAppAdministrativa } from './router';

const contenedor = document.getElementById('app');

if (contenedor) {
  montarAppAdministrativa(contenedor);
}
