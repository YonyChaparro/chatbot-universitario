# Chatbot RAG — Universidad Nacional de Colombia, Sede Bogotá

Chatbot de Retrieval-Augmented Generation que permite a cualquier estudiante consultar en lenguaje natural información sobre convocatorias de estudiantes auxiliares, monitores y becarios, e información general de la universidad.

## Problema que resuelve

La información de convocatorias estudiantiles en la UNAL está dispersa en múltiples hojas de cálculo, PDFs y páginas web que cambian constantemente. Este chatbot centraliza todas las fuentes y responde preguntas en segundos.

## Estado actual del proyecto

| Componente | Estado |
|---|---|
| Backend (Lambdas + API Gateway) | ✅ Desplegado y funcional |
| Base de conocimiento (Pinecone) | ✅ ~1723 vectores indexados |
| Ingesta automática semanal | ✅ EventBridge activo (lunes 3am UTC) |
| Frontend (Chat público + Panel admin) | ✅ Desplegado en CloudFront |
| CI/CD (GitHub Actions) | ✅ Deploy automático al push a main |

---

## Arquitectura

```
┌─────────────────────────────────────────────────────────────────┐
│                    FUENTES DE DATOS                               │
│  Google Sheets (OAuth)          Google Drive (PDFs)   unal.edu.co│
└──────────────┬──────────────────────┬──────────────────┬─────────┘
               │                      │                  │
               ▼                      ▼                  ▼
┌─────────────────────────────────────────────────────────────────┐
│              Lambda: ingest-reader (120s, 256 MB)                 │
│  Lee Sheets + descarga PDFs + scraping web → encola en SQS       │
└──────────────────────────────┬───────────────────────────────────┘
                               ▼
┌─────────────────────────────────────────────────────────────────┐
│              SQS: unal-chatbot-ingest (batch=5)                   │
└──────────────────────────────┬───────────────────────────────────┘
                               ▼
┌─────────────────────────────────────────────────────────────────┐
│           Lambda: ingest-embedder (120s, 512 MB)                 │
│  Genera embeddings (Gemini) → upsert en Pinecone                 │
└─────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────┐
│  Usuario → API Gateway (POST /chat) → Lambda: chat-handler       │
│            Busca en Pinecone → construye prompt → Gemini → resp.  │
└─────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────┐
│  Admin → API Gateway (ANY /admin/{proxy+}) → Lambda: admin-handler│
│          JWT auth → sync manual, gestión secrets, estado RAG      │
└─────────────────────────────────────────────────────────────────┘
```

---

## Stack tecnológico

| Capa | Tecnología | Tier |
|---|---|---|
| Cómputo | AWS Lambda (Python 3.12) | Free tier |
| Cola de mensajes | AWS SQS | Free tier |
| Base de datos (metadata) | AWS DynamoDB | Free tier |
| Secretos | AWS SSM Parameter Store | Free tier |
| API pública | AWS API Gateway (REST) | Free tier |
| Programación | AWS EventBridge Rules | Free tier |
| Vector store | Pinecone serverless (3072 dims, cosine) | Free tier |
| Embeddings | Gemini Embedding (gemini-embedding-2, 3072 dims) | Free tier |
| Modelo de chat | Gemini 2.5 Flash | Free tier |
| Frontend | React 19 + TypeScript + Vite + Tailwind CSS | Gratis |
| Hosting frontend | AWS S3 + CloudFront | Free tier |
| CI/CD | GitHub Actions (OIDC) | Gratis |

---

## Recursos en AWS

**Cuenta:** 265766932602 · **Región:** us-east-1

### Lambda Functions

| Función | Timeout | Memoria | Propósito |
|---|---|---|---|
| `unal-chatbot-chat-handler` | 30s | 256 MB | Recibe pregunta, busca en Pinecone, llama Gemini |
| `unal-chatbot-admin-handler` | 30s | 256 MB | Panel admin: sync manual, gestión de secrets |
| `unal-chatbot-ingest-reader` | 120s | 256 MB | Lee Sheets + PDFs + web → encola en SQS |
| `unal-chatbot-ingest-embedder` | 120s | 512 MB | Genera embeddings → upsert Pinecone |
| `unal-chatbot-diag` | 30s | 128 MB | Diagnóstico (puede eliminarse) |

### Lambda Layers

| Layer | Contenido |
|---|---|
| `unal-chatbot-base:1` | requests, PyJWT, bs4 |
| `unal-chatbot-deps:1` | requests, PyJWT, bs4, lxml, pdfplumber |
| `unal-chatbot-pdf:1` | pdfplumber, lxml |

### DynamoDB

