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
