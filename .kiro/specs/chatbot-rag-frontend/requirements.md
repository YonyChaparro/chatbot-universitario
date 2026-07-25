# Requirements Document

## Introduction

Este documento define los requisitos funcionales y no funcionales para el frontend estático del chatbot RAG de la Universidad Nacional de Colombia y su panel administrativo. El sistema tiene dos áreas claramente separadas:

1. **Sitio público**: contiene un chat que permite a cualquier visitante enviar preguntas a un backend RAG general, sin necesidad de autenticación.
2. **Panel administrativo**: sección protegida por autenticación donde un conjunto cerrado de usuarios administrativos consulta el estado de sincronización de fuentes (`sync-state`), consulta información de solo lectura de Pinecone, y administra exclusivamente las API keys de Gemini utilizadas como fallback encadenado por el backend.

El frontend es un sitio estático: no ejecuta lógica de negocio propia ni almacena secretos. Todas las operaciones administrativas dependen de un backend cuyo contrato exacto (endpoints, campos, códigos de estado) **no ha sido confirmado** al momento de escribir este documento. Cuando un requisito depende de un contrato de API no confirmado, este documento describe la interfaz funcional necesaria y lo marca explícitamente como "pendiente de confirmación", sin inventar detalles de implementación del backend. Los supuestos y preguntas bloqueantes derivados de esto se consolidan en la última sección.

Explícitamente fuera de alcance de esta versión (no deben añadirse como requisitos ni implementarse): selector de fuentes o filtros RAG en el chat público; botones o lógica de sincronización en el panel administrativo; administración de API keys de Pinecone, credenciales de AWS o credenciales de Google OAuth desde el panel; escritura, modificación o eliminación de índices, vectores o metadata en Pinecone; uso de la tabla `unal-chatbot-documents` como fuente de métricas; y roles administrativos diferenciados.

## Glossary

- **Frontend_Estatico**: conjunto de archivos HTML, CSS y JavaScript que constituyen el Sitio_Publico y el Panel_Administrativo, servidos sin lógica de servidor propia y sin secretos embebidos.
- **Sitio_Publico**: sección no autenticada del Frontend_Estatico que contiene el Chat_Publico.
- **Chat_Publico**: componente de interfaz que permite a cualquier visitante enviar preguntas al Backend_RAG sin autenticación previa.
- **Backend_RAG**: servicio backend, externo a este repositorio, que recibe preguntas del Chat_Publico y retorna respuestas basadas en recuperación aumentada por generación (RAG) usando su comportamiento general, sin selector de fuentes ni filtros.
- **Panel_Administrativo**: sección autenticada del Frontend_Estatico donde un Usuario_Administrativo consulta y gestiona los datos administrativos definidos en este documento.
- **Backend_Administrativo**: servicio backend, externo a este repositorio, que atiende las operaciones administrativas (login, gestión de API_Keys_Gemini, consulta de Pinecone, consulta de Sync_State). Su contrato exacto está pendiente de confirmación salvo donde se indique lo contrario.
- **Usuario_Administrativo**: cuenta con acceso al Panel_Administrativo, identificada exclusivamente por uno de los nombres de usuario aprobados para esta versión: `yony-dev` o `camilo-dev`.
- **Clave_Compartida**: credencial secreta compartida entre los Usuarios_Administrativos, definida y almacenada fuera de este repositorio, que nunca debe aparecer en el código fuente del Frontend_Estatico ni en este documento.
- **Sesion_Administrativa**: periodo durante el cual un Usuario_Administrativo permanece autenticado en el Panel_Administrativo, con una duración máxima de 3 horas desde su inicio.
- **API_Key_Gemini**: credencial gestionada exclusivamente a través del Panel_Administrativo que el backend utiliza para autenticarse ante el proveedor Gemini. Su valor completo nunca debe estar presente en el navegador salvo mediante la acción explícita de revelar definida en este documento.
- **Cadena_Fallback**: secuencia ordenada de API_Keys_Gemini que el backend intenta en orden hasta obtener una respuesta válida del proveedor Gemini.
- **Sync_State**: fuente de verdad de solo lectura para el Panel_Administrativo que registra el estado de sincronización de cada fuente de datos del sistema RAG.
- **Panel_Pinecone**: sección del Panel_Administrativo que muestra información de solo lectura sobre el índice Pinecone utilizado por el sistema RAG.
- **Panel_Sync_State**: sección del Panel_Administrativo que muestra información de solo lectura derivada de Sync_State.
- **Dashboard_Administrativo**: pantalla de inicio del Panel_Administrativo, mostrada tras un inicio de sesión exitoso, que resume el estado de las secciones administrativas y da acceso a ellas.
- **Requirements_Document**: este documento de requisitos.

