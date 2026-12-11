# LinkedOn — paquete de documentación y cobertura

Este documento evita producir decenas de archivos sin valor para la entrega. Agrupa los artefactos necesarios para que otra persona pueda entender, probar, mantener y evaluar el MVP.

## Documentación mínima para entregar ahora

| Artefacto | Estado / ubicación | Propósito |
|---|---|---|
| README de repositorio | `README.md` | Puesta en marcha, seguridad y alcance. |
| Plan de competencia | `docs/COMPETITION-PLAN.md` | Checklist, cuenta regresiva y guion de demo. |
| Requisitos y alcance | Este archivo, secciones 2–4 | Qué problema resuelve y qué queda fuera. |
| Arquitectura y modelo de datos | Este archivo, sección 5 | Cómo se conectan Vercel, Supabase y OpenAI. |
| Seguridad y secretos | Este archivo, sección 6 | Qué se puede publicar y qué no. |
| Pruebas y aceptación | Este archivo, sección 7 | Evidencia mínima de que funciona. |
| Migración reproducible | `supabase/migrations/20261211000000_linkedon_mvp.sql` | Database, buckets y RLS. |
| Variables de entorno | `.env.example` | Configuración sin valores reales. |

## 1. Caso de negocio y visión

**Problema:** profesionales con material visual e ideas valiosas tardan demasiado en convertirlos en publicaciones claras para LinkedIn.

**Solución:** LinkedOn centraliza contexto, medios y generación editorial en un flujo de tres pasos.

**Propuesta de valor:** “De una idea dispersa a una propuesta lista para revisar y compartir.”

**Usuario inicial:** profesional independiente, fundador o miembro de equipo que publica ocasionalmente y necesita consistencia sin ser especialista en copywriting.

**Métrica del MVP:** una persona nueva debe poder llegar desde registro hasta una descarga en menos de tres minutos.

## 2. Alcance funcional

### Incluido

- Registro e inicio de sesión con Supabase Auth.
- Creación de una idea con brief y formato.
- Carga privada de imagen o clip a `source-media`.
- Uso de Database para historial y estados.
- Generación de copy para publicación visual.
- Generación de guion para video corto.
- Guardado de resultado en `generated-content`.
- Revisión y descarga desde la interfaz.

### Fuera de alcance del MVP

- Render final de imágenes con texto integrado.
- Render o edición de video.
- Publicación directa en LinkedIn.
- Equipos, pagos, analítica avanzada y moderación humana.
- Entornos de producción separados.

El resultado descargable es una propuesta editorial en texto/JSON. El MVP **todavía no renderiza una imagen final ni un MP4**.

## 3. Requisitos y criterios de aceptación

| ID | Requisito | Aceptación |
|---|---|---|
| RF-01 | Autenticación | Un usuario puede registrarse, entrar y cerrar sesión. |
| RF-02 | Crear brief | El sistema no permite generar una creación sin intención escrita. |
| RF-03 | Elegir formato | Se puede elegir `visual` o `video`. |
| RF-04 | Subir medio | Una imagen o clip se almacena bajo la carpeta del usuario. |
| RF-05 | Historial | El usuario ve solo sus propias creaciones. |
| RF-06 | Generar | OpenAI devuelve una propuesta editorial y el sistema la guarda. |
| RF-07 | Descargar | Una creación lista se descarga como archivo de texto. |
| RNF-01 | Seguridad | No hay claves secretas en el navegador ni en GitHub. |
| RNF-02 | Privacidad | Buckets privados y RLS por `user_id`. |
| RNF-03 | Claridad | El propósito del producto se entiende en la primera pantalla. |

## 4. Historias de usuario prioritarias

- **US-01:** Como profesional, quiero registrarme para conservar mis creaciones.
- **US-02:** Como usuario, quiero explicar qué deseo comunicar para recibir una propuesta relevante.
- **US-03:** Como usuario, quiero adjuntar una foto o clip para aportar contexto.
- **US-04:** Como usuario, quiero elegir publicación visual o video corto según mi objetivo.
- **US-05:** Como usuario, quiero revisar y descargar el resultado antes de publicarlo.

## 5. Arquitectura y datos

