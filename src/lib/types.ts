export type CreationFormat = "visual" | "video";
export type CreationStatus = "uploaded" | "generating" | "ready" | "error";

export interface CreationResult {
  raw: string;
  model: string;
  generatedAt: string;
}

export interface Creation {
  id: string;
  user_id: string;
  title: string;
  brief: string;
  format: CreationFormat;
  status: CreationStatus;
  source_path: string | null;
  source_filename: string | null;
  source_mime_type: string | null;
  generated_path: string | null;
  result_json: CreationResult | null;
  error_message: string | null;
  created_at: string;
}