## Requirements

### Requirement 1: Arquitectura de información y separación entre sitio público y panel administrativo

**User Story:** Como visitante o Usuario_Administrativo, quiero que el sistema distinga claramente entre el área pública y el área administrativa, para identificar en todo momento en qué contexto de seguridad me encuentro.

#### Acceptance Criteria

1. THE Frontend_Estatico SHALL presentar el Chat_Publico y el Panel_Administrativo como secciones de navegación separadas y visualmente diferenciadas.
2. WHEN un visitante accede a la dirección raíz del Frontend_Estatico, THE Frontend_Estatico SHALL mostrar el Chat_Publico sin exigir autenticación.
3. WHEN un visitante accede a la dirección del Panel_Administrativo sin una Sesion_Administrativa activa, incluyendo el acceso directo a cualquier URL específica del Panel_Administrativo, THE Frontend_Estatico SHALL mostrar la pantalla de inicio de sesión en lugar de contenido administrativo protegido.
4. THE Chat_Publico SHALL evitar incluir enlaces o controles que permitan a un visitante no autenticado ver datos administrativos.
5. WHERE no existe una Sesion_Administrativa activa, THE Panel_Administrativo SHALL impedir que se muestre cualquier contenido administrativo, incluyendo el Dashboard_Administrativo, la gestión de API_Keys_Gemini, el Panel_Pinecone y el Panel_Sync_State, sin importar si el intento de acceso ocurre por navegación normal o por acceso directo a una URL del Panel_Administrativo.

### Requirement 2: Estado inicial del chat público

**User Story:** Como visitante, quiero ver un estado inicial claro del chat, para saber cómo empezar a interactuar con el asistente.

#### Acceptance Criteria

1. WHEN el Chat_Publico se carga por primera vez, THE Chat_Publico SHALL mostrar un área de mensajes vacía junto con un campo de entrada de texto habilitado y un control de envío.
2. THE Chat_Publico SHALL mostrar un mensaje inicial que explique el propósito del asistente sin requerir una acción previa del visitante.
3. WHILE el campo de entrada de texto está vacío, THE Chat_Publico SHALL mantener el control de envío en un estado que impida enviar una pregunta vacía.

### Requirement 3: Envío de preguntas y estado de carga en el chat público

**User Story:** Como visitante, quiero enviar una pregunta y ver que el sistema la está procesando, para saber que mi solicitud fue recibida.

#### Acceptance Criteria

1. WHEN el visitante envía una pregunta no vacía, THE Chat_Publico SHALL agregar la pregunta al área de mensajes como un mensaje del visitante.
2. WHEN el visitante envía una pregunta, THE Chat_Publico SHALL enviar la pregunta al Backend_RAG usando su comportamiento general, sin aplicar selector de fuentes ni filtros RAG.
3. WHILE una pregunta está pendiente de respuesta, THE Chat_Publico SHALL mostrar un indicador visual de carga asociado a esa pregunta.
4. WHILE una pregunta está pendiente de respuesta, THE Chat_Publico SHALL deshabilitar el control de envío para evitar el envío duplicado de la misma pregunta.
5. IF el visitante intenta enviar una pregunta compuesta únicamente por espacios en blanco, THEN THE Chat_Publico SHALL rechazar el envío sin contactar al Backend_RAG.

### Requirement 4: Respuesta exitosa y fuentes de la respuesta

**User Story:** Como visitante, quiero ver la respuesta del asistente y, si están disponibles, las fuentes que la respaldan, para poder confiar y verificar la información.

#### Acceptance Criteria

1. WHEN el Backend_RAG retorna una respuesta exitosa, THE Chat_Publico SHALL reemplazar el indicador de carga por el texto de la respuesta en el área de mensajes.
2. WHERE la respuesta del Backend_RAG incluye información de fuentes (contrato pendiente de confirmación, ver sección de Supuestos), THE Chat_Publico SHALL mostrar dicha información de fuentes asociada al mensaje de respuesta correspondiente.
3. WHERE la respuesta del Backend_RAG no incluye información de fuentes, THE Chat_Publico SHALL mostrar únicamente el texto de la respuesta sin inventar fuentes.
4. WHEN se recibe una nueva respuesta, THE Chat_Publico SHALL desplazar automáticamente el área de mensajes para mostrar el mensaje más reciente.
5. WHEN la respuesta se muestra correctamente, THE Chat_Publico SHALL habilitar nuevamente el control de envío.
6. IF la visualización de la respuesta falla o se agota el tiempo de espera durante ese proceso, THEN THE Chat_Publico SHALL habilitar nuevamente el control de envío en lugar de mantenerlo deshabilitado indefinidamente.

