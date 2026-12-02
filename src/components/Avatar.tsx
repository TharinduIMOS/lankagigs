import { mediaUrl } from "@/lib/format";

export function Avatar({ name, avatarKey, size = 40 }: { name: string; avatarKey?: string | null; size?: number }) {
  const url = mediaUrl(avatarKey);
  const initials = name.split(" ").map((p) => p[0]).join("").slice(0, 2).toUpperCase();
  return url ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={url} alt={name} width={size} height={size} className="shrink-0 rounded-full object-cover" style={{ width: size, height: size }} />
  ) : (
    <span
      className="inline-flex shrink-0 items-center justify-center rounded-full bg-brand-100 font-semibold text-brand-700"
      style={{ width: size, height: size, fontSize: size / 2.6 }}
      aria-hidden
    >
      {initials}
    </span>
  );
}
