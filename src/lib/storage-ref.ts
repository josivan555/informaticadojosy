const ALLOWED_BUCKETS = ["softwares", "courses"] as const;

/** Accepts a full storage public URL or a "bucket/path" string. */
export function parseStorageRef(
  value: string,
  folders: RegExp = /^(covers|videos)\//,
): { bucket: string; path: string } | null {
  const marker = "/object/public/";
  const idx = value.indexOf(marker);
  if (idx === -1 && /^https?:\/\//.test(value)) return null;
  const raw = idx === -1 ? value : value.slice(idx + marker.length).split("?")[0]!;
  let decoded: string;
  try {
    decoded = decodeURIComponent(raw).replace(/^\/+/, "");
  } catch {
    return null;
  }
  const [bucket, ...rest] = decoded.split("/");
  const path = rest.join("/");
  if (!bucket || !path) return null;
  if (!(ALLOWED_BUCKETS as readonly string[]).includes(bucket)) return null;
  // Only media folders are exposed publicly.
  if (!folders.test(path)) return null;
  return { bucket, path };
}