### Requirement 5: Manejo de errores y reintento en el chat público

**User Story:** Como visitante, quiero saber cuándo algo falló y poder reintentar mi pregunta, para no perder el contexto de mi conversación.

#### Acceptance Criteria

1. IF la solicitud al Backend_RAG falla por error de red o por tiempo de espera agotado, THEN THE Chat_Publico SHALL mostrar un mensaje de error comprensible en el área de mensajes en lugar del indicador de carga.
2. IF el Backend_RAG retorna un código de error, THEN THE Chat_Publico SHALL mostrar un mensaje de error sin exponer detalles técnicos internos del backend.
3. WHEN se muestra un mensaje de error para una pregunta, THE Chat_Publico SHALL ofrecer un control explícito para reintentar el envío de esa misma pregunta.
4. WHEN el visitante activa el control de reintento, THE Chat_Publico SHALL reenviar la pregunta original al Backend_RAG siguiendo el mismo flujo de carga, respuesta y error definido en los Requisitos 3 y 4.
5. WHEN el visitante descarta o cierra el mensaje de error mostrado, THE Chat_Publico SHALL habilitar nuevamente el control de envío para permitir nuevas preguntas, sin importar la causa específica del error y sin habilitarlo inmediatamente al aparecer dicho mensaje.

### Requirement 6: Login administrativo

**User Story:** Como Usuario_Administrativo, quiero iniciar sesión con mi nombre de usuario y la Clave_Compartida, para acceder al Panel_Administrativo.

#### Acceptance Criteria

1. THE Panel_Administrativo SHALL bloquear la visualización de cualquier contenido administrativo hasta que exista una Sesion_Administrativa válida y autenticada, solicitando para ello un nombre de usuario y una clave.
2. WHEN el Usuario_Administrativo envía un nombre de usuario igual a "yony-dev" o "camilo-dev" junto con la Clave_Compartida correcta, THE Panel_Administrativo SHALL iniciar una Sesion_Administrativa y mostrar el Dashboard_Administrativo.
3. IF el nombre de usuario proporcionado no corresponde a "yony-dev" ni a "camilo-dev", THEN THE Panel_Administrativo SHALL rechazar el inicio de sesión y mostrar un mensaje de error genérico sin indicar cuál campo fue incorrecto.
4. IF la clave proporcionada no coincide con la Clave_Compartida, THEN THE Panel_Administrativo SHALL rechazar el inicio de sesión y mostrar un mensaje de error genérico sin indicar cuál campo fue incorrecto.
5. THE Panel_Administrativo SHALL validar las credenciales de inicio de sesión exclusivamente a través del Backend_Administrativo (contrato de login pendiente de confirmación, ver sección de Supuestos).
6. THE Panel_Administrativo SHALL evitar almacenar la Clave_Compartida en el código fuente del Frontend_Estatico, en localStorage, en sessionStorage o en cookies del navegador.
7. WHILE la solicitud de inicio de sesión está en curso, THE Panel_Administrativo SHALL deshabilitar el control de envío del formulario de login y mostrar un indicador de carga.

### Requirement 7: Sesión administrativa de 3 horas, expiración y cierre de sesión

**User Story:** Como Usuario_Administrativo, quiero que mi sesión expire automáticamente después de 3 horas y poder cerrarla manualmente, para reducir el riesgo de acceso no autorizado.

#### Acceptance Criteria

1. WHEN una Sesion_Administrativa se inicia exitosamente, THE Panel_Administrativo SHALL registrar el momento de inicio para calcular su expiración.
2. THE Sesion_Administrativa SHALL expirar automáticamente exactamente al cumplirse 3 horas desde su inicio.
3. WHEN la Sesion_Administrativa expira, THE Panel_Administrativo SHALL ocultar el contenido administrativo y mostrar la pantalla de inicio de sesión.
4. IF el Backend_Administrativo responde con un estado de no autorizado a cualquier solicitud del Panel_Administrativo, THEN THE Panel_Administrativo SHALL cerrar la Sesion_Administrativa vigente y mostrar la pantalla de inicio de sesión.
5. THE Panel_Administrativo SHALL incluir un control explícito de cierre de sesión, visible mientras la Sesion_Administrativa esté activa.
6. WHEN el Usuario_Administrativo activa el control de cierre de sesión, THE Panel_Administrativo SHALL finalizar la Sesion_Administrativa vigente y mostrar la pantalla de inicio de sesión.
7. WHEN la Sesion_Administrativa finaliza por expiración, por cierre manual o por respuesta de no autorizado, THE Panel_Administrativo SHALL eliminar de la memoria del navegador cualquier credencial de sesión almacenada.
8. THE Panel_Administrativo SHALL notificar al Usuario_Administrativo con un mensaje comprensible cuando la sesión se cierre por expiración o por respuesta no autorizada, distinguiéndolo de un cierre de sesión manual.