```text
Navegador React/Vite
   ├── Supabase Auth  → sesión del usuario
   ├── Supabase Database → public.creations + RLS
   ├── Supabase Storage → source-media / generated-content
   └── Vercel Function /api/generate
            └── OpenAI Responses API
```

La tabla `public.creations` contiene `user_id`, `brief`, `format`, `status`, metadatos del archivo, `generated_path` y `result_json`. Los objetos se almacenan como `<user_id>/<uuid>-<filename>` para que las policies puedan aislarlos por usuario.

**Estados:** `uploaded → generating → ready`; cualquier fallo termina en `error` con `error_message`.

## 5.1 Configuración reproducible

1. Copiar `.env.example` como `.env.local`.
2. Definir `VITE_SUPABASE_URL` y `VITE_SUPABASE_PUBLISHABLE_KEY` para el cliente. Repetir como `SUPABASE_URL` y `SUPABASE_PUBLISHABLE_KEY` en el entorno de servidor; añadir allí `OPENAI_API_KEY` y `OPENAI_TEXT_MODEL=gpt-4o-mini`.
3. En Supabase `linkedon-dev`, abrir **SQL Editor**, crear una consulta, pegar el contenido completo de `supabase/migrations/20261211000000_linkedon_mvp.sql` y pulsar **Run**.
4. Confirmar `public.creations` y RLS en Table Editor, y verificar que `source-media` y `generated-content` estén creados como buckets privados.
5. Configurar las mismas seis variables en Vercel. `OPENAI_API_KEY` solo debe existir como variable del servidor; nunca debe llevar el prefijo `VITE_` ni aparecer en archivos versionados.

No se necesita la contraseña de PostgreSQL para el flujo normal de la app ni para ejecutar esta migración en SQL Editor.

## 6. Seguridad, privacidad y configuración

- `VITE_SUPABASE_URL` y `VITE_SUPABASE_PUBLISHABLE_KEY` son valores públicos.
- `OPENAI_API_KEY` debe existir únicamente en el entorno servidor de Vercel.
- Nunca subir `.env.local`, contraseñas de PostgreSQL ni claves secretas.
- Los buckets se crean privados.
- RLS permite leer y modificar solo filas cuyo `user_id = auth.uid()`.
- Storage restringe la primera carpeta del objeto al UUID del usuario autenticado.
- Si una clave fue pegada en un chat o repositorio, revocarla y reemplazarla antes del submit.

## 7. Pruebas de aceptación rápidas

1. Abrir la URL pública en incógnito.
2. Registrar usuario o iniciar sesión.
3. Crear una propuesta sin archivo.
4. Confirmar que aparece en el historial.
5. Confirmar que llega a `ready` y descargarla.
6. Crear una propuesta con imagen pequeña.
7. Verificar en Supabase que existe una fila y un objeto en el bucket correcto.
8. Intentar acceder sin sesión: la app debe volver a Auth.
9. Revisar que no se exponen secretos en el código fuente.

## 7.1 Demo de 60 segundos

1. Iniciar sesión y escribir: “Quiero contar cómo redujimos el tiempo de onboarding sin perder el toque humano”.
2. Elegir publicación visual y generar primero sin archivo.
3. Mostrar la creación en el historial, revisar su propuesta y descargar el `.txt`.
4. Explicar que el formato de video corto entrega un guion de 20–30 segundos; si queda tiempo, repetir con una imagen pequeña.

El submit de Builder Day solo se realiza después de recibir confirmación explícita de la persona responsable.

## 8. Operación y reversión

**Release:** push a `main`, Vercel despliega y se ejecuta el smoke test.

**Rollback:** revertir el último commit y redeployar en Vercel; no borrar datos de Supabase durante la competencia.

**Incidencias conocidas:** la salida actual es una propuesta editorial descargable, no un MP4 ni una imagen final renderizada. Esa limitación está declarada para no sobreprometer.

## 9. Artefactos diferidos

Para una versión académica o de producción posterior: BRD completo, PMP, WBS/Gantt, presupuesto, RACI, RTM formal, threat model, ADR, OpenAPI, pruebas automatizadas, UAT, CI/CD, políticas de privacidad y plan de recuperación. No son bloqueantes para el submit de Builder Day; deben derivarse del MVP ya demostrado.
