import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { parseStorageRef } from "./storage-ref";

/** Returns a short-lived signed URL for a public cover/video asset. */
export const getPublicAssetUrl = createServerFn({ method: "POST" })
  .inputValidator((data) => z.object({ value: z.string().min(1) }).parse(data))
  .handler(async ({ data }) => {
    const ref = parseStorageRef(data.value);
    if (!ref) return { url: null as string | null };

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: signed, error } = await supabaseAdmin.storage
      .from(ref.bucket)
      .createSignedUrl(ref.path, 60 * 60);

    if (error || !signed?.signedUrl) return { url: null as string | null };
    return { url: signed.signedUrl };
  });