### Requirement 8: Dashboard administrativo de solo consulta

**User Story:** Como Usuario_Administrativo, quiero un panel de inicio que resuma el estado del sistema administrado, para orientarme antes de entrar a una sección específica.

#### Acceptance Criteria

1. WHILE la Sesion_Administrativa está activa, THE Dashboard_Administrativo SHALL mostrar accesos a la gestión de API_Keys_Gemini, al Panel_Pinecone y al Panel_Sync_State.
2. THE Dashboard_Administrativo SHALL operar en modo estrictamente de consulta, sin ofrecer controles de sincronización ni controles de administración distintos a los definidos para las API_Keys_Gemini.
3. THE Dashboard_Administrativo SHALL evitar el uso de la tabla `unal-chatbot-documents` como fuente de cualquier métrica mostrada.
4. WHILE los datos resumidos del Dashboard_Administrativo se están cargando con un tiempo de carga perceptible, THE Dashboard_Administrativo SHALL mostrar un indicador de carga por cada sección resumida en dicho estado; WHERE los datos de una sección resumida ya están disponibles o en caché sin tiempo de carga perceptible, THE Dashboard_Administrativo SHALL omitir el indicador de carga para esa sección.
5. IF una sección resumida del Dashboard_Administrativo no puede obtener datos del Backend_Administrativo después de agotar los reintentos automáticos definidos o cuando el error persiste, THEN THE Dashboard_Administrativo SHALL mostrar un mensaje de error específico para esa sección sin bloquear la carga de las demás secciones.

### Requirement 9: Listado de API keys Gemini

**User Story:** Como Usuario_Administrativo, quiero ver la lista de API_Keys_Gemini configuradas y su estado, para conocer la configuración actual de la Cadena_Fallback.

#### Acceptance Criteria

1. WHEN el Usuario_Administrativo abre la sección de gestión de API_Keys_Gemini, THE Panel_Administrativo SHALL solicitar el listado de API_Keys_Gemini al Backend_Administrativo (contrato de listado pendiente de confirmación, ver sección de Supuestos).
2. THE Panel_Administrativo SHALL mostrar, para cada API_Key_Gemini, su nombre y su estado dentro de la Cadena_Fallback.
3. THE Panel_Administrativo SHALL mostrar el orden relativo de cada API_Key_Gemini dentro de la Cadena_Fallback.
4. THE Panel_Administrativo SHALL mostrar cada API_Key_Gemini en un estado enmascarado por defecto, sin revelar su valor completo hasta que el Usuario_Administrativo ejecute la acción explícita de revelar descrita en el Requisito 11.
5. WHILE el listado de API_Keys_Gemini se está cargando, THE Panel_Administrativo SHALL mostrar un indicador de carga en lugar de una lista vacía.
6. IF la solicitud de listado de API_Keys_Gemini falla, THEN THE Panel_Administrativo SHALL mostrar un mensaje de error y un control para reintentar la carga, sin mostrar dicho mensaje cuando la solicitud haya sido exitosa.
7. IF ocurre un error interno durante la carga del listado de API_Keys_Gemini que no esté cubierto por el criterio de fallo de solicitud definido en el punto anterior, THEN THE Panel_Administrativo SHALL igualmente transicionar al estado de error y mostrar el mensaje de error correspondiente junto con el control de reintento.

### Requirement 10: Agregar una API key Gemini con nombre automático y sin duplicados

**User Story:** Como Usuario_Administrativo, quiero agregar una nueva API_Key_Gemini con o sin nombre, para ampliar la Cadena_Fallback sin preocuparme por duplicados.

#### Acceptance Criteria

