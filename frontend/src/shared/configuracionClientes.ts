/**
 * Punto único de ajuste para la URL/config de ClienteRAG y ClienteAdministrativo
 * (Tarea 2.1, 2.3 — design.md "Components and Interfaces": "todo acceso a datos
 * externos pasa por una capa de adaptador/cliente HTTP ... Ningún componente de
 * UI construye URLs, encabezados de autenticación ni cuerpos de solicitud
 * directamente").
 *
 * Ningún contrato de Backend_RAG ni de Backend_Administrativo es real todavía
 * (Requirement 18; Supuestos #1-#8 de requirements.md): son placeholders con
 * el único propósito de satisfacer el Requirement 17.4 (HTTPS exclusivo) hasta
 * que el equipo de backend confirme el contrato definitivo. Cuando eso ocurra,
 * este es el único archivo que debe modificarse.
 */

/** URL base placeholder del Backend_RAG. Contrato pendiente de confirmación. */
export const URL_BASE_BACKEND_RAG =
  'https://backend-rag.pendiente-de-confirmacion.example/api';

/** URL base placeholder del Backend_Administrativo. Contrato pendiente de confirmación. */
export const URL_BASE_BACKEND_ADMINISTRATIVO =
  'https://backend-administrativo.pendiente-de-confirmacion.example/api';

/** Tiempo de espera por defecto (ms) antes de considerar una solicitud como timeout. */
export const TIMEOUT_MS_POR_DEFECTO = 10_000;
