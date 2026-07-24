# Checkpoint — UNAL Chatbot RAG

Fecha última actualización: 24 Jul 2026



## Lo que está hecho

### Documentación (Google Drive - carpeta Hackaton Kiro)

8 documentos técnicos completos (arquitectura, configuración, código base)

Doc 11: Especificación de mejoras de completitud/riesgos (Yony)

Doc 12: Reporte de resultados — inventario, cobertura, esquema objetivo, set dorado, plan de re-ingesta (Yony)

### AWS — cuenta: 265766932602 / región: us-east-1

**IAM**

Política unal-chatbot-dev-policy — actualizada a Allow * con Deny explícito en: bedrock:*, sagemaker:*, toda la suite de billing (billing:*, budgets:*, ce:*, aws-portal:*, freetier:*, invoicing:*, payments:*, etc.), organizations:* y acciones destructivas de cuenta

Grupo unal-chatbot-devs con la política adjunta

Usuario dev-camilo — credenciales en ~/Downloads/credentials-dev-camilo.csv

Usuario dev-yony — credenciales en ~/Downloads/credentials-dev-yony.csv

Rol unal-chatbot-lambda-role — permisos: DynamoDB, SSM, Lambda invoke, CloudWatch Logs, SQS, EventBridge Scheduler, IAM PassRole

**DynamoDB — 3 tablas activas**

unal-chatbot-sync-state:

auxiliares: 113 documentos, último sync 2026-07-24T17:00

monitores: 10898 documentos, último sync 2026-07-24T17:00

web-scraper: 9 chunks, último sync 2026-07-24T00:23

unal-chatbot-documents

unal-chatbot-admin-config:

sheets_auxiliares_id → 1H6f8HPDEU102Vzvpy4nxtl3qfKPA3QSnpxew_s54Ars

sheets_monitores_id → 1U5wMah54h3FSmA_LJHvjmvFsbD6Z6tzLip4ZhWX3aPk

pinecone_index_name → unal-chatbot

pinecone_index_host → unal-chatbot-dfebtv3.svc.aped-4627-b74a.pinecone.io

api_gateway_url → https://rc3anltmu1.execute-api.us-east-1.amazonaws.com/prod

pinecone_dimensions → 3072

**SSM Parameter Store — 11 parámetros SecureString**

/unal-chatbot/google-oauth-token

/unal-chatbot/google-client-id

/unal-chatbot/google-client-secret

/unal-chatbot/gemini-api-key (key 1 — puede estar con quota agotado)

/unal-chatbot/gemini-api-key-2 (key 2)

/unal-chatbot/gemini-api-key-3 (key 3)

/unal-chatbot/gemini-api-key-4 (key 4)

/unal-chatbot/gemini-api-key-5 (key 5)

/unal-chatbot/gemini-api-key-6 (key 6)

/unal-chatbot/admin-jwt-secret

/unal-chatbot/admin-password → unal-chatbot-admin-2026

/unal-chatbot/sheets-auxiliares-id

/unal-chatbot/sheets-monitores-id

**Lambda Layers**

unal-chatbot-base:1 — requests, PyJWT, bs4 (920 KB) → usado por chat, admin, reader

unal-chatbot-pdf:1 — pdfplumber, lxml (28 MB) → usado por embedder

**Lambdas — 5 funciones activas (Python 3.12)**



| Función | Timeout | Memoria | Última modificación | Estado |

| --- | --- | --- | --- | --- |

| unal-chatbot-chat-handler | 30s | 256 MB | 2026-07-24 17:28 UTC | ✅ Activa |

| unal-chatbot-admin-handler | 30s | 256 MB | 2026-07-24 00:53 UTC | ✅ Activa |

| unal-chatbot-ingest-reader | 120s | 256 MB | 2026-07-24 16:59 UTC | ✅ Activa |

| unal-chatbot-ingest-embedder | 120s | 512 MB | 2026-07-24 16:59 UTC | ✅ Activa |

| unal-chatbot-diag | 30s | 128 MB | 2026-07-24 00:13 UTC | Diagnóstico (puede borrarse) |





Funciones eliminadas (reemplazadas por la nueva arquitectura):

unal-chatbot-monitors-sync — reemplazada por ingest-reader

unal-chatbot-sheets-sync — reemplazada por ingest-reader

unal-chatbot-pdf-processor — reemplazada por ingest-embedder

unal-chatbot-web-scraper — reemplazada por ingest-reader

**Arquitectura de ingesta (nueva — SQS)**



| ingest-reader (Lee Sheets + PDFs + Web → encola en SQS)       ↓ SQS: unal-chatbot-ingest (batch=5, trigger habilitado)       ↓ ingest-embedder (Genera embeddings con Gemini → upsert Pinecone) |

| --- |





**SQS**

Cola: unal-chatbot-ingest

ARN: arn:aws:sqs:us-east-1:265766932602:unal-chatbot-ingest

Trigger UUID: acd38ee1-5081-4a4f-a916-0cd6be1bc2bf — Estado: **Enabled**, batch=5

Cola actualmente: **vacía** ✅

**API Gateway — REST API desplegada en etapa ****prod**

API ID: rc3anltmu1

URL base: https://rc3anltmu1.execute-api.us-east-1.amazonaws.com/prod