1. THE Panel_Administrativo SHALL ofrecer un formulario para agregar una API_Key_Gemini con un campo obligatorio para el valor de la key y un campo opcional para el nombre.
2. WHEN el Usuario_Administrativo envía el formulario de agregar sin especificar un nombre, THE Panel_Administrativo SHALL solicitar al Backend_Administrativo la asignación de un nombre automático que siga una convención consistente y evite duplicados (contrato de asignación de nombre pendiente de confirmación, ver sección de Supuestos).
3. WHEN el Usuario_Administrativo envía el formulario de agregar con un nombre que ya existe entre las API_Keys_Gemini configuradas, THE Panel_Administrativo SHALL mostrar únicamente el mensaje específico de nombre duplicado, sin mostrar simultáneamente un mensaje de error genérico adicional y sin crear una key adicional.
4. IF el campo de valor de la API_Key_Gemini está vacío al momento de enviar el formulario, THEN THE Panel_Administrativo SHALL impedir el envío y mostrar un mensaje de validación.
5. WHEN una API_Key_Gemini se agrega exitosamente, THE Panel_Administrativo SHALL incorporar la nueva key al final del orden visible de la Cadena_Fallback.
6. WHILE la solicitud de agregar una API_Key_Gemini está en curso, THE Panel_Administrativo SHALL deshabilitar el control de envío del formulario y mostrar un indicador de carga.
7. WHEN una API_Key_Gemini se agrega exitosamente, THE Panel_Administrativo SHALL mostrar una confirmación de éxito y actualizar el listado visible sin requerir una recarga manual de la página.
8. IF la solicitud de agregar una API_Key_Gemini falla, THEN THE Panel_Administrativo SHALL mostrar un mensaje de error y conservar los valores ingresados por el Usuario_Administrativo en el formulario.

### Requirement 11: Revelar el valor completo de una API key Gemini

**User Story:** Como Usuario_Administrativo, quiero revelar el valor completo de una API_Key_Gemini específica cuando lo necesite, para poder verificarla o copiarla de forma controlada.

#### Acceptance Criteria

1. THE Panel_Administrativo SHALL requerir que la Sesion_Administrativa esté activa para ejecutar la acción de revelar el valor completo de una API_Key_Gemini.
2. WHEN el Usuario_Administrativo activa la acción explícita de revelar sobre una API_Key_Gemini, THE Panel_Administrativo SHALL solicitar el valor completo al Backend_Administrativo (contrato de revelación pendiente de confirmación, ver sección de Supuestos).
3. WHEN el Backend_Administrativo retorna el valor completo de la API_Key_Gemini solicitada, THE Panel_Administrativo SHALL mostrar dicho valor únicamente para esa key y mientras el Usuario_Administrativo no lo oculte.
4. WHEN el Usuario_Administrativo solicita ocultar nuevamente un valor revelado, THE Panel_Administrativo SHALL volver a mostrar la key en su estado enmascarado.
5. THE Panel_Administrativo SHALL evitar incluir el valor completo de cualquier API_Key_Gemini en el marcado HTML inicial o en el código JavaScript entregado al navegador antes de la acción explícita de revelar.
6. IF la solicitud de revelar el valor completo falla, THEN THE Panel_Administrativo SHALL mostrar un mensaje de error y mantener la key en su estado enmascarado.

### Requirement 12: Eliminación de API keys Gemini con confirmación y protección de la última key activa

**User Story:** Como Usuario_Administrativo, quiero eliminar una API_Key_Gemini que ya no necesito, sin arriesgarme a dejar el chatbot sin ninguna key disponible.

#### Acceptance Criteria

1. WHEN el Usuario_Administrativo activa la acción de eliminar sobre una API_Key_Gemini, THE Panel_Administrativo SHALL mostrar una solicitud de confirmación antes de enviar la eliminación al Backend_Administrativo.
2. WHEN el Usuario_Administrativo confirma la eliminación, THE Panel_Administrativo SHALL solicitar la eliminación completa de esa API_Key_Gemini al Backend_Administrativo (contrato de eliminación pendiente de confirmación, ver sección de Supuestos).
3. IF la API_Key_Gemini seleccionada para eliminar es la última key activa disponible en la Cadena_Fallback, THEN THE Panel_Administrativo SHALL impedir la eliminación, mostrar un mensaje explicando que al menos una key activa debe permanecer disponible, y mantener el listado visible actualizado de forma consistente con dicho bloqueo, en lugar de aplicar una prevención silenciosa sin cambios perceptibles en la interfaz.
4. WHEN una API_Key_Gemini se elimina exitosamente, THE Panel_Administrativo SHALL actualizar el listado visible para reflejar su ausencia sin afectar el nombre, el valor ni el orden de las demás API_Keys_Gemini.
5. WHILE la solicitud de eliminación está en curso, THE Panel_Administrativo SHALL deshabilitar el control de confirmación de eliminación y mostrar un indicador de carga.
6. IF la solicitud de eliminación falla, THEN THE Panel_Administrativo SHALL mostrar un mensaje de error y conservar la API_Key_Gemini en el listado visible.

### Requirement 13: Panel de información de Pinecone en modo estrictamente de lectura

**User Story:** Como Usuario_Administrativo, quiero consultar el estado del índice Pinecone, para diagnosticar el sistema RAG sin poder alterar sus datos.

#### Acceptance Criteria

