import { useState } from "react";
import { Check } from "lucide-react";
import type { S3ShootAsset, StorageConnectionView } from "../shared/types";
import { Thumb } from "./SendCard";
import { cardStyles, quietButtonStyles } from "./styles";

type BucketCardProps = {
  connection: StorageConnectionView | null;
  assets: S3ShootAsset[];
  /** live buckets can hold files ice lab hasn't seen, so they're added by path. */
  canAddByPath: boolean;
  onIndex: (asset: S3ShootAsset) => void;
  onAddPath: (path: string) => void;
};

export function BucketCard({ connection, assets, canAddByPath, onIndex, onAddPath }: BucketCardProps) {
  const [path, setPath] = useState("");

  return (
    <section className={`${cardStyles} p-[clamp(20px,3vw,32px)]`} aria-labelledby="bucket-title">
      <h2 id="bucket-title" className="text-[28px]!">
        Your bucket
      </h2>
      <p className="mb-6 mt-3 text-muted">
        {connection ? (
          <>
            Reading from <code className="break-all font-mono text-[15px] text-ink">{connection.bucket}</code>. Nothing gets
            copied or moved.
          </>
        ) : (
          "No bucket connected yet. Add one in the Ice Lab console under Data connectors."
        )}
      </p>

      {canAddByPath && connection && (
        <form
          className="mb-6 flex gap-3"
          onSubmit={(event) => {
            event.preventDefault();
            onAddPath(path.trim());
            setPath("");
          }}
        >
          <input
            aria-label="Path to a video in your bucket"
            placeholder="shoots/new-video.mp4"
            value={path}
            onChange={(event) => setPath(event.target.value)}
          />
          <button type="submit" disabled={!path.trim()} className={quietButtonStyles}>
            Add
          </button>
        </form>
      )}

      <ul className="grid grid-cols-1 gap-4">
        {assets.map((asset) => (
          <li key={asset.asset_id} className="flex items-center gap-4">
            <Thumb src={asset.thumbnail_url} />
            <p className="min-w-0 flex-1">
              <span className="block break-words font-semibold">{asset.title}</span>
              <span className="block text-[16px] text-muted">{asset.creator}</span>
            </p>
            {asset.status === "ready" ? (
              <span className="inline-flex items-center gap-1.5 text-[16px] font-semibold">
                <Check size={18} strokeWidth={3} aria-hidden="true" />
                Ready
              </span>
            ) : asset.status === "indexing" || asset.status === "pending" ? (
              <span className="text-[16px] text-muted">Watching it</span>
            ) : (
              <button
                type="button"
                aria-label={`${asset.status === "failed" ? "Try again with" : "Add"} ${asset.title}`}
                onClick={() => onIndex(asset)}
                className={quietButtonStyles}
              >
                {asset.status === "failed" ? "Try again" : "Add"}
              </button>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
