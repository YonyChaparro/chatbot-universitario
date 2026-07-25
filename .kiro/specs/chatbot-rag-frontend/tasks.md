# Implementation Plan: chatbot-rag-frontend

## Overview

Este plan implementa el `Frontend_Estatico` (TypeScript, sin backend propio) descrito en `design.md`, en el orden: (1) setup del proyecto, (2) capa de adaptador `ClienteRAG`/`ClienteAdministrativo` con mocks configurables para los contratos "por confirmar" y utilidades compartidas, (3) `Chat_Publico`, (4) guardia de sesión y `SesionAdministrativa` en memoria, (5) `Dashboard_Administrativo`, (6) `GestionApiKeysGemini`, (7) `Panel_Pinecone`, (8) `Panel_Sync_State`, (9) responsive y accesibilidad, (10) verificación de seguridad de build.

Siguiendo la Testing Strategy de `design.md`:
- Las 22 Correctness Properties se implementan como pruebas basadas en propiedades (PBT) con `fast-check`, mínimo 100 ejecuciones por propiedad (`numRuns: 100`), cada una etiquetada con el comentario `Feature: chatbot-rag-frontend, Property {número}: {texto}`.
- Los criterios clasificados como EXAMPLE (estado inicial fijo, estructura de formularios, presencia de controles fijos) se implementan como pruebas unitarias puntuales.
- Los criterios no automatizables mediante PBT (accesibilidad 16.1–16.5, responsive 15.1–15.4, verificación de build 17.1/17.4, separación visual 1.1/1.4) se cubren con implementación de código más un checklist de verificación manual/automatizada de build, nunca con generación aleatoria de datos.
- Ningún contrato de `Backend_RAG` ni de `Backend_Administrativo` se implementa como definitivo: toda comunicación pasa por `ClienteRAG`/`ClienteAdministrativo` contra mocks configurables (éxito, error de red, timeout, error de código de backend, no autorizado/401).

## Tasks

- [ ] 1. Configurar el proyecto frontend estático (estructura, tooling, sin backend propio)
  - [ ] 1.1 Inicializar el proyecto en TypeScript con separación estricta entre App Pública y App Administrativa
    - Configurar el bundler/build (sin backend propio), el compilador TypeScript, el linter, el test runner (ej. Vitest) y `fast-check` como dependencia de PBT
    - _Requirements: 1.1, 1.4_

  - [ ] 1.2 Definir los modelos de datos e interfaces base en TypeScript
    - Implementar los tipos `MensajeChat`, `SesionAdministrativa`, `ApiKeyGemini`, `InfoPinecone`, `RegistroSyncState` según Data Models de `design.md`
    - _Requirements: 4.2, 4.3, 9.2, 9.3, 13.2, 14.2_

  - [ ] 1.3 Implementar el enrutamiento base con separación estricta entre `/` (App Pública) y `/admin/*` (App Administrativa)
    - La ruta raíz monta el `Chat_Publico` sin autenticación; las rutas `/admin/*` quedan como marcador de posición sin contenido administrativo aún (se protegerán en la Tarea 6)
    - El bundle/módulo de la App Pública no importa ni referencia ningún módulo de la App Administrativa
    - _Requirements: 1.1, 1.2, 1.4_

  - [ ]* 1.4 Escribir pruebas unitarias del enrutamiento base
    - Verificar que la ruta raíz renderiza el área pública sin exigir autenticación y que el módulo público no referencia módulos administrativos
    - _Requirements: 1.1, 1.2, 1.4_