1. WHEN el Usuario_Administrativo abre el Panel_Pinecone, THE Panel_Administrativo SHALL solicitar la información de Pinecone al Backend_Administrativo (contrato de consulta pendiente de confirmación, ver sección de Supuestos).
2. THE Panel_Pinecone SHALL mostrar, cuando el Backend_Administrativo la proporcione, la siguiente información: estado de conexión, nombre del índice, host del índice sin exponer la API key de Pinecone, dimensiones del índice, métrica utilizada, cantidad aproximada de vectores, namespaces existentes, campos de metadata detectados y fecha de la última consulta exitosa.
3. IF el Backend_Administrativo no proporciona alguno de los datos listados en el criterio anterior, incluyendo el caso en que no retorne ningún dato en absoluto, THEN THE Panel_Pinecone SHALL mostrar "No disponible" para cada uno de esos datos de forma individual, en lugar de mostrar un estado vacío genérico o inferir o inventar dichos datos.
4. THE Panel_Pinecone SHALL operar exclusivamente en modo de lectura, sin ofrecer controles para crear, modificar o eliminar índices, vectores o metadata de Pinecone.
5. WHILE la información de Pinecone se está cargando con un tiempo de carga perceptible, THE Panel_Pinecone SHALL mostrar un indicador de carga; WHERE dicha información se obtiene de forma instantánea, por ejemplo desde caché, THE Panel_Pinecone SHALL poder omitir el indicador de carga.
6. IF la consulta al Backend_Administrativo para obtener información de Pinecone falla, THEN THE Panel_Pinecone SHALL mostrar el mensaje de error disponible junto con la fecha del intento fallido y un control para reintentar la consulta.

### Requirement 14: Panel de sync-state en modo estrictamente de lectura

**User Story:** Como Usuario_Administrativo, quiero consultar el estado de sincronización de cada fuente registrada en Sync_State, para conocer si la información del chatbot está actualizada.

#### Acceptance Criteria

1. WHEN el Usuario_Administrativo abre el Panel_Sync_State, THE Panel_Administrativo SHALL solicitar la información de Sync_State al Backend_Administrativo (contrato de consulta pendiente de confirmación, ver sección de Supuestos).
2. THE Panel_Sync_State SHALL mostrar, para cada fuente registrada en Sync_State, el nombre de la fuente, la fecha de la última sincronización registrada, el total procesado registrado, el último identificador procesado cuando exista, y el estado derivado de la fuente.
3. THE Panel_Sync_State SHALL clasificar el estado derivado de cada fuente entre, al menos, correcto, pendiente, nunca ejecutado o error, según lo reportado por Sync_State.
4. WHERE Sync_State registra un error para una fuente, THE Panel_Sync_State SHALL mostrar el mensaje de error disponible asociado a esa fuente.
5. IF un dato de una fuente no está presente en Sync_State, THEN THE Panel_Sync_State SHALL mostrar "No disponible" para ese dato en lugar de inferirlo o inventarlo.
6. THE Panel_Sync_State SHALL operar exclusivamente en modo de lectura, ocultando por completo -en lugar de deshabilitar o mostrar en gris- cualquier control para iniciar, pausar, reintentar o cancelar sincronizaciones.
7. THE Panel_Sync_State SHALL evitar el uso de la tabla `unal-chatbot-documents` como fuente de cualquier dato mostrado.
8. WHILE la información de Sync_State se está cargando, THE Panel_Sync_State SHALL mostrar un indicador de carga.
9. THE Panel_Sync_State SHALL mantener siempre visible un control de reintento de la consulta a Sync_State, sin importar si la consulta anterior fue exitosa o fallida; IF la consulta al Backend_Administrativo para obtener información de Sync_State falla, THEN THE Panel_Sync_State SHALL además mostrar un mensaje de error junto con dicho control.

### Requirement 15: Diseño responsive

**User Story:** Como visitante o Usuario_Administrativo, quiero usar el chat y el panel desde escritorio o móvil, para acceder al sistema desde cualquier dispositivo.

#### Acceptance Criteria

1. THE Frontend_Estatico SHALL adaptar la disposición del Chat_Publico y del Panel_Administrativo a distintos anchos de pantalla, incluidos anchos representativos de dispositivos móviles y de escritorio.
2. WHILE el ancho de la ventana del navegador es igual o menor al punto de quiebre móvil definido en el diseño visual, THE Frontend_Estatico SHALL presentar los controles de entrada, envío y navegación en una disposición utilizable sin desplazamiento horizontal.
3. THE Panel_Administrativo SHALL mantener utilizables los listados de API_Keys_Gemini, del Panel_Pinecone y del Panel_Sync_State en anchos de pantalla móviles, incluyendo mecanismos de desplazamiento o reflujo cuando el contenido exceda el ancho disponible.
4. THE Frontend_Estatico SHALL mantener el texto y los controles interactivos en un tamaño legible y accionable en pantallas táctiles sin requerir zoom manual.