POST /chat → unal-chatbot-chat-handler

ANY /admin/{proxy+} → unal-chatbot-admin-handler

CORS habilitado

**EventBridge**

unal-chatbot-weekly-sync → cron lunes 3am UTC → unal-chatbot-ingest-reader {"source":"all"}

unal-chatbot-weekly-scrape → cron lunes 3am UTC → unal-chatbot-ingest-reader {"source":"web"}

### Pinecone

Índice unal-chatbot — **1723 vectores** — 3072 dims, cosine, serverless AWS us-east-1

Host: unal-chatbot-dfebtv3.svc.aped-4627-b74a.pinecone.io

### Google Cloud Console

Proyecto unal-chatbot — APIs: Sheets, Drive

OAuth token activo guardado en SSM

### Gemini — modelos en uso

Embeddings: gemini-embedding-2 (3072 dims)

Chat: gemini-3.1-flash-lite

6 API keys en rotación round-robin automática — si una tiene 429 rota a la siguiente

### Fixes aplicados por Yony (2026-07-24)

**ingest-reader:** añadidas 2 pestañas de monitores que no se ingerían (+147 convocatorias), mapeo de columnas insensible a acentos, captura de campos nuevos (estimulo_mensual, carga_horaria_semanal, num_estudiantes, nombre_docente, nombre_departamento, horario, perfil, fecha_publicacion, schema_version=2)

**ingest-embedder:** extracción de campos del PDF de auxiliares (estímulo, horas, duración, cupos, perfil) via regex validadas en 23 PDFs, fusión en metadata

**chat-handler:** formatear_match ampliado para exponer todos los campos al LLM

### Prueba de funcionamiento (2026-07-24)

Pregunta: convocatorias de Tutorías con Ingenio para ing. sistemas PAPA 4.2 Respuesta correcta: Convocatoria 2026-C1309, TUTORÍAS CON INGENIO 2026-2S, $1.100.000/mes, 15h/semana, cierre 5 ago 2026, tutorias_fibog@unal.edu.co ✅

### MCPs instalados en OpenCode

pinecone — @pinecone-database/mcp

aws — awslabs.aws-serverless-mcp-server con --allow-write



## Lo que falta

### 1. Frontend (GitHub Pages) — SIGUIENTE PASO

Crear repositorio público unal-chatbot en GitHub

Implementar index.html (chat público), admin.html (panel admin JWT)

js/config.js: const API_BASE_URL = "https://rc3anltmu1.execute-api.us-east-1.amazonaws.com/prod"

Código base completo en **Doc 8** de la documentación

Activar GitHub Pages en Settings → Pages

### 2. Limpieza opcional

Eliminar unal-chatbot-diag (función de diagnóstico, ya no se necesita)

Eliminar versiones antiguas de la política IAM (v1, v2, v3) para mantener limpio

### 3. Web scraping mejorado

unal.edu.co bloquea IPs de AWS con 403 — solo se indexaron 9 chunks de subdominios alternativos

Solución futura: ejecutar el scraper desde una IP residencial o usar un proxy



## Comandos útiles de operación

**Lanzar re-ingesta completa:**

```bash
aws lambda invoke --function-name unal-chatbot-ingest-reader --region us-east-1 --invocation-type Event --payload '{"source":"all"}' --cli-binary-format raw-in-base64-out /tmp/r.json
```





**Probar el chatbot desde terminal:**



| curl -s -X POST "https://rc3anltmu1.execute-api.us-east-1.amazonaws.com/prod/chat" \   -H "Content-Type: application/json" \   -d '{"question":"TU PREGUNTA AQUÍ"}' | python3 -c " import sys, json d = json.load(sys.stdin) print(d['answer']) print('Fuentes:', d['sources']) " |

| --- |





**Ver estado de la cola SQS:**



| aws sqs get-queue-attributes \   --queue-url "https://sqs.us-east-1.amazonaws.com/265766932602/unal-chatbot-ingest" \   --attribute-names ApproximateNumberOfMessages ApproximateNumberOfMessagesNotVisible \   --region us-east-1 --query "Attributes" --output table |

| --- |







## Credenciales y accesos



| Recurso | Detalle |

| --- | --- |

| AWS cuenta | 265766932602 |

| AWS CLI perfil activo | dev-camilo (default) |

| AWS región | us-east-1 |

| API Gateway URL | https://rc3anltmu1.execute-api.us-east-1.amazonaws.com/prod |

| Google Cloud proyecto | unal-chatbot |

| Pinecone índice | unal-chatbot (1723 vectores) |

| Admin panel password | unal-chatbot-admin-2026 |

| Repo GitHub | Por crear: unal-chatbot |







## Notas para Yony

Credenciales AWS en credentials-dev-yony.csv — pedirlas a Camilo

aws configure con los valores del CSV y región us-east-1

Documentación técnica completa en los docs de la carpeta **Hackaton Kiro** en Drive

Código fuente de las Lambdas en ~/unal-chatbot/lambdas/ (equipo de Camilo)

Código base del frontend en **Doc 8**

Para agregar más API keys de Gemini: guardar en SSM como /unal-chatbot/gemini-api-key-N y el cliente las detecta automáticamente

