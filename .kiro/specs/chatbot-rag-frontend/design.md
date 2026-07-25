# Design Document

## Overview

Este documento describe el diseño técnico del `Frontend_Estatico` del chatbot RAG de la Universidad Nacional de Colombia, compuesto por dos áreas de aplicación independientes servidas desde el mismo conjunto de archivos estáticos (HTML/CSS/JS, sin backend propio):

1. **Sitio_Publico**: contiene el `Chat_Publico`, accesible sin autenticación, que consulta al `Backend_RAG` usando su comportamiento general (sin selector de fuentes ni filtros).
2. **Panel_Administrativo**: sección autenticada (login con usuario fijo + `Clave_Compartida`, sesión de 3 horas) que ofrece:
   - Un `Dashboard_Administrativo` de solo consulta.
   - Gestión de `API_Keys_Gemini` (listar, agregar con nombre automático anti-duplicados, revelar valor completo, eliminar con confirmación y protección de la última key activa) como una `Cadena_Fallback` ordenada.
   - Un `Panel_Pinecone` de información en modo estrictamente lectura.
   - Un `Panel_Sync_State` de información en modo estrictamente lectura.

El diseño se basa íntegramente en `requirements.md` (18 Requirements aprobados). Ningún contrato de API administrativo se trata como confirmado: cada operación contra el `Backend_Administrativo` se documenta como una **interfaz funcional** (forma esperada de la solicitud/respuesta a alto nivel) marcada explícitamente **"pendiente de confirmación"**, sin inventar endpoints, campos exactos ni códigos HTTP, en línea con el Requirement 18.

### Objetivos de diseño

- Separación estricta de responsabilidades entre Sitio_Publico y Panel_Administrativo, tanto a nivel de navegación como de estado de aplicación.
- Cero secretos persistidos en el navegador: ni `Clave_Compartida`, ni token de `Sesion_Administrativa`, ni valores completos de `API_Key_Gemini` en `localStorage`, `sessionStorage` o cookies. El único lugar donde puede existir un token de sesión es la memoria en tiempo de ejecución de la aplicación (estado in-memory de la SPA).
- Todas las secciones de solo lectura (`Panel_Pinecone`, `Panel_Sync_State`, `Dashboard_Administrativo`) muestran exactamente lo que retorna el backend, sin inferir ni fabricar datos ausentes ("No disponible" explícito).
- Diseño responsive y accesible (WCAG 2.1 AA como objetivo), con la aclaración de que la validación final de accesibilidad requiere pruebas manuales con tecnología asistiva y revisión experta (Requirement 16.6), y que este documento no sustituye esa validación.
- No se propone ningún contrato de API como definitivo. Las formas de solicitud/respuesta descritas aquí son **interfaces funcionales de trabajo**, útiles para implementar el frontend contra un backend simulado (mock) mientras se confirma el contrato real con el equipo de backend.

### Fuera de alcance (heredado de requirements.md)

Selector de fuentes o filtros RAG en el chat público; controles o lógica de sincronización en el panel; administración de API keys de Pinecone, credenciales AWS o Google OAuth desde el panel; escritura/modificación/eliminación en Pinecone; uso de `unal-chatbot-documents` como fuente de métricas; roles administrativos diferenciados.

---

## Architecture

### Arquitectura de información

El `Frontend_Estatico` se modela como **dos aplicaciones lógicas independientes** que comparten el mismo despliegue estático pero no comparten estado de sesión, componentes de UI sensibles, ni rutas:

- **App Pública** (`/`): solo el `Chat_Publico`. No importa ni referencia ningún módulo del Panel_Administrativo (evita que el bundle público incluya código o strings relacionados con datos administrativos, en línea con 1.4).
- **App Administrativa** (`/admin/*`): incluye la pantalla de login, el `Dashboard_Administrativo`, la gestión de `API_Keys_Gemini`, el `Panel_Pinecone` y el `Panel_Sync_State`.

Esta separación puede implementarse como dos puntos de entrada/bundles separados o como un único bundle con separación estricta de módulos y una guardia de enrutamiento; en cualquier caso, el requisito de diseño no negociable es que **ninguna ruta bajo `/admin/*` renderice contenido administrativo sin una `Sesion_Administrativa` válida**, sin importar si el acceso ocurre por navegación interna o por carga directa de la URL (Requirement 1.3, 1.5).

