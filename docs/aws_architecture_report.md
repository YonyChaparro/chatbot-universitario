# Reporte de Arquitectura AWS

**Generado:** 2026-07-23 19:50:44 **Región consultada:** us-east-1 **Cuenta:** 265766932602



⚠️ Este reporte se genera automáticamente consultando la cuenta de AWS en el momento de la ejecución. Si algún servicio no aparece, puede ser por falta de permisos IAM del usuario usado, o porque el recurso vive en otra región (este reporte solo cubre la región activa: **us-east-1**).





## 1. Red (VPC / Subnets / Security Groups)

Esta sección es clave para entender **cómo se comunican los servicios entre sí**: qué está en la misma VPC, qué subnets son públicas/privadas, y qué reglas de firewall (Security Groups) permiten el tráfico.

### VPCs

No se encontraron VPCs o no hay permisos (ec2:DescribeVpcs).

### Subnets

No se encontraron subnets o no hay permisos.

### Security Groups (reglas de firewall entre servicios)

No se encontraron Security Groups o no hay permisos.

## 2. EC2 (Servidores / VPS)

Servidores virtuales. Aquí normalmente corre el frontend y backend de Aquanova si están en EC2 en lugar de un VPS externo.



No se encontraron instancias EC2, o el proyecto corre en un VPS externo (no gestionado por esta cuenta de AWS).

## 3. S3 (Almacenamiento de archivos / assets)

Buckets de almacenamiento — usualmente para archivos estáticos, backups, exports de datos del censo, o el frontend si se sirve como sitio estático.



No se encontraron buckets S3 o no hay permisos (s3:ListAllMyBuckets).

## 4. RDS (Bases de datos administradas)

Si Aquanova usa una base de datos gestionada por AWS (en vez de una en el VPS), aparecerá aquí, junto con qué Security Group controla quién puede conectarse a ella.



No se encontraron bases de datos RDS, o la base de datos vive en el VPS externo (ej. Postgres/MySQL instalado manualmente).

## 5. Lambda (funciones serverless)

Código que se ejecuta sin servidor dedicado, normalmente disparado por eventos (API Gateway, S3, EventBridge, colas SQS, etc.).



No se encontraron funciones Lambda o no hay permisos.

## 6. API Gateway (endpoints HTTP/REST)

Si el backend expone su API a través de API Gateway (en vez de directamente desde el VPS), aquí se ve qué Lambdas o servicios integra.



No se encontraron APIs en API Gateway (HTTP/WebSocket) v2, o no hay permisos.

### APIs REST (v1)

| API ID | Nombre |

| --- | --- |

| rc3anltmu1 | unal-chatbot-api |



## 7. Load Balancers (ALB/NLB)

Distribuyen tráfico entre instancias — si existe uno, indica que hay más de un servidor detrás repartiendo carga.



No se encontraron Load Balancers.

## 8. CloudFront (CDN)

No se encontraron distribuciones CloudFront.

## 9. IAM (Usuarios, Roles y Permisos)

Quién tiene acceso a la cuenta y qué rol cumple cada uno.

### Roles IAM (usados por servicios, ej. Lambda o EC2, para actuar entre sí)

| Rol | Descripción |

| --- | --- |

| AWSServiceRoleForAPIGateway | The Service Linked Role is used by Amazon API Gateway. |

| AWSServiceRoleForRDS | Allows Amazon RDS to manage AWS resources on your behalf |

| AWSServiceRoleForResourceExplorer | - |

| AWSServiceRoleForSupport | Enables resource access for AWS to provide billing, administrative and support s |

| AWSServiceRoleForTrustedAdvisor | Access for the AWS Trusted Advisor Service to help reduce cost, increase perform |

| http-function-url-tutorial-role-z6y125ej | - |

| unal-chatbot-lambda-role | Rol de ejecucion para todas las Lambdas del proyecto UNAL Chatbot |

| unal-chatbot-scheduler-role | - |



## 10. Inventario general (Resource Groups Tagging API)

Vista de todo lo etiquetado en la cuenta, útil para detectar servicios no cubiertos en las secciones anteriores.



Sin recursos etiquetados encontrados, o los recursos no tienen tags asignados.

## 11. Costos por servicio (últimos 2 meses)

Indicador indirecto pero honesto de qué se ha estado usando activamente.



Sin permisos de Cost Explorer (ce:GetCostAndUsage), o cuenta sin historial de costos.







*Fin del reporte generado automáticamente.*

