import { createFileRoute } from "@tanstack/react-router";
import { parseStorageRef } from "@/lib/storage-ref";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const notFound = () => new Response("Not found", { status: 404 });

/**
 * Stable public address for the cover of a published program or course,
 * used as the share thumbnail (og:image). Only covers of published items
 * are served; nothing else in storage is reachable from here.
 */
export const Route = createFileRoute("/api/public/cover/$kind/$id")({
  server: {
    handlers: {
      GET: async ({ params }) => {
        const table = params.kind === "software" ? "softwares" : params.kind === "course" ? "courses" : null;
        if (!table || !UUID.test(params.id)) return notFound();

        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { data: row } = await supabaseAdmin
          .from(table)
          .select("image_url")
          .eq("id", params.id)
          .eq("status", "published")
          .maybeSingle();
        const imageUrl = row?.image_url;
        if (!imageUrl) return notFound();

        const ref = parseStorageRef(imageUrl, /^covers\//);
        if (!ref) {
          // Capa hospedada em outro endereço: apenas redireciona.
          return /^https:\/\//.test(imageUrl) ? Response.redirect(imageUrl, 302) : notFound();
        }

        // O WhatsApp ignora miniaturas pesadas (acima de ~300 KB), então a capa
        // é entregue reduzida; se a redução falhar, vai a imagem original.
        const bucket = supabaseAdmin.storage.from(ref.bucket);
        const small = await bucket.download(ref.path, {
          transform: { width: 600, height: 600, resize: "contain", quality: 70 },
        });
        const { data: file, error } = small.data ? small : await bucket.download(ref.path);
        if (error || !file) return notFound();

        return new Response(file, {
          headers: {
            "Content-Type": file.type || "image/jpeg",
            "Cache-Control": "public, max-age=3600",
          },
        });
      },
    },
  },
});
