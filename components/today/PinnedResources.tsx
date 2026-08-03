import { Card, CardTitle } from "@/components/ui/Card";
import type { PinnedResource } from "@/lib/types";

export default function PinnedResources({ resources }: { resources: PinnedResource[] }) {
  if (resources.length === 0) return null;
  return (
    <Card>
      <CardTitle>Pinned by your admin</CardTitle>
      <div className="space-y-2">
        {resources.map((r) => (
          <a
            key={r.id}
            href={r.link ?? undefined}
            target="_blank"
            rel="noreferrer"
            className="block rounded-lg bg-white/5 hover:bg-white/10 px-3 py-2 transition"
          >
            <p className="text-sm font-medium text-gray-100">{r.title}</p>
            {r.description && <p className="text-xs text-gray-400">{r.description}</p>}
          </a>
        ))}
      </div>
    </Card>
  );
}