- [ ] 2. Implementar la capa de adaptador ClienteRAG/ClienteAdministrativo y utilidades compartidas
  - [ ] 2.1 Implementar `ClienteRAG.preguntar(texto)` contra un mock configurable (éxito con fuentes, éxito sin fuentes, error de red, timeout, error de código de backend)
    - Aislar la interfaz funcional pendiente de confirmación (Supuesto #8) en un único punto de ajuste; toda URL usa `https://` exclusivamente
    - _Requirements: 3.2, 17.4_

  - [ ]* 2.2 Escribir property test para Property 3
    - **Property 3: El envío al Backend_RAG nunca incluye selector de fuentes ni filtros**
    - **Validates: Requirements 3.2**

  - [ ] 2.3 Implementar `ClienteAdministrativo` con mocks configurables (éxito, error de red, timeout, error de código de backend, no autorizado/401) para `iniciarSesion`, `listarApiKeysGemini`, `agregarApiKeyGemini`, `revelarApiKeyGemini`, `eliminarApiKeyGemini`, `consultarPinecone`, `consultarSyncState`
    - No implementar ninguna operación de mutación hacia Pinecone o Sync_State en esta capa
    - Toda URL usa `https://` exclusivamente
    - _Requirements: 6.5, 13.4, 14.6, 17.4, 18.1, 18.2, 18.3, 18.4_

  - [ ] 2.4 Implementar el clasificador de errores compartido (red/timeout, código de backend, no autorizado, error interno no cubierto) que traduce cada caso a un mensaje curado de un conjunto cerrado, sin exponer el detalle técnico crudo
    - _Requirements: 5.1, 5.2, 7.4, 9.7_

  - [ ]* 2.5 Escribir property test para Property 5
    - **Property 5: Los mensajes de error nunca exponen el detalle técnico crudo**
    - **Validates: Requirements 5.2**

  - [ ] 2.6 Implementar el hook/estado compartido de ciclo `cargando | listo | error` con control de reintento, reutilizado por las consultas administrativas de listado/consulta
    - _Requirements: 9.5, 9.6, 9.7, 13.5, 13.6_

  - [ ]* 2.7 Escribir property test para Property 12
    - **Property 12: Toda solicitud administrativa de listado/consulta produce exactamente uno de tres estados, y el estado de error siempre expone reintento**
    - **Validates: Requirements 9.5, 9.6, 9.7, 13.5, 13.6**

  - [ ] 2.8 Implementar la utilidad compartida de renderizado de campos ausentes como "No disponible" sin inferir ni completar valores
    - _Requirements: 9.2, 9.3, 13.2, 13.3, 14.2, 14.4, 14.5_

  - [ ]* 2.9 Escribir property test para Property 13
    - **Property 13: Ningún dato administrativo se infiere; los campos ausentes se muestran individualmente como "No disponible"**
    - **Validates: Requirements 9.2, 9.3, 13.2, 13.3, 14.2, 14.4, 14.5**

  - [ ]* 2.10 Escribir pruebas unitarias de los modos de mock (éxito/error de red/timeout/código de backend/401) de `ClienteRAG` y `ClienteAdministrativo`
    - _Requirements: 18.1, 18.2, 18.3, 18.4_

- [ ] 3. Checkpoint - Asegurar que todas las pruebas pasen
  - Ensure all tests pass, ask the user if questions arise.

- [ ] 4. Implementar Chat_Publico completo (estado inicial, envío, carga, respuesta, fuentes, error, reintento)
  - [ ] 4.1 Implementar el estado inicial del Chat_Publico
    - Área de mensajes vacía, mensaje introductorio del asistente, input habilitado, control de envío deshabilitado mientras el input esté vacío o solo espacios en blanco
    - _Requirements: 2.1, 2.2, 2.3_

  - [ ]* 4.2 Escribir pruebas unitarias del estado inicial del Chat_Publico
    - Verificar mensaje introductorio, input habilitado y envío deshabilitado en carga inicial
    - _Requirements: 2.1, 2.2_

  - [ ] 4.3 Implementar la validación de preguntas vacías o solo espacios en blanco
    - Rechazar el envío sin contactar a `ClienteRAG` cuando el texto es vacío, solo espacios o solo tabulaciones
    - _Requirements: 2.3, 3.5_

  - [ ]* 4.4 Escribir property test para Property 4
    - **Property 4: Validación de preguntas vacías o solo espacios en blanco**
    - **Validates: Requirements 2.3, 3.5**

  - [ ] 4.5 Implementar la máquina de estados de `MensajeChat` (enviado → cargando → {respondido | error}) y el control de envío global deshabilitado mientras exista al menos un mensaje en `cargando`
    - Agregar el mensaje del visitante al área de mensajes al enviar; crear el mensaje del asistente en `cargando`; invocar `ClienteRAG.preguntar`
    - Re-habilitar el envío tras éxito, tras error mostrado y descartado, o tras un fallo en la propia visualización de la respuesta
    - _Requirements: 3.1, 3.3, 3.4, 4.1, 4.5, 4.6, 5.5_

  - [ ]* 4.6 Escribir property test para Property 2
    - **Property 2: Máquina de estados de un mensaje de chat es consistente y nunca bloquea el envío indefinidamente**
    - **Validates: Requirements 3.1, 3.3, 3.4, 4.1, 4.5, 4.6, 5.1, 5.3, 5.5**

  - [ ] 4.7 Implementar la visualización de la respuesta exitosa con fuentes opcionales y el auto-scroll al mensaje más reciente
    - Mostrar únicamente el texto cuando no hay fuentes, sin inventarlas; desplazar el área de mensajes al recibir una nueva respuesta
    - _Requirements: 4.1, 4.2, 4.3, 4.4_

  - [ ]* 4.8 Escribir pruebas unitarias de renderizado de fuentes (con fuentes, sin fuentes, auto-scroll)
    - _Requirements: 4.2, 4.3, 4.4_

  - [ ] 4.9 Implementar el manejo de errores y el control de reintento del Chat_Publico
    - Mostrar mensaje de error curado (red/timeout o código de backend) con control de reintento y control de descarte; el reintento reenvía el texto original sin alteración
    - _Requirements: 5.1, 5.2, 5.3, 5.4_

  - [ ]* 4.10 Escribir property test para Property 6
    - **Property 6: El reintento reenvía exactamente la pregunta original**
    - **Validates: Requirements 5.4**

- [ ] 5. Checkpoint - Asegurar que todas las pruebas pasen
  - Ensure all tests pass, ask the user if questions arise.

- [ ] 6. Implementar la guardia de sesión y el estado de SesionAdministrativa en memoria
  - [ ] 6.1 Implementar el store en memoria de `SesionAdministrativa` (sin `localStorage`, `sessionStorage` ni cookies)
    - Modelar `usuario`, `credencialDeSesion`, `inicioSesion`, `expiraEn` (= `inicioSesion` + 3 horas, o el valor retornado por el backend si el mock lo provee)
    - _Requirements: 6.6, 7.1, 17.2, 17.3_

  - [ ] 6.2 Implementar `esSesionValida(sesion, instanteActual)` como función pura
    - _Requirements: 7.2_

  - [ ]* 6.3 Escribir property test para Property 8
    - **Property 8: La sesión administrativa es válida antes de las 3 horas y expira exactamente a las 3 horas**
    - **Validates: Requirements 7.2**

  - [ ] 6.4 Implementar `puedeAccederARutaProtegida(sesion, instanteActual)` y aplicarla como guardia a `/admin`, `/admin/api-keys`, `/admin/pinecone`, `/admin/sync-state`, sin montar ni solicitar datos del componente protegido cuando retorna falso
    - Cubre tanto navegación interna como carga directa de la URL
    - _Requirements: 1.3, 1.5_

  - [ ]* 6.5 Escribir property test para Property 1
    - **Property 1: La guardia de sesión bloquea todo contenido administrativo sin sesión válida**
    - **Validates: Requirements 1.3, 1.5, 6.1, 11.1**

  - [ ] 6.6 Implementar `LoginForm` contra `ClienteAdministrativo.iniciarSesion` con mensaje de error genérico único (sin distinguir campo) y control de envío deshabilitado con indicador de carga durante la solicitud
    - Al éxito, inicia la `SesionAdministrativa` y navega al `Dashboard_Administrativo`
    - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.5, 6.7_

  - [ ]* 6.7 Escribir property test para Property 7
    - **Property 7: El login solo tiene éxito con un usuario válido y la clave correcta, y el fallo es indistinguible en su causa**
    - **Validates: Requirements 6.2, 6.3, 6.4**

  - [ ] 6.8 Implementar la expiración activa por temporizador, el cierre manual de sesión y el cierre por respuesta no autorizada (401), unificando los tres en una única limpieza síncrona del estado de sesión
    - Mostrar la pantalla de login tras cualquiera de las tres causas, con mensaje distinto para cierre manual vs. expiración/no autorizado
    - _Requirements: 7.3, 7.4, 7.5, 7.6, 7.7, 7.8_

  - [ ]* 6.9 Escribir property test para Property 9
    - **Property 9: Terminación de sesión es total e irreversible sin nuevo login, sin importar la causa**
    - **Validates: Requirements 7.3, 7.4, 7.6, 7.7, 17.3**

  - [ ]* 6.10 Escribir pruebas unitarias del control de cierre de sesión y de los mensajes distintos entre cierre manual y cierre por expiración/no autorizado
    - _Requirements: 7.5, 7.6, 7.8_

  - [ ]* 6.11 Escribir property test para Property 10
    - **Property 10: Ningún secreto persiste en almacenamiento del navegador tras ninguna secuencia de operaciones**
    - **Validates: Requirements 6.6, 17.2, 17.5**

- [ ] 7. Checkpoint - Asegurar que todas las pruebas pasen
  - Ensure all tests pass, ask the user if questions arise.

- [ ] 8. Implementar Dashboard_Administrativo
  - [ ] 8.1 Implementar el Dashboard_Administrativo con tres subestados independientes (`resumenKeys`, `resumenPinecone`, `resumenSync`), cada uno con su propio ciclo `cargando | listo | error`
    - Mostrar accesos a las tres secciones mientras la `Sesion_Administrativa` está activa; sin controles de sincronización ni mutación; sin usar `unal-chatbot-documents` como fuente de datos
    - _Requirements: 8.1, 8.2, 8.3, 8.4, 8.5_

  - [ ]* 8.2 Escribir property test para Property 11
    - **Property 11: Fallo en una sección independiente del Dashboard nunca afecta el estado de las demás**
    - **Validates: Requirements 8.5**

  - [ ]* 8.3 Escribir pruebas unitarias de presencia de los tres accesos del Dashboard_Administrativo mientras la sesión está activa
    - _Requirements: 8.1_

- [ ] 9. Implementar GestionApiKeysGemini (listar/agregar/revelar/eliminar) con invariantes de Cadena_Fallback
  - [ ] 9.1 Implementar `ListadoApiKeys` contra `ClienteAdministrativo.listarApiKeysGemini()`
    - Mostrar nombre, estado, posición en la cadena y valor enmascarado por defecto; indicador de carga en lugar de lista vacía; error + control de reintento
    - _Requirements: 9.1, 9.2, 9.3, 9.4, 9.5, 9.6, 9.7_

  - [ ] 9.2 Implementar `FormularioAgregarApiKey` con validación local de valor obligatorio (no vacío/solo espacios) antes de invocar `ClienteAdministrativo.agregarApiKeyGemini`
    - Deshabilitar envío + indicador de carga durante la solicitud; conservar valores ingresados si la solicitud falla; mostrar confirmación de éxito y anexar la key al final del listado sin recarga manual
    - _Requirements: 10.1, 10.4, 10.5, 10.6, 10.7, 10.8_

  - [ ]* 9.3 Escribir property test para Property 18
    - **Property 18: El valor de la key es obligatorio; cualquier valor vacío o solo espacios impide el envío**
    - **Validates: Requirements 10.4**

  - [ ] 9.4 Implementar la asignación de nombre automático anti-duplicados (convención `gemini-api-key[-N]`) contra el mock de `agregarApiKeyGemini` cuando no se especifica nombre
    - _Requirements: 10.2_

  - [ ]* 9.5 Escribir property test para Property 16
    - **Property 16: El nombre automático asignado nunca colisiona con nombres existentes y sigue la convención**
    - **Validates: Requirements 10.2**

  - [ ] 9.6 Implementar el rechazo de nombre duplicado especificado explícitamente (mensaje único, sin mensaje genérico adicional, sin crear key)
    - _Requirements: 10.3_

  - [ ]* 9.7 Escribir property test para Property 17
    - **Property 17: Un nombre duplicado especificado explícitamente siempre se rechaza sin crear una key ni mostrar un mensaje genérico adicional**
    - **Validates: Requirements 10.3**

  - [ ] 9.8 Implementar `AccionRevelarApiKey` (alternar revelar/ocultar) contra `ClienteAdministrativo.revelarApiKeyGemini(id)`, aislado por key y sin exponer el valor completo antes de una respuesta exitosa
    - En fallo de revelación, mantener la key enmascarada y mostrar mensaje de error
    - _Requirements: 11.1, 11.2, 11.3, 11.4, 11.5, 11.6_

  - [ ]* 9.9 Escribir property test para Property 14
    - **Property 14: El valor completo de una API_Key_Gemini nunca es accesible antes de una revelación explícita y exitosa de esa key específica**
    - **Validates: Requirements 9.4, 11.3, 11.4, 11.5, 11.6, 17.6**

  - [ ] 9.10 Implementar `AccionEliminarApiKey` con `ModalConfirmacion` compartido contra `ClienteAdministrativo.eliminarApiKeyGemini(id)`
    - Deshabilitar el control de confirmación + indicador de carga durante la solicitud; en fallo, conservar la key en el listado con mensaje de error; bloquear la eliminación con mensaje explicativo cuando el mock indica "última key activa"
    - _Requirements: 12.1, 12.2, 12.3, 12.4, 12.5, 12.6_

  - [ ]* 9.11 Escribir property test para Property 15
    - **Property 15: Invariantes de la Cadena_Fallback ante agregar y eliminar**
    - **Validates: Requirements 10.5, 10.7, 12.3, 12.4**

  - [ ]* 9.12 Escribir property test para Property 19
    - **Property 19: Ninguna mutación fallida provoca pérdida de los datos ingresados o existentes**
    - **Validates: Requirements 10.8, 12.6**

  - [ ]* 9.13 Escribir pruebas unitarias de estructura del formulario de agregar key y de la secuencia de confirmación antes de eliminar
    - _Requirements: 10.1, 12.1, 12.2_

- [ ] 10. Checkpoint - Asegurar que todas las pruebas pasen
  - Ensure all tests pass, ask the user if questions arise.

- [ ] 11. Implementar Panel_Pinecone solo lectura
  - [ ] 11.1 Implementar `Panel_Pinecone` contra `ClienteAdministrativo.consultarPinecone()`
    - Ciclo `cargando | listo | error`; en éxito, renderizar cada campo de `InfoPinecone` con su valor real o "No disponible" si está ausente; en error, mostrar mensaje + fecha del intento fallido + control de reintento
    - No incluir ningún control de mutación hacia Pinecone en la UI ni en `ClienteAdministrativo`
    - _Requirements: 13.1, 13.2, 13.3, 13.4, 13.5, 13.6_

  - [ ]* 11.2 Escribir property test para Property 22 (alcance Panel_Pinecone)
    - **Property 22: Pinecone y Sync_State nunca exponen ninguna acción de mutación**
    - **Validates: Requirements 13.4, 14.6**

- [ ] 12. Implementar Panel_Sync_State solo lectura
  - [ ] 12.1 Implementar la función pura de clasificación de `estadoDerivado` sobre el valor crudo reportado por Sync_State
    - Clasificar en `{correcto, pendiente, nunca-ejecutado, error, no-disponible}`; cualquier valor no reconocido se clasifica como `no-disponible`, sin lanzar excepción
    - _Requirements: 14.3_

  - [ ]* 12.2 Escribir property test para Property 20
    - **Property 20: Clasificación total y segura del estado derivado de Sync_State**
    - **Validates: Requirements 14.3**

  - [ ] 12.3 Implementar `Panel_Sync_State` contra `ClienteAdministrativo.consultarSyncState()`
    - Mostrar fuente, fecha de última sincronización, total procesado, último id procesado y estado derivado por fuente; "No disponible" para datos ausentes; mensaje de error asociado cuando `estadoDerivado` es "error"; sin usar `unal-chatbot-documents`
    - Mantener siempre visible el control de reintento, sin importar el resultado de la consulta anterior
    - No incluir ningún control de mutación/sincronización en la UI ni en `ClienteAdministrativo`
    - _Requirements: 14.1, 14.2, 14.4, 14.5, 14.6, 14.7, 14.8, 14.9_

  - [ ]* 12.4 Escribir property test para Property 21
    - **Property 21: El control de reintento de Sync_State está siempre presente, sin importar el resultado de la consulta anterior**
    - **Validates: Requirements 14.9**

- [ ] 13. Checkpoint - Asegurar que todas las pruebas pasen
  - Ensure all tests pass, ask the user if questions arise.

- [ ] 14. Implementar responsive y accesibilidad
  - [ ] 14.1 Implementar la disposición responsive del Chat_Publico y del Panel_Administrativo
    - Layout adaptable a anchos móviles y de escritorio sin scroll horizontal en los controles de entrada, envío y navegación; listados de `API_Keys_Gemini`, `Panel_Pinecone` y `Panel_Sync_State` con colapso a tarjetas apiladas o scroll horizontal contenido; áreas táctiles y texto legibles sin zoom manual
    - _Requirements: 15.1, 15.2, 15.3, 15.4_

  - [ ] 14.2 Implementar los atributos de accesibilidad base en todos los controles interactivos
    - Alcanzabilidad y operabilidad completa por teclado (`Tab`, `Enter`, `Espacio`, `Escape` para modales); etiquetas de texto perceptibles (`label`/`aria-label`/`aria-labelledby`) en cada input, botón e indicador de estado; indicación visual de foco en todos los controles
    - _Requirements: 16.1, 16.2, 16.3_

  - [ ] 14.3 Implementar regiones vivas (`aria-live`) para mensajes de error, éxito y carga en Chat_Publico y Panel_Administrativo
    - `aria-live="polite"` para mensajes de estado no críticos, `aria-live="assertive"` o rol de alerta para errores; comunicación no exclusivamente por color
    - _Requirements: 16.4_

  - [ ]* 14.4 Checklist de verificación manual de accesibilidad (Requirement 16.5, 16.6) — no automatizable mediante PBT
    - Navegación completa por teclado en Chat_Publico y en todas las pantallas del Panel_Administrativo
    - Verificación con al menos un lector de pantalla
    - Revisión experta de contraste, foco visible y anuncios de `aria-live`
    - Confirmar explícitamente que esta validación manual es requisito para declarar conformidad WCAG 2.1 AA, no solo las pruebas automatizadas anteriores
    - _Requirements: 16.5, 16.6_

  - [ ]* 14.5 Checklist de verificación manual de responsive (Requirement 15.1–15.4) — no automatizable mediante PBT
    - Revisión visual en al menos un ancho móvil representativo y uno de escritorio, incluyendo los listados de `API_Keys_Gemini`, `Panel_Pinecone` y `Panel_Sync_State`
    - _Requirements: 15.1, 15.2, 15.3, 15.4_

  - [ ]* 14.6 Checklist de verificación manual de separación visual entre Chat_Publico y Panel_Administrativo (Requirement 1.1, 1.4)
    - Revisión visual de que ambas áreas son claramente distinguibles y que el bundle público no referencia módulos administrativos
    - _Requirements: 1.1, 1.4_

- [ ] 15. Implementar verificación de seguridad de build (ausencia de secretos, HTTPS exclusivo)
  - [ ] 15.1 Implementar el script de comprobación de build que inspecciona el bundle final generado en busca de patrones de secretos (Clave_Compartida, valores de API_Key_Gemini, API keys de Pinecone, credenciales AWS/Google OAuth)
    - Falla el build si se detecta cualquiera de esos patrones en el HTML/CSS/JS servido públicamente
    - _Requirements: 17.1_

  - [ ] 15.2 Implementar el script de comprobación de build que verifica que la configuración de `ClienteRAG`/`ClienteAdministrativo` usa exclusivamente URLs `https://`
    - Falla el build si detecta cualquier URL `http://` configurada para comunicación con Backend_RAG o Backend_Administrativo
    - _Requirements: 17.4_

  - [ ]* 15.3 Escribir pruebas unitarias de los scripts de verificación de build (caso con secreto/URL insegura inyectado deliberadamente en un fixture de prueba, y caso limpio)
    - _Requirements: 17.1, 17.4_

  - [ ]* 15.4 Checklist de verificación manual de inspección de código fuente sin sesión (Requirement 17.6)
    - Confirmar que inspeccionar el código fuente sin conocer la Clave_Compartida ni contar con una sesión válida no revela ningún dato administrativo ni secreto almacenado en el backend
    - _Requirements: 17.6_

- [ ] 16. Checkpoint final - Asegurar que todas las pruebas pasen
  - Ensure all tests pass, ask the user if questions arise.

## Notes

- Las tareas marcadas con `*` son opcionales (principalmente pruebas) y pueden omitirse para un MVP más rápido; sin embargo, no deben implementarse por el agente de codificación según las reglas del workflow.
- Cada tarea referencia Requirements específicos de `requirements.md` para trazabilidad.
- Los checkpoints permiten validación incremental antes de avanzar a la siguiente sección funcional.
- Las 22 Correctness Properties de `design.md` están cubiertas, una por una, como property-based tests con `fast-check` (Properties 1–22).
- Ningún contrato de `Backend_RAG` ni `Backend_Administrativo` se trata como definitivo: toda la capa de adaptador (Tarea 2) trabaja contra mocks configurables, siguiendo el Requirement 18 y la sección de Supuestos y Preguntas Bloqueantes de `requirements.md`.
- Fuera de alcance (no incluido en ninguna tarea): selector de fuentes/filtros RAG, controles de sincronización, escritura en Pinecone/Sync_State, uso de `unal-chatbot-documents`, roles administrativos diferenciados, despliegue, documentación de usuario final.

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1"] },
    { "id": 1, "tasks": ["1.2", "1.3"] },
    { "id": 2, "tasks": ["1.4", "2.1", "2.3"] },
    { "id": 3, "tasks": ["2.2", "2.4", "2.10"] },
    { "id": 4, "tasks": ["2.5", "2.6"] },
    { "id": 5, "tasks": ["2.7", "2.8", "4.1", "6.1"] },
    { "id": 6, "tasks": ["2.9", "4.2", "4.3", "6.2"] },
    { "id": 7, "tasks": ["4.4", "4.5", "6.3", "6.4"] },
    { "id": 8, "tasks": ["4.6", "4.7", "6.5", "6.6"] },
    { "id": 9, "tasks": ["4.8", "4.9", "6.7", "6.8"] },
    { "id": 10, "tasks": ["4.10", "6.9", "6.10", "6.11"] },
    { "id": 11, "tasks": ["8.1", "9.1"] },
    { "id": 12, "tasks": ["8.2", "8.3", "9.2"] },
    { "id": 13, "tasks": ["9.3", "9.4", "9.8"] },
    { "id": 14, "tasks": ["9.5", "9.6", "9.9"] },
    { "id": 15, "tasks": ["9.7", "9.10"] },
    { "id": 16, "tasks": ["9.11", "9.12", "9.13", "11.1"] },
    { "id": 17, "tasks": ["11.2", "12.1"] },
    { "id": 18, "tasks": ["12.2", "12.3"] },
    { "id": 19, "tasks": ["12.4", "14.1", "14.2"] },
    { "id": 20, "tasks": ["14.3", "15.1", "15.2"] },
    { "id": 21, "tasks": ["14.4", "14.5", "14.6", "15.3", "15.4"] }
  ]
}
```