| Tabla | Partition Key | Propósito |
|---|---|---|
| `unal-chatbot-sync-state` | `source` (S) | Estado de cada fuente (auxiliares, monitores, web-scraper) |
| `unal-chatbot-documents` | `doc_id` (S) | Registro de cada documento procesado |
| `unal-chatbot-admin-config` | `config_key` (S) | Configuración no sensible del sistema |

**Datos en sync-state (último sync 24 Jul 2026):**
- `auxiliares`: 113 documentos, último ID procesado: 2026-C1382
- `monitores`: 10,898 registros
- `web-scraper`: 9 chunks

### SSM Parameter Store (14 parámetros)

| Parámetro | Tipo |
|---|---|
| `/unal-chatbot/admin-jwt-secret` | SecureString |
| `/unal-chatbot/admin-password` | SecureString |
| `/unal-chatbot/gemini-api-key` | SecureString |
| `/unal-chatbot/gemini-api-key-2` | SecureString |
| `/unal-chatbot/gemini-api-key-3` | SecureString |
| `/unal-chatbot/gemini-api-key-4` | SecureString |
| `/unal-chatbot/gemini-api-key-5` | SecureString |
| `/unal-chatbot/gemini-api-key-6` | SecureString |
| `/unal-chatbot/google-client-id` | SecureString |
| `/unal-chatbot/google-client-secret` | SecureString |
| `/unal-chatbot/google-oauth-token` | SecureString |
| `/unal-chatbot/pinecone-api-key` | SecureString |
| `/unal-chatbot/sheets-auxiliares-id` | String |
| `/unal-chatbot/sheets-monitores-id` | String |

Las 6 API keys de Gemini operan en rotación round-robin automática (si una retorna 429, rota a la siguiente).

### API Gateway

- **API:** `unal-chatbot-api` (REST, regional)
- **Stage:** `prod`
- **URL base:** `https://rc3anltmu1.execute-api.us-east-1.amazonaws.com/prod`
- **Endpoints:**
  - `POST /chat` → `unal-chatbot-chat-handler`
  - `ANY /admin/{proxy+}` → `unal-chatbot-admin-handler`
  - CORS habilitado

### SQS

- **Cola:** `unal-chatbot-ingest`
- **Trigger:** habilitado → `ingest-embedder` (batch=5, concurrencia máx. 2)
- **Visibilidad:** 120s · **Retención:** 24h · **Long polling:** 20s

### EventBridge Rules

| Regla | Cron | Target | Payload |
|---|---|---|---|
| `unal-chatbot-weekly-sync` | Lunes 3am UTC | `ingest-reader` | `{"source":"all"}` |
| `unal-chatbot-weekly-scrape` | Lunes 3am UTC | `ingest-reader` | `{"source":"web"}` |

### Pinecone

- **Índice:** `unal-chatbot`
- **Dimensiones:** 3072 (gemini-embedding-2)
- **Métrica:** cosine
- **Host:** `unal-chatbot-dfebtv3.svc.aped-4627-b74a.pinecone.io`
- **Vectores:** ~1723 (última medición 24 Jul 2026)
- **Metadata por vector:** doc_id, source, tipo, facultad, fecha_cierre, estado, chunk_index, estimulo_mensual, carga_horaria_semanal, num_estudiantes, nombre_docente, etc.

### S3 + CloudFront (Frontend)

- **Bucket:** `unal-chatbot-frontend` (privado, Block All Public Access)
- **CloudFront Distribution:** `E2ONKBYNJOWVHT`
- **Dominio:** https://d21wzophkkd453.cloudfront.net
- **OAC:** `E2K0QSW3Q06GKU` (S3 origin access control)
- **SPA routing:** Custom Error 403/404 → `/index.html` (200)
- **Cache:** Assets hasheados `immutable` (1 año), `index.html` `no-cache`

### IAM (CI/CD)

- **OIDC Provider:** `token.actions.githubusercontent.com`
- **Role:** `unal-chatbot-github-actions-deploy`
- **Trust:** solo `repo:YonyChaparro/chatbot-universitario:ref:refs/heads/main`
- **Permisos:** S3 sync (`unal-chatbot-frontend`) + CloudFront invalidation (`E2ONKBYNJOWVHT`)

---

## Fuentes de información

### 1. Convocatorias de Estudiantes Auxiliares
- **Fuente:** Google Sheets (OAuth) + PDFs en Google Drive
- **Volumen:** ~113 convocatorias activas
- **Actualización:** automática semanal (EventBridge) con cursor por número de convocatoria (2026-CXXXX)
- **Metadata extraída del PDF:** estímulo, horas, duración, cupos, perfil

### 2. Convocatorias de Monitores y Becarios
- **Fuente:** Google Sheets (múltiples pestañas)
- **Volumen:** ~10,898 registros
- **Actualización:** semanal automática + manual desde panel admin
- **Campos:** estimulo_mensual, carga_horaria_semanal, num_estudiantes, nombre_docente, nombre_departamento, horario, perfil, fecha_publicacion

