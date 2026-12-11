import OpenAI from "openai";
import { createClient } from "@supabase/supabase-js";

type RequestLike = { method?: string; headers: Record<string, string | string[] | undefined>; body?: unknown };
type ResponseLike = { status: (code: number) => ResponseLike; json: (value: unknown) => void };

const json = (res: ResponseLike, status: number, value: unknown) => res.status(status).json(value);

export default async function handler(req: RequestLike, res: ResponseLike) {
  if (req.method !== "POST") return json(res, 405, { error: "Método no permitido." });

  const authorizationHeader = req.headers.authorization;
  const authorization = Array.isArray(authorizationHeader) ? authorizationHeader[0] : authorizationHeader;
  const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const supabaseKey = process.env.SUPABASE_PUBLISHABLE_KEY || process.env.VITE_SUPABASE_PUBLISHABLE_KEY;
  const openAiKey = process.env.OPENAI_API_KEY;

  if (!supabaseUrl || !supabaseKey || !openAiKey) {
    return json(res, 500, { error: "Faltan variables de entorno del servidor." });
  }
  if (!authorization?.startsWith("Bearer ")) return json(res, 401, { error: "Sesión requerida." });

  const supabase = createClient(supabaseUrl, supabaseKey, { global: { headers: { Authorization: authorization } } });
  const { data: userData, error: userError } = await supabase.auth.getUser();
  if (userError || !userData.user) return json(res, 401, { error: "La sesión no es válida." });

  const body = (req.body ?? {}) as { creationId?: string };
  if (!body.creationId) return json(res, 400, { error: "Falta creationId." });

  const { data: creation, error: creationError } = await supabase
    .from("creations")
    .select("*")
    .eq("id", body.creationId)
    .eq("user_id", userData.user.id)
    .single();
  if (creationError || !creation) return json(res, 404, { error: "No se encontró la creación." });

  await supabase.from("creations").update({ status: "generating", error_message: null }).eq("id", creation.id);

  try {
    const openai = new OpenAI({ apiKey: openAiKey });
    const formatInstruction = creation.format === "visual"
      ? "Devuelve una propuesta de publicación visual: concepto de la pieza, titular para la imagen, caption para LinkedIn, CTA y 3-5 hashtags."
      : "Devuelve un guion de video corto de 20-30 segundos: hook, escenas con texto/voz, cierre, caption para LinkedIn y 3-5 hashtags.";
    const prompt = [
      "Eres el editor creativo de LinkedOn, una herramienta para profesionales que comparten ideas en LinkedIn.",
      "Escribe en español claro, humano y específico. Evita frases genéricas, exageraciones y el tono de gurú.",
      formatInstruction,
      `Idea de la persona: ${creation.brief}`,
      creation.source_filename ? `La pieza parte de un archivo llamado: ${creation.source_filename}` : "No hay archivo de referencia.",
      "Entrega la respuesta con títulos cortos en Markdown. No incluyas explicaciones sobre tu proceso.",
    ].join("\n\n");

    const response = await openai.responses.create({
      model: process.env.OPENAI_TEXT_MODEL || "gpt-4o-mini",
      input: prompt,
    });
    const raw = response.output_text?.trim();
    if (!raw) throw new Error("OpenAI no devolvió contenido.");

    const result = { raw, model: process.env.OPENAI_TEXT_MODEL || "gpt-4o-mini", generatedAt: new Date().toISOString() };
    const generatedPath = `${userData.user.id}/${creation.id}.json`;
    const upload = await supabase.storage.from("generated-content").upload(
      generatedPath,
      JSON.stringify(result),
      { contentType: "application/json", cacheControl: "3600", upsert: true },
    );
    if (upload.error) throw upload.error;

    const { data: updated, error: updateError } = await supabase.from("creations").update({
      status: "ready",
      result_json: result,
      generated_path: generatedPath,
      error_message: null,
    }).eq("id", creation.id).select().single();
    if (updateError) throw updateError;

    return json(res, 200, { creation: updated });
  } catch (error) {
    const message = error instanceof Error ? error.message : "No se pudo generar la propuesta.";
    await supabase.from("creations").update({ status: "error", error_message: message }).eq("id", creation.id);
    return json(res, 502, { error: message });
  }
}