### Requirement 16: Accesibilidad

**User Story:** Como visitante o Usuario_Administrativo que utiliza tecnología asistiva o navegación por teclado, quiero poder operar el chat y el panel sin depender exclusivamente del mouse o de la percepción visual, para acceder al sistema en igualdad de condiciones.

#### Acceptance Criteria

1. THE Frontend_Estatico SHALL permitir que todos los controles interactivos del Chat_Publico y del Panel_Administrativo sean alcanzables y operables mediante navegación por teclado.
2. THE Frontend_Estatico SHALL asociar una etiqueta de texto perceptible por tecnología asistiva a cada campo de entrada, botón e indicador de estado relevante.
3. WHEN el foco de teclado se ubica sobre un control interactivo, THE Frontend_Estatico SHALL mostrar una indicación visual perceptible del elemento enfocado, incluso si la navegación completa por teclado aún no está totalmente implementada en todas las vistas.
4. WHEN el Chat_Publico o el Panel_Administrativo muestran un mensaje de error, de éxito o de carga, THE Frontend_Estatico SHALL comunicar dicho mensaje de forma perceptible por tecnología asistiva, no únicamente mediante color.
5. THE Frontend_Estatico SHALL apuntar a cumplir un nivel de conformidad WCAG 2.1 AA en los criterios aplicables a una aplicación web estática de este alcance.
6. THE Frontend_Estatico SHALL requerir una validación manual final con tecnología asistiva y revisión experta de accesibilidad antes de considerar cumplido el nivel de conformidad WCAG referido, dado que las verificaciones automatizadas no son suficientes para certificarlo.

### Requirement 17: Seguridad y manejo de secretos en el navegador

**User Story:** Como responsable de seguridad del sistema, quiero la garantía de que ningún secreto viaje ni se almacene en el navegador fuera de lo estrictamente necesario, para proteger las credenciales del sistema RAG.

#### Acceptance Criteria

1. THE Frontend_Estatico SHALL evitar incluir API_Keys_Gemini, API keys de Pinecone, credenciales de AWS, credenciales de Google OAuth o cualquier otro secreto dentro del código fuente, del bundle entregado al navegador o de cualquier archivo estático servido públicamente.
2. THE Frontend_Estatico SHALL evitar almacenar la Clave_Compartida, tokens persistentes de Sesion_Administrativa o cualquier valor completo de API_Key_Gemini en localStorage, sessionStorage o cookies del navegador.
3. WHERE el Panel_Administrativo mantiene en memoria un token de Sesion_Administrativa mientras la sesión está activa, THE Panel_Administrativo SHALL eliminar ese token de la memoria del navegador cuando la sesión finalice por expiración, por cierre manual o por respuesta de no autorizado; se acepta que dicho token permanezca en memoria si el navegador se cierra o falla inesperadamente antes de ejecutar esa eliminación, caso en el cual la expiración del lado del Backend_Administrativo actúa como mecanismo de respaldo, sin que esto constituya una excepción al Requisito 17.2.
4. THE Frontend_Estatico SHALL enviar toda comunicación con el Backend_Administrativo y con el Backend_RAG exclusivamente mediante HTTPS.
5. THE Panel_Administrativo SHALL mostrar el valor completo de una API_Key_Gemini únicamente como resultado de la acción explícita de revelar descrita en el Requisito 11, y en ningún otro contexto.
6. IF el código fuente del Frontend_Estatico es inspeccionado sin conocer la Clave_Compartida ni contar con una Sesion_Administrativa válida, THEN THE Frontend_Estatico SHALL no revelar ningún dato administrativo ni secreto almacenado en el backend.

### Requirement 18: Confirmación explícita de contratos de API administrativos pendientes

**User Story:** Como equipo de diseño e implementación, quiero que el documento de requisitos deje explícita la necesidad de confirmar cada contrato de API administrativo antes de diseñarlo, para no construir sobre supuestos no validados.

#### Acceptance Criteria