### 3. Sitio web de la UNAL
- **Fuente:** scraping de unal.edu.co y subdominios
- **Volumen:** 9 chunks (limitado porque unal.edu.co bloquea IPs de AWS con 403)
- **Actualización:** semanal automática

---

## Frontend

**Ubicación:** `frontend/`

**Tech:** React 19 + TypeScript + Vite + Tailwind CSS

**Rutas (React Router, SPA):**
- `/` → Chat público
- `/admin` → Dashboard administrativo (JWT auth)
- `/admin/sync` → Sincronización manual
- `/admin/secrets` → Gestión de configuración

**Despliegue:**
- **URL:** https://d21wzophkkd453.cloudfront.net
- **Hosting:** S3 (`unal-chatbot-frontend`) + CloudFront (`E2ONKBYNJOWVHT`)
- **CI/CD:** GitHub Actions con OIDC (push a `main` en `frontend/**` → deploy automático)
- **Cache:** Assets hasheados con `immutable`, `index.html` con `no-cache`

### Comandos del frontend

```bash
cd frontend
npm install
npm run dev        # servidor de desarrollo
npm run build      # build de producción
npm run test       # ejecutar tests
npm run lint       # linting
```

---

## Operación

### Probar el chatbot

```bash
curl -s -X POST "https://rc3anltmu1.execute-api.us-east-1.amazonaws.com/prod/chat" \
  -H "Content-Type: application/json" \
  -d '{"question":"¿Hay convocatorias abiertas para ingeniería de sistemas?"}' \
  | python3 -c "import sys, json; d=json.load(sys.stdin); print(d['answer']); print('Fuentes:', d.get('sources',''))"
```

### Lanzar re-ingesta completa

```bash
aws lambda invoke --function-name unal-chatbot-ingest-reader \
  --region us-east-1 --invocation-type Event \
  --payload '{"source":"all"}' --cli-binary-format raw-in-base64-out /tmp/r.json
```

### Ver estado de la cola SQS

```bash
aws sqs get-queue-attributes \
  --queue-url "https://sqs.us-east-1.amazonaws.com/265766932602/unal-chatbot-ingest" \
  --attribute-names ApproximateNumberOfMessages ApproximateNumberOfMessagesNotVisible \
  --region us-east-1 --query "Attributes" --output table
```

---

## Estructura del repositorio

```
chatbot-universitario/
├── README.md                    ← este archivo
├── .env.example                 ← variables de entorno para desarrollo local
├── .github/
│   └── workflows/
│       └── deploy-frontend.yml  ← CI/CD: deploy automático del frontend
├── scripts/
│   └── deploy-frontend.sh       ← deploy manual (fallback)
├── docs/                        ← documentación técnica detallada
│   ├── 1. README - Visión General del Proyecto.md
│   ├── 2. Arquitectura Técnica.md
│   ├── 3. Guía de Configuración AWS.md
│   ├── 4. Guía de Configuración Google Cloud.md
│   ├── 5. Estructura de Datos y RAG.md
│   ├── 6. Lógica de Sincronización y Actualización.md
│   ├── 7. Guía de Desarrollo - Lambdas.md
│   ├── 8. Guía del Frontend y Panel Admin.md
│   ├── 9. Alcance Clarificado - Frontend y Panel Admin.md
│   ├── 10. Despliegue del Frontend.md
│   ├── Checkpoint.md
│   └── aws_architecture_report.md
└── frontend/                    ← código fuente del frontend
    ├── src/
    │   ├── pages/               ← páginas (ChatPage, admin/)
    │   ├── components/          ← componentes UI
    │   ├── api/                 ← clientes HTTP
    │   ├── context/             ← React contexts (Auth, Theme)
    │   ├── hooks/               ← custom hooks
    │   └── utils/               ← utilidades
    ├── index.html
    ├── vite.config.ts
    └── package.json
```

> **Nota:** El código fuente de las Lambdas no está en este repositorio. Está desplegado directamente en AWS y el código fuente reside en `~/unal-chatbot/lambdas/` (equipo de Camilo).

---

## Pendientes

1. **Eliminar `unal-chatbot-diag`** — función de diagnóstico, ya no necesaria
2. **Mejorar web scraping** — unal.edu.co bloquea IPs de AWS (403); considerar proxy o ejecución desde IP residencial

---

## Autores

Proyecto desarrollado por dos integrantes (Camilo y Yony). La cuenta AWS pertenece a Camilo; Yony accede mediante usuario IAM `dev-yony` con permisos controlados.

---

## Última verificación AWS

**Fecha:** 27 de julio de 2026

Todos los recursos confirmados activos y funcionales en us-east-1.
