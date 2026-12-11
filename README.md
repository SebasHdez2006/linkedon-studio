# LinkedOn Studio

LinkedOn convierte fotos, clips e ideas en propuestas de contenido para LinkedIn. Este repositorio contiene el primer MVP: Auth con Supabase, carga directa de medios, selección de formato, generación de copy/guion con OpenAI y descarga de la propuesta.

## Puesta en marcha

1. Crea `.env.local` a partir de `.env.example`.
2. Completa las variables públicas de Supabase en `VITE_*`.
3. Repite las variables de Supabase en sus equivalentes de servidor y añade `OPENAI_API_KEY`.
4. Ejecuta la migración `supabase/migrations/20261211000000_linkedon_mvp.sql` en el proyecto `linkedon-dev`.
5. Instala dependencias y arranca la app:

```bash
npm install
npm run dev
```

Para probar la función `/api/generate` localmente usa `vercel dev` con las mismas variables. Vercel detecta automáticamente `api/generate.ts` al desplegar.

## Competencia: entrega en una sola oportunidad

La guía operativa de los últimos 30 minutos está en [docs/COMPETITION-PLAN.md](docs/COMPETITION-PLAN.md). El paquete de documentación y su matriz de cobertura están en [docs/PROJECT-DOCUMENTATION-PLAN.md](docs/PROJECT-DOCUMENTATION-PLAN.md).

La demo usa tres capacidades reales de Supabase: Database para `creations`, Auth para las cuentas y Storage para `source-media`/`generated-content`. Eso supera el requisito mínimo de dos capacidades.

## Seguridad

- No pongas `OPENAI_API_KEY` ni claves secretas de Supabase en variables `VITE_*`.
- Los buckets son privados y los objetos se guardan dentro de una carpeta por usuario.
- Los clips de más de 6 MB usan cargas reanudables TUS; los archivos pequeños usan el cliente de Storage.
- La tabla `creations` y Storage tienen RLS/policies por usuario.

## Alcance del MVP

El primer corte genera una propuesta editorial descargable: una composición/concepto para publicación visual o un guion para video corto. El render final de imágenes y video es una etapa posterior que puede incorporar un pipeline audiovisual dedicado.