```mermaid
graph TB
    subgraph Navegador["Navegador del visitante / Usuario_Administrativo"]
        subgraph Publico["App Pública ( / )"]
            Chat[Chat_Publico]
        end
        subgraph Admin["App Administrativa ( /admin/* )"]
            Login[Pantalla de Login]
            Guard[Guardia de Sesión]
            Dash[Dashboard_Administrativo]
            Keys[Gestión API_Keys_Gemini]
            Pine[Panel_Pinecone]
            Sync[Panel_Sync_State]
            SessionStore[("Estado de sesión\nen memoria (in-memory)")]
        end
    end

    Chat -->|HTTPS| RAG[Backend_RAG]
    Login -->|HTTPS login| AdminAPI[Backend_Administrativo]
    Guard --> SessionStore
    Dash --> AdminAPI
    Keys --> AdminAPI
    Pine --> AdminAPI
    Sync --> AdminAPI
    AdminAPI --> GeminiChain[Cadena_Fallback Gemini]
    AdminAPI --> PineconeIdx[(Índice Pinecone)]
    AdminAPI --> SyncStateSrc[(Sync_State)]

    Guard -.bloquea si no hay sesión válida.-> Login

### Enrutamiento

| Ruta | App | Contenido | Autenticación |
|---|---|---|---|
| `/` | Pública | `Chat_Publico` | Ninguna |
| `/admin/login` | Administrativa | Formulario de login | Ninguna (redirige a `/admin` si ya hay sesión válida) |
| `/admin` | Administrativa | `Dashboard_Administrativo` | Requerida |
| `/admin/api-keys` | Administrativa | Gestión de `API_Keys_Gemini` | Requerida |
| `/admin/pinecone` | Administrativa | `Panel_Pinecone` | Requerida |
| `/admin/sync-state` | Administrativa | `Panel_Sync_State` | Requerida |

Cualquier ruta bajo `/admin/*` distinta de `/admin/login` se considera protegida. El enrutador (por ejemplo, un router del lado del cliente si se usa un framework SPA, o un guard equivalente en un enfoque multipágina) evalúa el estado de sesión **antes** de montar el componente de la ruta protegida, de modo que el contenido administrativo nunca llega a renderizarse ni a solicitar datos al `Backend_Administrativo` sin sesión válida (Requirement 1.3, 1.5).

### Manejo de estado de sesión en memoria

El estado de la `Sesion_Administrativa` vive exclusivamente en memoria de la aplicación (por ejemplo, un store/estado de módulo del lado del cliente), nunca en `localStorage`, `sessionStorage` ni cookies (Requirement 6.6, 17.2, 17.3). El modelo conceptual del estado de sesión es:

```
SesionAdministrativa (en memoria, no persistida):
  usuario: "yony-dev" | "camilo-dev"
  credencialDeSesion: valor opaco recibido del Backend_Administrativo tras login (forma exacta pendiente de confirmación)
  inicioSesion: instante local en que se registró el login exitoso
  expiraEn: inicioSesion + 3 horas (calculado localmente como respaldo; si el Backend_Administrativo retorna un instante de expiración explícito, se usa ese valor con preferencia sobre el cálculo local, sujeto a confirmación del contrato de login)
```

Una función pura `esSesionValida(sesion, instanteActual)` determina la validez: `instanteActual < sesion.expiraEn`. Esta función se evalúa:
- De forma perezosa, antes de cada solicitud administrativa y antes de montar cualquier ruta protegida.
- De forma activa, mediante un temporizador que dispara la expiración automáticamente al llegar a `expiraEn`, sin esperar a que el Usuario_Administrativo interactúe (Requirement 7.2, 7.3).

Al finalizar la sesión por cualquiera de las tres causas (expiración, cierre manual, respuesta de no autorizado del `Backend_Administrativo`), el estado completo de `SesionAdministrativa` se reemplaza por un valor vacío/nulo en la misma operación síncrona, de modo que ninguna credencial de sesión permanece accesible en memoria después de ese punto (Requirement 7.7, 17.3). Se acepta, como excepción documentada en requirements.md, que el token permanezca en memoria si el proceso del navegador termina abruptamente antes de ejecutar esa limpieza; la expiración del lado del `Backend_Administrativo` actúa como respaldo en ese caso.

### Guardas de ruta

La guarda de ruta administrativa (`Guard` en el diagrama anterior) es una función pura de la forma `puedeAccederARutaProtegida(sesion, instanteActual) -> boolean`, reutilizada de forma idéntica para cada una de las rutas protegidas (`/admin`, `/admin/api-keys`, `/admin/pinecone`, `/admin/sync-state`) y para cada acción sensible dentro de ellas (por ejemplo, revelar una `API_Key_Gemini`, Requirement 11.1). Al evaluar `false`, la guarda redirige a `/admin/login` sin montar ni solicitar datos del componente protegido, sin importar si el intento de acceso ocurrió por navegación interna o por carga directa de la URL.

### Flujo de datos por operación

```mermaid
sequenceDiagram
    participant V as Visitante
    participant Chat as Chat_Publico
    participant RAG as Backend_RAG

    V->>Chat: escribe y envía pregunta
    Chat->>Chat: valida (no vacía tras trim)
    Chat->>RAG: solicitud con la pregunta (HTTPS, sin selector de fuentes)
    RAG-->>Chat: respuesta (texto + fuentes opcionales) o error
    Chat->>V: muestra respuesta/error y re-habilita envío
```

```mermaid
sequenceDiagram
    participant A as Usuario_Administrativo
    participant Panel as Panel_Administrativo
    participant Guard as Guardia de Sesión
    participant Admin as Backend_Administrativo

    A->>Panel: navega a ruta protegida
    Panel->>Guard: puedeAccederARutaProtegida(sesion, ahora)
    alt sesión válida
        Guard-->>Panel: true
        Panel->>Admin: solicitud administrativa (HTTPS)
        Admin-->>Panel: datos o no-autorizado
        alt no autorizado
            Panel->>Panel: cierra sesión, limpia memoria
            Panel->>A: muestra login con aviso de cierre involuntario
        else datos
            Panel->>A: renderiza sección con los datos recibidos
        end
    else sesión inválida
        Guard-->>Panel: false
        Panel->>A: muestra login (sin llamar a Admin)
    end
```

---

## Components and Interfaces

Convención usada en esta sección: cada operación contra el `Backend_Administrativo` o el `Backend_RAG` se describe como una **interfaz funcional** (qué necesita enviarse conceptualmente y qué se espera recibir conceptualmente), etiquetada **"Contrato: pendiente de confirmación"**. No se define ningún endpoint, verbo HTTP, nombre de campo, código de estado ni forma de payload como definitivo. Ver "Contratos de API pendientes de confirmación (resumen)" al final de este documento y la sección de Supuestos y Preguntas Bloqueantes de `requirements.md`.

Para aislar estos contratos no confirmados del resto de la aplicación, todo acceso a datos externos pasa por una **capa de adaptador/cliente HTTP** (`ClienteRAG` y `ClienteAdministrativo`), de modo que cuando el equipo de backend confirme los contratos reales, el ajuste se concentre en esa capa sin tocar los componentes de UI. Ningún componente de UI construye URLs, encabezados de autenticación ni cuerpos de solicitud directamente.

### Chat_Publico

**Responsabilidad**: permitir a cualquier visitante enviar preguntas al `Backend_RAG` y visualizar el ciclo de vida completo de cada pregunta.

**Estado local** (por mensaje, dentro de una lista de mensajes del área de chat):

```
MensajeChat:
  id: identificador local (generado en el frontend, no depende del backend)
  autor: "visitante" | "asistente"
  texto: string
  estado: "enviado" | "cargando" | "respondido" | "error"
  fuentes: lista opcional de referencias (solo presente si el Backend_RAG las incluyó)
  mensajeError: string opcional (mensaje curado, nunca el detalle técnico crudo)
```

**Estados de la interfaz** (Requirements 2, 3, 4, 5):
- **Inicial**: área de mensajes vacía + mensaje introductorio del asistente + input habilitado + control de envío deshabilitado mientras el input esté vacío o sea solo espacios en blanco.
- **Envío**: al enviar, se agrega un `MensajeChat` de autor "visitante" y se crea un `MensajeChat` de autor "asistente" en estado "cargando".
- **Carga**: el mensaje "asistente" en estado "cargando" muestra un indicador visual; el control de envío global se deshabilita mientras exista al menos un mensaje en "cargando".
- **Respuesta**: el mensaje "asistente" transiciona a "respondido", mostrando `texto` y, si están presentes, `fuentes`. El control de envío se re-habilita.
- **Error**: el mensaje "asistente" transiciona a "error" con `mensajeError` curado (nunca el detalle crudo del backend) y expone un control de reintento y un control de descarte.
- **Reintento**: reutiliza el `texto` original de la pregunta del visitante asociada y repite el mismo flujo de envío/carga/respuesta/error.

**Interfaz de datos consumida — `ClienteRAG.preguntar(texto)`**
- Envía: la pregunta del visitante como texto plano, sin selector de fuentes ni filtros adicionales.
- Espera recibir: el texto de la respuesta del asistente, y opcionalmente una lista de fuentes asociadas.
- Contrato: **pendiente de confirmación** (forma exacta de la solicitud/respuesta y si el Backend_RAG retorna fuentes, ver Supuestos #8 de requirements.md).

### LoginForm

**Responsabilidad**: capturar usuario y clave, invocar el login y comunicar el resultado sin distinguir cuál campo falló.

**Props/estado**: `usuario` (string), `clave` (string), `enviando` (boolean), `mensajeError` (string opcional, genérico).

**Interfaz de datos consumida — `ClienteAdministrativo.iniciarSesion(usuario, clave)`**
- Envía: el nombre de usuario y la clave ingresados.
- Espera recibir: una indicación de éxito con una credencial de sesión opaca (y, opcionalmente, un instante de expiración), o una indicación de fallo genérica (sin distinguir usuario inválido de clave inválida).
- Contrato: **pendiente de confirmación** (formato de solicitud, formato de respuesta, tipo de credencial de sesión y mecanismo de expiración de 3 horas — ver Supuestos #1).

### Dashboard_Administrativo

**Responsabilidad**: mostrar accesos a las tres secciones administrativas y un resumen de solo consulta de cada una, sin controles de mutación.

**Estado local**: tres subestados independientes (`resumenKeys`, `resumenPinecone`, `resumenSync`), cada uno con su propio ciclo `cargando | listo | error`, para que el fallo de una sección no bloquee a las demás (Requirement 8.5).

**Interfaz de datos consumida**: reutiliza las mismas operaciones de listado/consulta descritas para `GestionApiKeysGemini`, `Panel_Pinecone` y `Panel_Sync_State` (no define un endpoint de resumen propio salvo que el backend lo ofrezca; en ausencia de confirmación, el Dashboard puede componerse a partir de las mismas tres consultas).

### GestionApiKeysGemini

**Responsabilidad**: listar, agregar, revelar y eliminar `API_Key_Gemini` dentro de la `Cadena_Fallback`.

**Estado local**:

```
EstadoGestionKeys:
  listado: lista de ApiKeyGemini (ver Data Models) | vacía
  cargandoListado: boolean
  errorListado: string opcional
  formularioAgregar: { valor: string, nombre: string opcional, enviando: boolean, errorValidacion: string opcional, errorServidor: string opcional }
  keyReveladaId: identificador opcional de la única key con valor completo visible
  confirmacionEliminar: identificador opcional de la key pendiente de confirmación de borrado
  eliminando: boolean
```

**Sub-componentes**:
- **ListadoApiKeys**: renderiza nombre, estado enmascarado/revelado y posición en la cadena para cada key (Requirement 9). Muestra indicador de carga o error+reintento según `cargandoListado`/`errorListado`.
- **FormularioAgregarApiKey**: campo obligatorio de valor + campo opcional de nombre; valida localmente que el valor no sea vacío/solo espacios antes de invocar al backend (Requirement 10.4); conserva los valores ingresados si la solicitud falla (Requirement 10.8).
- **AccionRevelarApiKey**: botón por key que alterna entre "revelar" y "ocultar"; nunca muestra el valor completo antes de la respuesta explícita del backend (Requirement 11).
- **AccionEliminarApiKey**: botón por key que abre un `ModalConfirmacion` compartido; si el backend indica que es la última key activa, muestra el mensaje de bloqueo en lugar de eliminar (Requirement 12.3).

**Interfaces de datos consumidas**:
- `ClienteAdministrativo.listarApiKeysGemini()` → lista de `ApiKeyGemini`. Contrato: **pendiente de confirmación** (Supuestos #2).
- `ClienteAdministrativo.agregarApiKeyGemini(valor, nombreOpcional)` → la key creada (con nombre final asignado por el backend si no se especificó uno) o un error específico de nombre duplicado. Contrato: **pendiente de confirmación**, incluida la convención de nombre automático (Supuestos #3).
- `ClienteAdministrativo.revelarApiKeyGemini(id)` → el valor completo de esa key únicamente. Contrato: **pendiente de confirmación**, incluido si requiere reautenticación adicional (Supuestos #4).
- `ClienteAdministrativo.eliminarApiKeyGemini(id)` → confirmación de eliminación, o una indicación de que es la última key activa. Contrato: **pendiente de confirmación**, incluido el mecanismo para determinar "última key activa" (Supuestos #5; se asume que esta determinación es responsabilidad del backend).

### Panel_Pinecone

**Responsabilidad**: mostrar información de solo lectura del índice Pinecone.

**Estado local**: `InfoPinecone` (ver Data Models) con ciclo `cargando | listo | error`, más `fechaUltimoIntento` y `fechaUltimaConsultaExitosa`.

**Interfaz de datos consumida — `ClienteAdministrativo.consultarPinecone()`**
- Envía: ninguna entrada más allá de la credencial de sesión.
- Espera recibir: los campos descritos en Data Models, cualquiera de los cuales puede estar ausente.
- Contrato: **pendiente de confirmación** (Supuestos #6). Este panel **no expone ningún método de escritura**; la capa `ClienteAdministrativo` no implementa ninguna operación de mutación hacia Pinecone (Requirement 13.4).

### Panel_Sync_State

**Responsabilidad**: mostrar el estado de sincronización de cada fuente registrada, en modo estrictamente lectura.

**Estado local**: lista de `RegistroSyncState` (ver Data Models) con ciclo `cargando | listo | error`; el control de reintento se muestra siempre, independientemente del resultado (Requirement 14.9).

**Interfaz de datos consumida — `ClienteAdministrativo.consultarSyncState()`**
- Envía: ninguna entrada más allá de la credencial de sesión.
- Espera recibir: una lista de registros de sincronización por fuente.
- Contrato: **pendiente de confirmación** (Supuestos #7). Al igual que `Panel_Pinecone`, esta capa no implementa ninguna operación de mutación hacia `Sync_State` (Requirement 14.6).

### Componentes compartidos

- **IndicadorCarga**: spinner/skeleton reutilizado por todas las secciones con estado `cargando`; incluye texto accesible (Requirement 16.4).
- **BannerError**: mensaje de error curado + control de reintento opcional; comunicado por texto, no solo por color (Requirement 16.4, 5.2).
- **BannerExito**: confirmación de acciones exitosas (ej. key agregada) con auto-descarte o descarte manual.
- **ModalConfirmacion**: usado por `AccionEliminarApiKey`; deshabilita su control de confirmación mientras la solicitud está en curso (Requirement 12.5).
- **GuardaDeSesion**: envuelve cada ruta protegida; implementa `puedeAccederARutaProtegida` descrito en Architecture.
- **ClienteRAG / ClienteAdministrativo**: capa de adaptador HTTP única responsable de toda comunicación por HTTPS con `Backend_RAG` y `Backend_Administrativo` respectivamente; punto único de ajuste una vez se confirmen los contratos reales.

---

## Data Models

Todos los campos marcados como opcionales lo son porque su disponibilidad depende de un contrato de `Backend_Administrativo` o `Backend_RAG` aún no confirmado (ver Supuestos y Preguntas Bloqueantes en `requirements.md`). Cuando un campo esperado no está presente en la respuesta, el frontend lo representa explícitamente como "No disponible" en la UI en lugar de omitirlo silenciosamente o inferir un valor (Requirement 13.3, 14.5).

### SesionAdministrativa (en memoria únicamente)

```
SesionAdministrativa:
  usuario: "yony-dev" | "camilo-dev"
  credencialDeSesion: valor opaco (forma exacta pendiente de confirmación)
  inicioSesion: instante local (timestamp)
  expiraEn: instante local (timestamp) = inicioSesion + 3 horas,
            o el instante de expiración retornado por el backend si el contrato de login lo provee (pendiente de confirmación)
```

No persiste en `localStorage`, `sessionStorage` ni cookies. No tiene representación serializada fuera de la memoria del proceso de la aplicación.

### ApiKeyGemini

```
ApiKeyGemini:
  id: identificador (forma exacta pendiente de confirmación)
  nombre: string (asignado por el usuario o automáticamente por el backend)
  estado: "activa" | "inactiva" | "fallback" (vocabulario exacto pendiente de confirmación; se asume que el backend calcula este valor, no el frontend)
  posicionEnCadena: número entero que indica el orden relativo dentro de la Cadena_Fallback
  valorEnmascarado: representación parcial/enmascarada mostrada por defecto
  valorCompleto: string opcional — solo se puebla en memoria tras una acción explícita de revelar exitosa; nunca se incluye en el estado inicial ni se persiste
  esUltimaKeyActiva: boolean opcional — se asume que el backend indica esta condición (ver Supuestos, "se asume que la determinación de cuál es la última key activa es responsabilidad del Backend_Administrativo")
```

### InfoPinecone

```
InfoPinecone:
  estadoConexion: string opcional
  nombreIndice: string opcional
  host: string opcional (nunca incluye la API key de Pinecone)
  dimensiones: número opcional
  metrica: string opcional
  cantidadVectoresAproximada: número opcional
  namespaces: lista opcional de strings
  camposMetadataDetectados: lista opcional de strings
  fechaUltimaConsultaExitosa: instante opcional
  fechaUltimoIntento: instante opcional (se puebla también en caso de fallo)
  mensajeError: string opcional (solo presente si la última consulta falló)
```

Nota: ninguno de estos campos se calcula ni se infiere en el frontend; cada campo ausente en la respuesta del `Backend_Administrativo` se muestra individualmente como "No disponible" (Requirement 13.3).

### RegistroSyncState

```
RegistroSyncState:
  fuente: string
  fechaUltimaSincronizacion: instante opcional
  totalProcesado: número opcional
  ultimoIdProcesado: string opcional
  estadoDerivado: "correcto" | "pendiente" | "nunca-ejecutado" | "error" | "no-disponible"
  mensajeError: string opcional (presente solo cuando estadoDerivado es "error")
```

`estadoDerivado` es una función de clasificación pura sobre el valor crudo reportado por `Sync_State`: cualquier valor no reconocido por el frontend se clasifica como "no-disponible" en lugar de asumirse como uno de los cuatro estados definidos en el Requirement 14.3, evitando inferir un estado no confirmado por el backend. Ninguno de estos registros se deriva de la tabla `unal-chatbot-documents`.

---

## Contratos de API Administrativos y Público (Resumen)

Esta sección consolida, en un solo lugar, el estado de confirmación de **todos** los contratos de API mencionados a lo largo de este documento. Ningún contrato aquí listado se considera confirmado por el equipo de backend al momento de escribir este diseño (Requirement 18, Supuestos y Preguntas Bloqueantes de `requirements.md`). Para cada operación se describe la **interfaz funcional** (qué información conceptual viaja en la solicitud y en la respuesta), sin asumir nombres de endpoint, verbos HTTP, nombres de campo ni códigos de estado reales.

| Operación | Consumidor | Entrada conceptual | Salida conceptual | Estado del contrato |
|---|---|---|---|---|
| Preguntar al asistente | `Chat_Publico` | Texto de la pregunta (sin selector de fuentes ni filtros) | Texto de respuesta + fuentes opcionales | **Por confirmar** (Supuesto #8) |
| Iniciar sesión administrativa | `LoginForm` | Usuario + clave | Credencial de sesión opaca + expiración opcional, o fallo genérico | **Por confirmar** (Supuesto #1) |
| Listar API_Keys_Gemini | `GestionApiKeysGemini` | Credencial de sesión (implícita) | Lista de `ApiKeyGemini` | **Por confirmar** (Supuesto #2) |
| Agregar API_Key_Gemini | `GestionApiKeysGemini` | Valor de la key + nombre opcional | Key creada (con nombre final) o error de nombre duplicado | **Por confirmar**, incluida la convención de nombre automático (Supuesto #3) |
| Revelar valor completo | `GestionApiKeysGemini` | Identificador de la key | Valor completo de esa key únicamente | **Por confirmar**, incluida si requiere reautenticación adicional (Supuesto #4) |
| Eliminar API_Key_Gemini | `GestionApiKeysGemini` | Identificador de la key | Confirmación de eliminación o indicación de "última key activa" | **Por confirmar**, incluido el mecanismo de detección de última key activa (Supuesto #5) |
| Consultar información de Pinecone | `Panel_Pinecone` | Credencial de sesión (implícita) | Campos descritos en `InfoPinecone`, cualquiera opcional/ausente | **Por confirmar** (Supuesto #6) |
| Consultar Sync_State | `Panel_Sync_State` | Credencial de sesión (implícita) | Lista de `RegistroSyncState` | **Por confirmar** (Supuesto #7) |
| Cierre de sesión (logout) | `Panel_Administrativo` | Credencial de sesión (implícita) | Confirmación de invalidación en backend, si el backend mantiene estado de sesión del lado del servidor | **Por confirmar** (no cubierto explícitamente en los Supuestos de `requirements.md`; se asume que, como mínimo, el frontend descarta la credencial localmente incluso si el backend no confirma la invalidación remota) |

Ningún contrato de esta tabla debe tratarse como definitivo al implementar tareas posteriores. La capa `ClienteRAG`/`ClienteAdministrativo` (ver Components and Interfaces) es el único punto de código que deberá ajustarse cuando el equipo de backend confirme cada contrato.

---

## Estados de Interfaz por Pantalla

Para cada pantalla/sección se definen los cinco estados solicitados (carga, vacío, error, éxito y sesión expirada, cuando aplica). "Sesión expirada" no aplica a `Chat_Publico` porque es una sección no autenticada.

| Pantalla | Vacío | Carga | Error | Éxito | Sesión expirada |
|---|---|---|---|---|---|
| `Chat_Publico` | Área de mensajes vacía + mensaje introductorio + input habilitado + envío deshabilitado (input vacío) | Indicador de carga en el mensaje del asistente pendiente + envío global deshabilitado | Mensaje de error curado en el mensaje del asistente + control de reintento + control de descarte | Texto de respuesta (+ fuentes si existen) + envío re-habilitado | No aplica |
| Login administrativo | Formulario vacío, sin mensajes previos | Envío deshabilitado + indicador de carga en el botón | Mensaje genérico único (no distingue campo) | Redirección inmediata al `Dashboard_Administrativo` | No aplica (esta es la pantalla mostrada al expirar) |
| `Dashboard_Administrativo` | No aplica (siempre expone los 3 accesos) | Indicador de carga independiente por sección resumida, omitido si el dato ya está disponible sin espera perceptible | Mensaje de error específico por sección, sin bloquear las demás | Resumen poblado por sección | Redirección instantánea a login vía guardia de sesión, sin solicitar datos |
| Gestión de `API_Keys_Gemini` (listado) | Mensaje "No hay API keys configuradas" + formulario de agregar visible | Indicador de carga en lugar de lista vacía | Mensaje de error + control de reintento | Listado poblado con nombre, estado, orden y valor enmascarado | Cierre de sesión automático (401) + redirección a login |
| Formulario de agregar key | Campos vacíos por defecto | Envío deshabilitado + indicador de carga | Mensaje de validación (vacío) o de nombre duplicado, o error de servidor; valores ingresados se conservan | Confirmación de éxito + listado actualizado sin recarga manual | Igual que arriba |
| Acción de revelar key | No aplica | Estado "revelando" en la fila de esa key | Mensaje de error + la key permanece enmascarada | Valor completo visible únicamente para esa key | Igual que arriba |
| Acción de eliminar key | No aplica | Modal de confirmación con su control deshabilitado | Mensaje de error + la key permanece en el listado, o mensaje de bloqueo si es la última key activa | Key removida del listado visible | Igual que arriba |
| `Panel_Pinecone` | No aplica (todos los campos ausentes se muestran individualmente como "No disponible") | Indicador de carga, omitible si la respuesta es instantánea/caché | Mensaje de error + fecha del intento fallido + control de reintento | Campos poblados (con "No disponible" en los ausentes) | Cierre de sesión automático (401) + redirección a login |
| `Panel_Sync_State` | Mensaje "No hay fuentes registradas" (si la lista viene vacía) + control de reintento siempre visible | Indicador de carga | Mensaje de error + control de reintento (control presente también en éxito) | Tabla de fuentes con estado derivado por fuente | Cierre de sesión automático (401) + redirección a login |

---

## Reglas de Seguridad y Manejo de Secretos

Estas reglas son transversales a todo el `Frontend_Estatico` y deben respetarse en la implementación de cualquier tarea posterior:

1. **Cero secretos en el bundle**: el proceso de build no debe incluir `API_Keys_Gemini`, API keys de Pinecone, credenciales de AWS, credenciales de Google OAuth ni la `Clave_Compartida` en ningún archivo HTML, CSS o JS servido públicamente. Esto se verifica como una comprobación de build (smoke check), no como una prueba con datos variables (Requirement 17.1).
2. **Cero secretos en almacenamiento persistente del navegador**: `localStorage`, `sessionStorage` y cookies nunca contienen la `Clave_Compartida`, ningún token/credencial de `Sesion_Administrativa`, ni el valor completo de ninguna `API_Key_Gemini` (Requirement 6.6, 17.2).
3. **Memoria en tiempo de ejecución como único lugar posible para secretos de sesión**: la credencial de `Sesion_Administrativa` y, transitoriamente, el valor revelado de una `API_Key_Gemini`, solo pueden existir en el estado en memoria de la aplicación mientras la sesión está activa, y deben limpiarse síncronamente al finalizar la sesión por cualquiera de las tres causas (expiración, logout manual, respuesta de no autorizado) (Requirement 7.7, 17.3).
4. **HTTPS exclusivo**: toda solicitud hacia `Backend_RAG` y `Backend_Administrativo` se realiza mediante HTTPS; la capa `ClienteRAG`/`ClienteAdministrativo` no debe construirse con URLs `http://` (Requirement 17.4). Esta es una comprobación de configuración, no una propiedad sobre datos variables.
5. **Revelación explícita y aislada**: el valor completo de una `API_Key_Gemini` solo puede aparecer en la UI como resultado directo de la acción de revelar de esa key específica, nunca como efecto secundario de otra operación (listado, agregar, eliminar, revelar otra key) (Requirement 11.5, 17.5).
6. **Inspección sin sesión no revela nada administrativo**: el estado inicial de la aplicación (antes de cualquier login exitoso) nunca contiene datos de `API_Keys_Gemini`, `InfoPinecone` ni `RegistroSyncState` en memoria, HTML o JS entregado (Requirement 17.6).
7. **Errores curados**: ningún mensaje de error mostrado al visitante o al `Usuario_Administrativo` incluye el detalle técnico crudo devuelto por el backend o por la capa de red (stack traces, URLs internas, nombres de tablas); se usa siempre un mensaje curado predefinido por categoría de error (Requirement 5.2).

---

## Requisitos de Responsive y Accesibilidad

### Responsive

- Los puntos de quiebre exactos (móvil/tablet/escritorio) son una decisión de diseño visual a definir con anchos de referencia estándar (por ejemplo, ~480px y ~768px), sin que este documento fije valores como contrato definitivo; lo no negociable es que ningún control quede inaccesible o provoque scroll horizontal en anchos móviles representativos (Requirement 15.1, 15.2).
- Los listados de `API_Keys_Gemini`, `Panel_Pinecone` y `Panel_Sync_State` deben poder colapsar a un formato de tarjetas apiladas o habilitar scroll horizontal contenido dentro de un contenedor con overflow controlado en anchos móviles, en lugar de romper el layout general de la página (Requirement 15.3).
- El tamaño mínimo de texto y de áreas táctiles de controles interactivos sigue las recomendaciones estándar de usabilidad táctil (por ejemplo, áreas táctiles de al menos 44x44px) para evitar la necesidad de zoom manual (Requirement 15.4).
- Verificación: revisión manual en al menos un ancho móvil representativo y uno de escritorio antes de considerar cumplido este requisito; no se propone una prueba automatizada de layout en este diseño.

### Accesibilidad (WCAG 2.1 AA)

- Todo control interactivo (input, botón, enlace, control de revelar/ocultar, control de confirmación) debe ser alcanzable y operable exclusivamente por teclado (`Tab`, `Enter`, `Espacio`, `Escape` para cerrar modales) (Requirement 16.1).
- Cada campo de entrada, botón e indicador de estado relevante debe tener una etiqueta de texto perceptible por tecnología asistiva (uso de `label`, `aria-label` o `aria-labelledby` según el elemento) (Requirement 16.2).
- El foco de teclado debe mostrar una indicación visual perceptible (contorno de foco) en todos los controles interactivos, incluso en vistas donde la navegación completa por teclado aún no esté 100% implementada (Requirement 16.3).
- Los mensajes de error, éxito y carga deben comunicarse mediante texto (o iconografía con texto alternativo) además de color, y deben anunciarse a tecnología asistiva mediante regiones vivas (`aria-live="polite"` para mensajes de estado no críticos, `aria-live="assertive"` o roles de alerta para errores) (Requirement 16.4).
- **Aclaración explícita (Requirement 16.6)**: este documento describe el objetivo de diseño de cumplir WCAG 2.1 AA en los criterios aplicables, pero **la validación final de conformidad requiere pruebas manuales con tecnología asistiva real (lector de pantalla, navegación exclusiva por teclado) y revisión experta de accesibilidad**. Ninguna prueba automatizada descrita en este documento (incluidas las propiedades de la siguiente sección) sustituye esa validación manual ni permite declarar cumplimiento WCAG 2.1 AA por sí sola.

---

## Correctness Properties

*Una propiedad es una característica o comportamiento que debe cumplirse en todas las ejecuciones válidas de un sistema; en esencia, es una afirmación formal sobre lo que el sistema debe hacer. Las propiedades sirven de puente entre las especificaciones legibles por humanos y garantías de corrección verificables de forma automática.*

Estas propiedades se derivan directamente del análisis de prework sobre los 18 Requirements de `requirements.md`, consolidando criterios redundantes en propiedades únicas de mayor cobertura. Todas se prueban sobre la lógica pura del frontend (máquinas de estado, funciones de validación/clasificación/render, guardas de ruta) usando mocks para `Backend_RAG` y `Backend_Administrativo`; ninguna propiedad requiere llamadas reales a un backend.

### Property 1: La guardia de sesión bloquea todo contenido administrativo sin sesión válida

*Para cualquier* estado de sesión (nula, válida, expirada) y *cualquier* ruta o acción protegida del `Panel_Administrativo` (incluidas `/admin`, `/admin/api-keys`, `/admin/pinecone`, `/admin/sync-state` y la acción de revelar una `API_Key_Gemini`), la función `puedeAccederARutaProtegida(sesion, instanteActual)` retorna verdadero si y solo si existe una sesión con `instanteActual < sesion.expiraEn`; cuando retorna falso, ningún dato administrativo se solicita ni se renderiza, sin importar si el intento de acceso ocurrió por navegación interna o por carga directa de la URL.

**Validates: Requirements 1.3, 1.5, 6.1, 11.1**

### Property 2: Máquina de estados de un mensaje de chat es consistente y nunca bloquea el envío indefinidamente

*Para cualquier* secuencia válida de eventos sobre un mensaje de chat (envío de pregunta no vacía, resultado de la solicitud al `Backend_RAG` simulado como éxito con o sin fuentes, error de red, error de código de backend, timeout, descarte de error, reintento), el mensaje transiciona únicamente entre los estados `enviado → cargando → {respondido | error}`, el control de envío global está deshabilitado si y solo si existe al menos un mensaje en estado `cargando`, y tras cualquier resolución (éxito, error mostrado y luego descartado, o fallo en la propia visualización de la respuesta) el control de envío vuelve a estar habilitado.

**Validates: Requirements 3.1, 3.3, 3.4, 4.1, 4.5, 4.6, 5.1, 5.3, 5.5**

### Property 3: El envío al Backend_RAG nunca incluye selector de fuentes ni filtros

*Para cualquier* texto de pregunta no vacío, la solicitud construida por `ClienteRAG.preguntar` para enviarse al `Backend_RAG` nunca contiene un campo de selector de fuente ni de filtro RAG, independientemente del contenido del texto.

**Validates: Requirements 3.2**

### Property 4: Validación de preguntas vacías o solo espacios en blanco

*Para cualquier* cadena de texto compuesta únicamente por espacios en blanco (incluyendo la cadena vacía, tabulaciones y combinaciones de espacios), el control de envío permanece deshabilitado y, si se intenta forzar el envío, la pregunta se rechaza sin contactar al `Backend_RAG` ni modificar el área de mensajes.

**Validates: Requirements 2.3, 3.5**

### Property 5: Los mensajes de error nunca exponen el detalle técnico crudo

*Para cualquier* error crudo generado por una solicitud fallida (de red, de timeout, o con distintos códigos y cuerpos de error del backend), el mensaje curado mostrado en la interfaz nunca contiene el texto técnico original devuelto por el backend o por la capa de red.

**Validates: Requirements 5.2**

### Property 6: El reintento reenvía exactamente la pregunta original

*Para cualquier* texto de pregunta original que haya resultado en un mensaje de error, activar el control de reintento genera una nueva solicitud al `Backend_RAG` con exactamente el mismo texto, sin alteración, truncamiento ni concatenación adicional.

**Validates: Requirements 5.4**

### Property 7: El login solo tiene éxito con un usuario válido y la clave correcta, y el fallo es indistinguible en su causa

*Para cualquier* combinación de nombre de usuario y clave, el login simulado tiene éxito si y solo si el usuario es exactamente `"yony-dev"` o `"camilo-dev"` y la clave coincide con la clave correcta simulada; en cualquier otro caso (usuario inválido, clave inválida, o ambos), el `Panel_Administrativo` muestra siempre el mismo mensaje de error genérico, sin ninguna variación que permita distinguir cuál de los dos campos causó el fallo.

**Validates: Requirements 6.2, 6.3, 6.4**

### Property 8: La sesión administrativa es válida antes de las 3 horas y expira exactamente a las 3 horas

*Para cualquier* instante de inicio de sesión y *cualquier* instante de evaluación posterior, `esSesionValida` retorna verdadero para todo instante estrictamente anterior a `inicioSesion + 3 horas` y retorna falso para todo instante igual o posterior a ese límite.

**Validates: Requirements 7.2**

### Property 9: Terminación de sesión es total e irreversible sin nuevo login, sin importar la causa

*Para cualquier* sesión administrativa activa y *cualquier* causa de finalización (expiración detectada, activación del control de cierre de sesión, o una respuesta de no autorizado del `Backend_Administrativo` simulada para cualquier operación administrativa), el estado de sesión resultante queda completamente vacío (sin usuario, sin credencial, sin instantes), el `Panel_Administrativo` deja de exponer contenido administrativo, y ninguna operación administrativa posterior se ejecuta con éxito hasta que ocurra un nuevo login exitoso.

**Validates: Requirements 7.3, 7.4, 7.6, 7.7, 17.3**

### Property 10: Ningún secreto persiste en almacenamiento del navegador tras ninguna secuencia de operaciones

*Para cualquier* secuencia simulada de operaciones administrativas (login exitoso o fallido, revelar una o varias keys, ocultar, agregar, eliminar, logout, expiración, respuesta de no autorizado), en ningún punto de la ejecución el contenido de `localStorage`, `sessionStorage` o las cookies del navegador incluye la `Clave_Compartida`, un token/credencial de `Sesion_Administrativa`, o el valor completo de cualquier `API_Key_Gemini`.

**Validates: Requirements 6.6, 17.2, 17.5**

### Property 11: Fallo en una sección independiente del Dashboard nunca afecta el estado de las demás

*Para cualquier* combinación de resultados (éxito o distintos tipos de error) entre las tres consultas independientes del `Dashboard_Administrativo` (resumen de `API_Keys_Gemini`, de `Panel_Pinecone` y de `Panel_Sync_State`), el estado mostrado (`cargando | listo | error`) de cada sección depende únicamente del resultado de su propia consulta, nunca del resultado de las otras dos.

**Validates: Requirements 8.5**

### Property 12: Toda solicitud administrativa de listado/consulta produce exactamente uno de tres estados, y el estado de error siempre expone reintento

*Para cualquier* resultado simulado de una solicitud de listado o consulta administrativa (listado de `API_Keys_Gemini`, `Panel_Pinecone`, `Panel_Sync_State`), incluyendo éxito, fallo de red/timeout, fallo con código de error del backend, o un error interno no cubierto explícitamente por el manejo de fallos de red, el estado resultante de la sección es exactamente uno de `{cargando, listo, error}`, nunca queda indefinido, y siempre que el estado sea `error` se expone un control de reintento junto con el mensaje de error correspondiente.

**Validates: Requirements 9.5, 9.6, 9.7, 13.5, 13.6**

### Property 13: Ningún dato administrativo se infiere; los campos ausentes se muestran individualmente como "No disponible"

*Para cualquier* subconjunto arbitrario de campos presentes o ausentes en una respuesta simulada de listado de `API_Keys_Gemini`, de `InfoPinecone` o de `RegistroSyncState`, cada campo presente se renderiza con su valor real recibido (nunca alterado) y cada campo ausente se renderiza exactamente como "No disponible" de forma individual, sin mostrar un estado vacío genérico ni inferir, completar o inventar ningún valor.

**Validates: Requirements 9.2, 9.3, 13.2, 13.3, 14.2, 14.4, 14.5**

### Property 14: El valor completo de una API_Key_Gemini nunca es accesible antes de una revelación explícita y exitosa de esa key específica

*Para cualquier* lista de `API_Keys_Gemini` y *cualquier* secuencia de operaciones (carga inicial del listado, agregar, eliminar, revelar una key distinta, fallo de una solicitud de revelación), el estado en memoria y el marcado renderizado nunca contienen el valor completo de una key salvo inmediatamente después de una respuesta exitosa de revelación para esa key exacta; ese valor desaparece del estado en cuanto la key se oculta nuevamente, y un fallo en la solicitud de revelación deja la key en su estado enmascarado sin filtrar ningún valor parcial.

**Validates: Requirements 9.4, 11.3, 11.4, 11.5, 11.6, 17.6**

### Property 15: Invariantes de la Cadena_Fallback ante agregar y eliminar

*Para cualquier* `Cadena_Fallback` representada como una lista ordenada de `API_Keys_Gemini` (sin nombres duplicados por construcción):
- Agregar una nueva key exitosamente siempre produce una lista igual a la original con la nueva key anexada al final, preservando el orden relativo de todas las demás.
- Eliminar una key que no es la única key activa siempre produce una lista igual a la original menos esa key, preservando nombre, valor y orden relativo de todas las demás.
- Intentar eliminar la key cuando es la única key activa nunca modifica la lista resultante (la key permanece presente) y siempre produce el mensaje de bloqueo correspondiente.

**Validates: Requirements 10.5, 10.7, 12.3, 12.4**

### Property 16: El nombre automático asignado nunca colisiona con nombres existentes y sigue la convención

*Para cualquier* conjunto arbitrario de nombres existentes (incluidos conjuntos con huecos numéricos, nombres fuera de la convención, o vacíos), la función que asigna un nombre automático a una key sin nombre especificado siempre produce un nombre que sigue la convención `gemini-api-key[-N]` y que no pertenece al conjunto de nombres existentes.

**Validates: Requirements 10.2**

### Property 17: Un nombre duplicado especificado explícitamente siempre se rechaza sin crear una key ni mostrar un mensaje genérico adicional

*Para cualquier* conjunto de nombres existentes y *cualquier* nombre elegido explícitamente por el `Usuario_Administrativo` que ya pertenezca a ese conjunto, el resultado es siempre un rechazo específico de nombre duplicado (un único mensaje, sin mensaje genérico adicional simultáneo) y el conjunto de keys resultante es idéntico al original.

**Validates: Requirements 10.3**

### Property 18: El valor de la key es obligatorio; cualquier valor vacío o solo espacios impide el envío

*Para cualquier* cadena de texto compuesta únicamente por espacios en blanco (incluida la cadena vacía) ingresada en el campo de valor del formulario de agregar key, el envío del formulario se impide localmente y se muestra un mensaje de validación, sin contactar al `Backend_Administrativo`.

**Validates: Requirements 10.4**

### Property 19: Ninguna mutación fallida provoca pérdida de los datos ingresados o existentes

*Para cualquier* valor de formulario de agregar key y *cualquier* fallo simulado de la solicitud de agregar, el estado del formulario tras el fallo contiene exactamente los mismos valores que tenía antes de enviar. De forma análoga, *para cualquier* fallo simulado de la solicitud de eliminar una key, esa key permanece presente en el listado visible con sus datos sin alterar.

**Validates: Requirements 10.8, 12.6**

### Property 20: Clasificación total y segura del estado derivado de Sync_State

*Para cualquier* valor crudo reportado por `Sync_State` para el estado de una fuente, incluidos valores no reconocidos o inesperados, la función de clasificación siempre retorna exactamente uno de `{correcto, pendiente, nunca-ejecutado, error, no-disponible}`, nunca lanza una excepción, y nunca clasifica un valor no reconocido como si fuera uno de los cuatro estados definidos por el backend (se clasifica como `no-disponible`).

**Validates: Requirements 14.3**

### Property 21: El control de reintento de Sync_State está siempre presente, sin importar el resultado de la consulta anterior

*Para cualquier* resultado (éxito o error) de la consulta a `Sync_State`, el control de reintento de esa consulta está presente en la interfaz; esto se cumple incluso en el caso de éxito, a diferencia del patrón general de la Property 12 donde el reintento solo aparece en error.

**Validates: Requirements 14.9**

### Property 22: Pinecone y Sync_State nunca exponen ninguna acción de mutación

*Para cualquier* estado de la aplicación (cargando, listo, error, con o sin sesión activa), el conjunto de acciones/controles expuestos por `Panel_Pinecone` y por `Panel_Sync_State` no contiene ninguna operación de escritura o mutación (crear, modificar, eliminar índices/vectores/metadata en Pinecone; iniciar, pausar, reintentar o cancelar sincronizaciones); dichas acciones no existen en el árbol de UI ni en la capa `ClienteAdministrativo` para estas dos secciones, en lugar de estar simplemente deshabilitadas o mostradas en gris.

**Validates: Requirements 13.4, 14.6**

---

## Error Handling

La estrategia de manejo de errores es consistente entre `Chat_Publico` y `Panel_Administrativo`, con una capa común de clasificación de errores implementada dentro de `ClienteRAG`/`ClienteAdministrativo`:

1. **Error de red o timeout**: la solicitud no llega a completarse (falla de conexión, DNS, CORS bloqueado, o se agota un tiempo de espera configurado). Se traduce siempre a un mensaje curado genérico de "no se pudo conectar" o "la solicitud tardó demasiado", sin exponer la excepción técnica original (Requirement 5.1). En `Chat_Publico`, este caso ofrece control de reintento (Requirement 5.3); en el `Panel_Administrativo`, activa el mismo patrón de error+reintento de cada sección.
2. **Respuesta de error del backend (código de error explícito)**: el backend respondió, pero indicando un fallo (por ejemplo, validación, error interno del backend, nombre duplicado). Se traduce a un mensaje curado específico cuando el contrato lo permite (por ejemplo, nombre duplicado, Requirement 10.3) o a un mensaje genérico cuando no hay suficiente información curada disponible, sin mostrar nunca el cuerpo crudo de la respuesta (Requirement 5.2).
3. **No autorizado (401 o equivalente)**: se interpreta como fin inmediato de la `Sesion_Administrativa`, independientemente de en qué sección ocurrió, seguido de la limpieza total del estado en memoria y la redirección a la pantalla de login con un mensaje que indica un cierre involuntario de sesión, distinto del mensaje mostrado ante un logout manual (Requirement 7.4, 7.8).
4. **Error interno del cliente no cubierto por los casos anteriores** (por ejemplo, una excepción al parsear una respuesta con forma inesperada): se captura de forma defensiva en el límite de la capa `ClienteRAG`/`ClienteAdministrativo` y se traduce igualmente al estado `error` de la sección correspondiente, en lugar de dejar la sección en un estado de carga indefinido o propagar una excepción no controlada a la UI (Requirement 9.7).
5. **Bloqueo de negocio explícito (última key activa)**: no se trata como un error genérico de solicitud, sino como una respuesta válida y esperada del `Backend_Administrativo` que el `Panel_Administrativo` traduce a un mensaje explicativo específico, manteniendo el listado consistente (Requirement 12.3).
6. **Fallo durante la propia visualización de una respuesta exitosa** (por ejemplo, un error al renderizar fuentes): no debe dejar el control de envío deshabilitado indefinidamente; se trata como un caso límite de la máquina de estados del mensaje que igualmente re-habilita el envío (Requirement 4.6).

En todos los casos, el mensaje mostrado al usuario es siempre uno de un conjunto cerrado de mensajes curados por categoría, nunca una interpolación directa del error crudo recibido.

---

## Testing Strategy

### Enfoque general

Se combina **pruebas unitarias** (ejemplos concretos, casos borde puntuales, puntos de integración entre componentes) con **pruebas basadas en propiedades** (cobertura amplia de espacio de entrada mediante generación aleatoria), siguiendo la clasificación resultante del prework:

- Los criterios clasificados como **PROPERTY** en el prework se implementan como pruebas basadas en propiedades, una prueba por cada una de las 22 propiedades listadas en "Correctness Properties".
- Los criterios clasificados como **EXAMPLE** (por ejemplo, estado inicial fijo del chat, presencia del control de logout, estructura del formulario de agregar key) se implementan como pruebas unitarias puntuales, sin necesidad de generación aleatoria.
- Los criterios clasificados como **no testable / edge-case de UX** (separación visual, disposición responsive, indicadores de carga condicionados a percepción de tiempo, criterios de accesibilidad 16.1–16.5) se cubren mediante **revisión manual** y, cuando aplique, pruebas de integración/snapshot puntuales, no mediante property-based testing.

### Property-Based Testing

- **Librería**: se recomienda una librería estándar de PBT para el lenguaje/framework elegido para el frontend (por ejemplo, `fast-check` si el frontend se implementa en JavaScript/TypeScript, que es el caso más probable para un sitio estático). No se implementa generación aleatoria propia desde cero.
- **Iteraciones mínimas**: cada prueba de propiedad se configura con un mínimo de 100 iteraciones (`numRuns: 100` o equivalente).
- **Aislamiento de backend**: todas las pruebas de propiedad operan sobre la lógica pura del frontend (máquinas de estado, funciones de validación/clasificación/render, guardas de ruta, capa `ClienteRAG`/`ClienteAdministrativo` con mocks configurables para simular éxito, error de red, error de backend y no autorizado). Ninguna prueba de propiedad realiza una llamada real a un backend.
- **Etiquetado**: cada prueba de propiedad debe incluir un comentario con el formato **Feature: chatbot-rag-frontend, Property {número}: {texto de la propiedad}**, referenciando exactamente la propiedad correspondiente de este documento.
- **Una prueba por propiedad**: cada una de las 22 propiedades se implementa como una única prueba basada en propiedades (que internamente puede componer varios generadores), no como múltiples pruebas fragmentadas.

### Pruebas Unitarias (ejemplos y casos puntuales)

Complementan a las propiedades, sin duplicar su cobertura:
- Estado inicial del `Chat_Publico` (mensaje introductorio, input habilitado, envío deshabilitado) — Requirement 2.1, 2.2.
- Presencia de accesos a las tres secciones en el `Dashboard_Administrativo` mientras la sesión está activa — Requirement 8.1.
- Presencia y comportamiento fijo del control de cierre de sesión — Requirement 7.5, 7.6 (evento fijo).
- Estructura del formulario de agregar key (campo obligatorio + campo opcional) — Requirement 10.1.
- Secuencia de confirmación antes de eliminar (el modal aparece antes de llamar al backend) — Requirement 12.1, 12.2.
- Mensajes distintos entre cierre de sesión manual y cierre por expiración/no autorizado — Requirement 7.8.
- Casos borde de generadores de texto para el chat: cadena vacía, solo espacios, solo tabulaciones, texto muy largo, texto con caracteres especiales/unicode — usados como parte de los generadores de las Properties 2 y 4, no como pruebas separadas.

### Pruebas Manuales (no automatizables mediante PBT)

- **Accesibilidad (Requirement 16.1–16.6)**: navegación completa por teclado en `Chat_Publico` y en todas las pantallas del `Panel_Administrativo`; verificación con al menos un lector de pantalla; revisión experta de contraste, foco visible y anuncios de `aria-live`. Este documento no declara conformidad WCAG 2.1 AA sin esta validación manual.
- **Responsive (Requirement 15.1–15.4)**: verificación visual en al menos un ancho móvil representativo y uno de escritorio, incluyendo los listados de `API_Keys_Gemini`, `Panel_Pinecone` y `Panel_Sync_State`.
- **Verificación de build (Requirement 17.1, 17.4)**: inspección del bundle final generado para confirmar la ausencia de patrones de secretos y el uso exclusivo de URLs `https://` en la configuración de los clientes HTTP; esta verificación se ejecuta una vez por build, no como prueba con datos variables.
- **Separación visual chat/panel (Requirement 1.1, 1.4)**: revisión visual puntual de que ambas áreas son claramente distinguibles y que el bundle público no referencia módulos administrativos.
