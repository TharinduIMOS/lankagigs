import { mediaUrl } from "@/lib/format";
import { BeforeAfter } from "./BeforeAfter";
import { Protected } from "./Protected";

type Item = {
  id: string;
  title: string;
  description: string | null;
  mediaType: string;
  imageKey: string | null;
  beforeKey: string | null;
  videoUrl: string | null;
  category?: { name: string } | null;
};

export function PortfolioGrid({ items, actions }: { items: Item[]; actions?: (id: string) => React.ReactNode }) {
  if (!items.length) return <p className="text-sm text-stone-500">No portfolio items yet.</p>;
  return (
    <Protected>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((it) => (
          <figure key={it.id} className="card overflow-hidden">
            {it.mediaType === "VIDEO_LINK" && it.videoUrl ? (
              <iframe
                src={it.videoUrl}
                title={it.title}
                className="aspect-video w-full"
                allow="accelerometer; encrypted-media; picture-in-picture"
                allowFullScreen
                loading="lazy"
                sandbox="allow-scripts allow-same-origin allow-presentation"
              />
            ) : it.mediaType === "BEFORE_AFTER" && it.beforeKey && it.imageKey ? (
              <BeforeAfter before={mediaUrl(it.beforeKey)!} after={mediaUrl(it.imageKey)!} alt={it.title} />
            ) : (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={mediaUrl(it.imageKey)!} alt={it.title} loading="lazy" className="aspect-[4/3] w-full object-cover" />
            )}
            <figcaption className="p-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-sm font-semibold">{it.title}</p>
                  {it.category && <p className="text-xs text-stone-500">{it.category.name}</p>}
                </div>
                {actions?.(it.id)}
              </div>
              {it.description && <p className="mt-1 text-xs text-stone-600">{it.description}</p>}
            </figcaption>
          </figure>
        ))}
      </div>
    </Protected>
  );
}
