import * as tus from "tus-js-client";
import { supabase, supabasePublishableKey, getStorageHost } from "./supabase";

const SOURCE_BUCKET = "source-media";

const safeFilename = (filename: string) =>
  filename
    .normalize("NFKD")
    .replace(/[^a-zA-Z0-9._-]/g, "-")
    .replace(/-+/g, "-")
    .toLowerCase();

const createObjectPath = (userId: string, file: File) =>
  `${userId}/${crypto.randomUUID()}-${safeFilename(file.name)}`;

export async function uploadSource(
  userId: string,
  file: File,
  onProgress?: (percentage: number) => void,
) {
  const path = createObjectPath(userId, file);
  const { data: sessionData } = await supabase.auth.getSession();
  const accessToken = sessionData.session?.access_token;

  if (!accessToken) {
    throw new Error("Tu sesión expiró. Vuelve a iniciar sesión e inténtalo de nuevo.");
  }

  if (file.size <= 6 * 1024 * 1024) {
    const { error } = await supabase.storage.from(SOURCE_BUCKET).upload(path, file, {
      cacheControl: "3600",
      contentType: file.type || "application/octet-stream",
      upsert: false,
    });

    if (error) throw error;
    onProgress?.(100);
    return path;
  }

  const endpoint = `${getStorageHost()}/storage/v1/upload/resumable`;

  await new Promise<void>((resolve, reject) => {
    const upload = new tus.Upload(file, {
      endpoint,
      retryDelays: [0, 1000, 3000, 5000],
      headers: {
        Authorization: `Bearer ${accessToken}`,
        apikey: supabasePublishableKey,
      },
      uploadDataDuringCreation: true,
      removeFingerprintOnSuccess: true,
      metadata: {
        bucketName: SOURCE_BUCKET,
        objectName: path,
        contentType: file.type || "application/octet-stream",
        cacheControl: "3600",
      },
      onError: reject,
      onProgress: (bytesUploaded, bytesTotal) => {
        onProgress?.(Math.round((bytesUploaded / bytesTotal) * 100));
      },
      onSuccess: () => resolve(),
    });

    upload.start();
  });

  return path;
}
