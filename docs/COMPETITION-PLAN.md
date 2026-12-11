# LinkedOn — plan de supervivencia para la competencia

## Objetivo de la entrega

Presentar una app pública que se entienda en 10 segundos y demuestre una función real de principio a fin:

> Una persona se registra, sube una foto o clip, explica qué quiere comunicar, elige publicación visual o video corto y descarga una propuesta generada.

## Requisito de la competencia cubierto

- **Proyecto en línea:** despliegue público de Vercel.
- **Repositorio:** `https://github.com/SebasHdez2006/linkedon-studio`, público.
- **Cuenta Supabase:** proyecto `linkedon-dev` conectado.
- **Mínimo técnico:** Database + Auth + Storage implementados de verdad.
- **Submit:** una sola oportunidad en `supabase.com/builderday`.

**Regla de entrega:** no completar el submit hasta que la persona responsable dé confirmación explícita. Preparar y probar la app no implica permiso para enviar.

## Qué debe estar funcional antes de enviar

### P0 — imprescindible

- [ ] La URL pública abre sin error y muestra “LinkedOn Studio”.
- [ ] El usuario puede registrarse o iniciar sesión.
- [ ] La migración de Supabase está aplicada.
- [ ] Se puede crear una creación sin archivo, para tener una ruta de demo segura.
- [ ] Se puede crear una creación con una imagen pequeña.
- [ ] La creación aparece en Database y en la lista lateral.
- [ ] La API genera una propuesta con OpenAI.
- [ ] El resultado queda en `generated-content` y se puede descargar.
- [ ] El repo público contiene el código y la migración, sin secretos.
- [ ] Vercel tiene las variables de entorno de producción.

### P1 — solo si sobra tiempo

- [ ] Probar clip grande y verificar progreso reanudable.
- [ ] Añadir una captura o GIF de la demo al README.
- [ ] Personalizar el texto de la descripción de Vercel.
- [ ] Probar vista móvil.

## Cuenta regresiva de 30 minutos

### Minuto 30–25 — infraestructura

1. En Supabase `linkedon-dev`, abre **SQL Editor**, crea una consulta, pega todo `supabase/migrations/20261211000000_linkedon_mvp.sql` y pulsa **Run**. Después confirma `public.creations` en Table Editor, RLS activado y los dos buckets privados en Storage.
2. Confirmar que existen `source-media` y `generated-content`, ambos privados.
3. Crear `.env.local` a partir de `.env.example`; no pegar secretos en Git.
4. En Vercel, crear o abrir el proyecto `linkedon-studio` dentro del equipo `lighthouse-3819`.
5. Añadir variables públicas (`VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`) y de servidor (`SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `OPENAI_API_KEY`, `OPENAI_TEXT_MODEL`).

### Minuto 25–18 — publicación

1. Ejecutar `git add .`, `git commit -m "Build LinkedOn MVP for Builder Day"`.
2. Ejecutar `git push -u origin main`.
3. Esperar el despliegue de Vercel.
4. Abrir la URL pública en una ventana incógnita.

### Minuto 18–10 — smoke test

1. Crear una cuenta con un correo de prueba.
2. Si la confirmación de correo bloquea la demo, usar una cuenta ya confirmada o desactivar temporalmente la confirmación solo para desarrollo.
3. Crear primero una propuesta **sin archivo**. Esta es la ruta de respaldo.
4. Crear otra con una imagen JPG/PNG pequeña.
5. Confirmar estado `Lista`, revisar el texto y pulsar `Descargar`.
6. Revisar rápidamente que el repo no tenga `.env.local`, claves ni contraseñas.

### Minuto 10–5 — presentación

1. Confirmar título, descripción e ícono en la página.
2. Confirmar que el repo es público.
3. Copiar en un bloc temporal: URL pública, URL del repo y nombre del proyecto Supabase.
4. No cambiar arquitectura ni añadir funciones nuevas.

### Minuto 5–1 — submit

1. Entrar a `supabase.com/builderday` con la cuenta correcta.
2. Completar los tres datos solicitados.
3. Revisar la URL una vez en incógnito.
4. Detenerse y pedir confirmación explícita antes del botón de envío. Enviar una sola vez únicamente después de recibirla.

## Guion de demo de 60 segundos

1. “LinkedOn ayuda a profesionales a convertir material e ideas en contenido para LinkedIn.”
2. “Inicio sesión y escribo: *quiero compartir cómo redujimos el tiempo de onboarding sin perder el toque humano*.”
3. “Elijo publicación visual; LinkedOn genera el ángulo, titular, caption, CTA y hashtags.”
4. “La creación queda guardada en mi historial, el archivo se almacena en Storage y puedo descargar la propuesta.”
5. “También puedo elegir video corto para recibir un guion de 20–30 segundos.”

## Riesgos y respuestas

| Riesgo | Respuesta inmediata |
|---|---|
| OpenAI no responde | Demo de la interfaz y explicar que la propuesta se genera en `/api/generate`; no inventar que está lista. |
| Confirmación de correo bloquea | Usar cuenta confirmada de demo o ajustar temporalmente Auth en desarrollo. |
| No hay clave OpenAI activa disponible | Crear/rotar una clave desde OpenAI y añadirla como `OPENAI_API_KEY` en Vercel; nunca usar la clave anterior ni pegarla en GitHub. |
| La subida falla | Ejecutar la ruta sin archivo; la carga de medios es un acelerador, no el único camino. |
| Vercel falla | Revisar variables, logs de función y que `api/generate.ts` exista; no reescribir el stack. |
| Submit incorrecto | Detenerse, revisar los tres datos y enviar solo cuando la URL esté pública. |

## Criterio de no-go

No enviar si la URL no abre, si no se puede iniciar sesión o si el repo quedó privado. Si falla solo la generación, enviar únicamente si la interfaz demuestra claramente el producto y se documenta la limitación en el README.
