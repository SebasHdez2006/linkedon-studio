# LinkedOn Studio

LinkedOn ayuda a profesionales que tienen una idea, foto o clip y poco tiempo para convertirlo en una publicación clara para LinkedIn. Escribe un brief, elige el formato y recibe una propuesta editorial que puedes revisar y descargar.

## Cómo usarlo

1. Crea una cuenta o inicia sesión.
2. Escribe qué quieres comunicar; adjuntar un archivo es opcional.
3. Elige **Publicación visual** o **Video corto**.
4. Crea la propuesta, revísala en el historial y descárgala como `.txt`.

## Supabase que usa el MVP

- **Auth:** registro, inicio y cierre de sesión.
- **Database:** `public.creations` conserva el brief, formato, estado y resultado; RLS limita las filas a su propietario.
- **Storage:** `source-media` almacena medios fuente y `generated-content` el JSON generado. Ambos buckets son privados y sus políticas aíslan objetos por usuario.

La generación ocurre en la función de Vercel `/api/generate`, que valida la sesión, llama a OpenAI en el servidor y guarda el resultado en Storage y Database.

## Ejecutar localmente

Necesitas Node.js y npm. Copia `.env.example` a `.env.local` y completa las variables:

```bash
npm install
npm run dev
```

Para probar `/api/generate` localmente, usa `vercel dev` y configura también las variables de servidor. No subas `.env.local` al repositorio.

### Aplicar la migración

1. Abre el proyecto `linkedon-dev` en Supabase y entra a **SQL Editor**.
2. Crea una consulta nueva, pega el contenido completo de `supabase/migrations/20261211000000_linkedon_mvp.sql` y pulsa **Run**.
3. En **Table Editor**, confirma `public.creations` y que RLS esté activado.
4. En **Storage**, confirma que existan `source-media` y `generated-content` con acceso privado.

La migración puede ejecutarse de nuevo: crea las tablas y buckets si faltan y vuelve a aplicar sus políticas.

### Variables de entorno

En `.env.local` y en Vercel configura:

| Variable | Uso |
|---|---|
| `VITE_SUPABASE_URL` | URL del proyecto; pública. |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Clave publicable para el cliente; pública. |
| `SUPABASE_URL` | URL para la función del servidor. |
| `SUPABASE_PUBLISHABLE_KEY` | Clave publicable para la función del servidor. |
| `OPENAI_API_KEY` | Clave nueva y activa; solo servidor, nunca `VITE_*`. |
| `OPENAI_TEXT_MODEL` | Modelo de texto; por defecto `gpt-4o-mini`. |

No guardes claves secretas de Supabase, contraseñas ni claves de OpenAI en GitHub. Si una clave fue expuesta, revócala y crea otra antes de usarla.

## Alcance y límites

El MVP guarda el historial, recibe archivos y genera una propuesta editorial descargable: concepto, titular, caption, CTA y hashtags para publicación visual, o un guion corto para video. **Todavía no renderiza una imagen final ni un archivo MP4**, y tampoco publica directamente en LinkedIn.

## Demo de 60 segundos

1. Regístrate o inicia sesión y escribe: “Quiero contar cómo redujimos el tiempo de onboarding sin perder el toque humano”.
2. Elige **Publicación visual** y crea la propuesta sin adjuntar un archivo.
3. Muestra que se guardó en el historial y revisa el concepto, titular, caption, CTA y hashtags.
4. Descarga el `.txt`; comenta que también puedes elegir video corto para recibir un guion de 20–30 segundos.
5. Si hay tiempo, repite con una imagen pequeña para mostrar Storage.

El submit de Builder Day es de una sola oportunidad: debe esperar confirmación explícita de la persona responsable.