1. THE Requirements_Document SHALL identificar como pendiente de confirmación el contrato de la operación de login administrativo, incluyendo su formato de solicitud, su formato de respuesta y el mecanismo de expiración de 3 horas.
2. THE Requirements_Document SHALL identificar como pendiente de confirmación el contrato de las operaciones de listar, agregar, revelar y eliminar API_Keys_Gemini.
3. THE Requirements_Document SHALL identificar como pendiente de confirmación el contrato de la operación de consulta de información de Pinecone.
4. THE Requirements_Document SHALL identificar como pendiente de confirmación el contrato de la operación de consulta de Sync_State.
5. THE Requirements_Document SHALL evitar describir campos, endpoints, códigos de estado o estructuras de respuesta específicos para las operaciones administrativas como si fueran contratos confirmados, dejando esa definición para el documento de diseño posterior a la confirmación con el equipo de backend.

## Supuestos y Preguntas Bloqueantes

Los siguientes puntos no están confirmados por el backend actual. Se documentan como supuestos de trabajo o como preguntas bloqueantes que deben resolverse antes o durante la fase de diseño. Ningún requisito de la sección anterior debe interpretarse como una afirmación de que estos contratos ya existen.

### Contratos de API pendientes de confirmación

1. **Login administrativo**: no está confirmado el formato exacto de la solicitud (por ejemplo, si se envían `username` y `password`/`shared_key` como campos separados), el formato de la respuesta exitosa, el tipo de credencial de sesión retornada (token, cookie de sesión, u otro mecanismo), ni si la expiración de 3 horas es controlada por el backend, por el frontend, o por ambos.
2. **Listado de API_Keys_Gemini**: no está confirmado el endpoint, ni los campos exactos que identifican nombre, estado (activa/inactiva/fallback) y posición en la Cadena_Fallback de cada key.
3. **Agregar API_Key_Gemini**: no está confirmado el endpoint, el formato exacto de la solicitud, la convención exacta de nomenclatura automática (se asume una convención tipo `gemini-api-key`, `gemini-api-key-2`, etc., pendiente de confirmación), ni el formato de la respuesta de error para nombres duplicados.
4. **Revelar valor completo de una API_Key_Gemini**: no está confirmado el endpoint, ni si esta acción requiere una re-autenticación adicional (por ejemplo, volver a solicitar la Clave_Compartida) además de una Sesion_Administrativa activa. Este documento asume que una Sesion_Administrativa activa es suficiente, sujeto a confirmación.
5. **Eliminar API_Key_Gemini**: no está confirmado el endpoint, ni el mecanismo exacto por el cual el backend determina si una key es "la última key activa" y por lo tanto no eliminable.
6. **Consulta de información de Pinecone**: no está confirmado el endpoint, ni cuáles de los campos listados en el Requisito 13 están realmente disponibles desde el backend actual.
7. **Consulta de Sync_State**: no está confirmado el endpoint, ni el esquema exacto de los registros de Sync_State (nombres de fuentes disponibles, formato de fechas, valores posibles del estado derivado).
8. **Fuentes en la respuesta del chat**: no está confirmado si el Backend_RAG retorna información de fuentes junto con la respuesta, ni en qué formato. El Requisito 4 contempla ambos casos (con y sin fuentes) para no forzar un contrato no confirmado.
9. **Códigos HTTP y formato de errores**: no está confirmado el formato estándar de error (por ejemplo, un campo `error` o `message`) que use el Backend_Administrativo y el Backend_RAG, lo cual afecta cómo el frontend interpreta y muestra los mensajes de error.
10. **Origen CORS definitivo**: no está confirmado el dominio final desde el cual se servirá el Frontend_Estatico, lo cual es necesario para la configuración de CORS del backend.
11. **Nombre final y URL de despliegue del frontend**: no están confirmados.
12. **Límite de intentos de login**: no está confirmado si el Backend_Administrativo aplica bloqueo temporal o límite de intentos fallidos de inicio de sesión; este documento no asume ningún mecanismo de bloqueo por intentos.

### Supuestos de trabajo asumidos para poder redactar este documento

- Se asume que existe un mecanismo (a definir en diseño) para que el Panel_Administrativo determine cuándo han transcurrido las 3 horas de la Sesion_Administrativa, ya sea mediante un valor de expiración retornado por el backend o mediante un cálculo local basado en el momento de inicio de sesión.
- Se asume que el estado "activa/inactiva/fallback" de una API_Key_Gemini es un dato que el Backend_Administrativo puede calcular y retornar, sin que el frontend deba inferirlo.
- Se asume que la determinación de cuál es "la última key activa" (para bloquear su eliminación) es responsabilidad del Backend_Administrativo, y que el frontend refleja esa decisión en lugar de calcularla de forma independiente.
- Se asume que el nivel de conformidad de accesibilidad objetivo es WCAG 2.1 AA, salvo que el equipo del proyecto indique un nivel distinto.

Estos supuestos y preguntas deben resolverse o confirmarse explícitamente antes de convertir este documento en decisiones de diseño técnico definitivas.
