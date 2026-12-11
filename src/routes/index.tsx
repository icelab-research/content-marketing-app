import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { createFileRoute } from "@tanstack/react-router";
import { Code } from "lucide-react";
import { BucketCard } from "../components/BucketCard";
import { BucketMark } from "../components/BucketBuddy";
import { ClipCard } from "../components/ClipCard";
import { CodeDrawer } from "../components/CodeDrawer";
import { Hero } from "../components/Hero";
import { LookoutCard } from "../components/LookoutCard";
import { SendCard } from "../components/SendCard";
import { quietButtonStyles } from "../components/styles";
import { CAMPAIGN_BRIEF_PRESETS, INCOMING_DEMO_ASSET, searchDemoMoments } from "../server/demo-catalog";
import {
  askAssetFn,
  createMonitorFn,
  exportClipFn,
  getWorkspaceStateFn,
  ingestS3ObjectFn,
  searchBriefFn,
  simulateIncomingS3UploadFn,
  toggleMonitorFn,
} from "../server/workflow";
import type { ExportedClip, MomentHit, S3ShootAsset, SdkTraceEntry, UgcMonitor, UgcMonitorEvent } from "../shared/types";

const FIRST_QUERY = CAMPAIGN_BRIEF_PRESETS[0].query;
const FIRST_PAGE = 3;
const MODALITIES: Array<"video" | "transcript"> = ["video", "transcript"];
const THRESHOLD = 0.55;

export const Route = createFileRoute("/")({
  loader: async () => {
    const workspace = await getWorkspaceStateFn({ data: {} });
    // live searches cost credits, so only the demo starts with one already run
    const hits =
      workspace.default_mode === "demo"
        ? searchDemoMoments({
            query: FIRST_QUERY,
            indexedAssetIds: readyIds(workspace.assets),
            modalities: MODALITIES,
            threshold: THRESHOLD,
            assets: workspace.assets,
          })
        : null;
    return { workspace, hits };
  },
  component: StudioPage,
});

type Picked = { hit: MomentHit; clip: ExportedClip };

function readyIds(assets: S3ShootAsset[]) {
  return assets.filter((asset) => asset.status === "ready").map((asset) => asset.asset_id);
}

/** a lookout match has everything a search hit does, so it can be picked the same way. */
function hitFromEvent(event: UgcMonitorEvent): MomentHit {
  return {
    ...event,
    clip_id: `${event.asset_id}:${event.start_ms}:${event.end_ms}`,
    asset_duration_ms: event.end_ms,
    provenance: [{ source: "visual" }],
    visual_note: "",
    tags: [],
  };
}

function StudioPage() {
  const { workspace, hits: firstHits } = Route.useLoaderData();
  const mode = workspace.default_mode;
  const isDemo = mode === "demo";
  const index = workspace.index_name;

  const [query, setQuery] = useState<string>(isDemo ? FIRST_QUERY : "");
  // null means nobody has searched yet
  const [hits, setHits] = useState<MomentHit[] | null>(firstHits);
  const [showAll, setShowAll] = useState(false);
  const [picked, setPicked] = useState<Picked[]>([]);
  // a written caption belongs to its clip: take the clip away and the caption goes too
  const [draft, setDraft] = useState<{ text: string; clipId?: string }>({ text: "" });
  const [assets, setAssets] = useState(workspace.assets);
  const [monitors, setMonitors] = useState(workspace.monitors);
  const [events, setEvents] = useState(workspace.monitor_events);
  const [traces, setTraces] = useState(workspace.traces);
  const [codeOpen, setCodeOpen] = useState(false);
  const [busy, setBusy] = useState<ReadonlySet<string>>(new Set());
  const clipList = useRef<HTMLUListElement>(null);
  const [notice, setNotice] = useState<{ text: string; isError?: boolean } | null>(
    workspace.warning ? { text: workspace.warning, isError: true } : null,
  );

  // good news clears itself. errors stay until you close them.
  useEffect(() => {
    if (!notice || notice.isError) return;
    const timer = setTimeout(() => setNotice(null), 4000);
    return () => clearTimeout(timer);
  }, [notice]);

  /** runs one sdk call: marks it busy, records its code, and shows what went wrong. */
  async function run<T extends { trace: SdkTraceEntry }>(
    name: string,
    call: () => Promise<T>,
    onDone: (result: T) => void,
  ): Promise<boolean> {
    setBusy((all) => new Set(all).add(name));
    setNotice(null);
    try {
      const result = await call();
      setTraces((all) => [result.trace, ...all].slice(0, 30));
      onDone(result);
      return true;
    } catch (error) {
      setNotice({ text: error instanceof Error ? error.message : "That didn't work. Try again.", isError: true });
      return false;
    } finally {
      setBusy((all) => new Set([...all].filter((item) => item !== name)));
    }
  }

  function search(text: string) {
    if (!text.trim()) return;
    return run(
      "search",
      () =>
        searchBriefFn({
          data: {
            mode,
            query: text.trim(),
            index,
            modalities: MODALITIES,
            threshold: THRESHOLD,
            indexedAssetIds: readyIds(assets),
            demoAssets: assets,
          },
        }),
      ({ results }) => {
        setHits(results);
        setShowAll(false);
      },
    );
  }

  function unpick(clipId: string) {
    setPicked((all) => all.filter(({ clip }) => clip.id !== clipId));
  }

  function togglePick(hit: MomentHit) {
    const existing = picked.find((pick) => pick.hit.clip_id === hit.clip_id);
    if (existing) return unpick(existing.clip.id);
    return run(
      `cut:${hit.clip_id}`,
      () => exportClipFn({ data: { mode, index, hit } }),
      ({ clip }) =>
        setPicked((all) => (all.some((pick) => pick.clip.id === clip.id) ? all : [...all, { hit, clip }])),
    );
  }

  function writeCaption() {
    const clip = picked[0]?.clip;
    const asset = assets.find((item) => item.asset_id === clip?.asset_id);
    if (!clip || !asset) return;
    return run(
      "write",
      () =>
        askAssetFn({
          data: {
            mode,
            asset,
            index,
            question: "Write a short, friendly social caption for this video. Two sentences at most.",
          },
        }),
      // drop the [1] style citations, they mean nothing in a post
      ({ result }) => setDraft({ text: result.suggested_caption.replace(/\s*\[\d+\]/g, ""), clipId: clip.id }),
    );
  }

  async function indexAsset(asset: S3ShootAsset) {
    const setStatus = (status: S3ShootAsset["status"]) =>
      setAssets((all) => all.map((item) => (item.asset_id === asset.asset_id ? { ...item, status } : item)));
    setStatus("indexing");
    const ok = await run(
      `index:${asset.asset_id}`,
      () =>
        ingestS3ObjectFn({
          data: { mode, bucket_key: asset.bucket_key, asset_id: asset.asset_id, index, tags: asset.tags },
        }),
      ({ status }) => {
        setStatus(status);
        setNotice({
          text:
            status === "ready"
              ? `${asset.title} is ready to search.`
              : `Watching ${asset.title} now. Refresh in a few minutes to search it.`,
        });
      },
    );
    if (!ok) setStatus("failed");
  }

  function addByPath(path: string) {
    const filename = path.split("/").pop() || path;
    const asset: S3ShootAsset = {
      asset_id: path.replace(/\.[^./]+$/, "").replace(/[^a-zA-Z0-9-]+/g, "-").toLowerCase(),
      bucket_key: path,
      filename,
      title: filename,
      creator: "Your bucket",
      shoot_label: index,
      duration_ms: 0,
      size_bytes: 0,
      aspect: "16:9",
      status: "unindexed",
      storage_mode: "external_readonly",
      tags: [],
      thumbnail_url: "",
      playback_url: "",
    };
    setAssets((all) => [asset, ...all.filter((item) => item.asset_id !== asset.asset_id)]);
    return indexAsset(asset);
  }

  function addMonitor(text: string) {
    return run(
      "monitor",
      () => createMonitorFn({ data: { mode, text, slug: text, index, threshold: 0.7 } }),
      ({ monitor }) => setMonitors((all) => [...all, monitor]),
    );
  }

  function toggleMonitor(monitor: UgcMonitor) {
    return run(
      `toggle:${monitor.id}`,
      () => toggleMonitorFn({ data: { mode, monitor_id: monitor.id, enabled: !monitor.enabled } }),
      ({ enabled }) =>
        setMonitors((all) => all.map((item) => (item.id === monitor.id ? { ...item, enabled } : item))),
    );
  }

  function pretendUpload() {
    return run(
      "upload",
      () => simulateIncomingS3UploadFn({ data: { index, activeMonitors: monitors } }),
      ({ asset, event }) => {
        setAssets((all) => [asset, ...all]);
        if (event) setEvents((all) => [event, ...all]);
        else setNotice({ text: `${asset.title} landed. Nothing on your lookout list matched.` });
      },
    );
  }

  function showMore() {
    flushSync(() => setShowAll(true));
    // the button is gone now, so carry keyboard users on to the first new clip
    clipList.current?.children[FIRST_PAGE]?.querySelector("button")?.focus();
  }

  const caption = draft.clipId && !picked.some(({ clip }) => clip.id === draft.clipId) ? "" : draft.text;
  const shown = showAll ? hits : hits?.slice(0, FIRST_PAGE);
  const pickedIds = new Set(picked.map(({ hit }) => hit.clip_id));
  const uploadLanded = assets.some((asset) => asset.asset_id === INCOMING_DEMO_ASSET.asset_id);

  return (
    <>
      <header className="flex items-center justify-between gap-4 px-gutter py-5">
        <p className="flex items-center gap-2.5 whitespace-nowrap text-[20px] sm:text-[24px] font-bold tracking-[-0.03em]">
          <BucketMark />
          solis studio
        </p>
        <button type="button" onClick={() => setCodeOpen(true)} className={`${quietButtonStyles} whitespace-nowrap max-sm:px-4`}>
          <Code size={18} strokeWidth={2.75} aria-hidden="true" />
          <span>
            <span className="max-[359px]:sr-only">See the </span>code
          </span>
        </button>
      </header>

      <main className="grid grid-cols-1 gap-[clamp(56px,7vw,96px)] pb-[clamp(56px,7vw,96px)]">
        <Hero
          badge={isDemo ? "Demo videos" : "Your videos"}
          query={query}
          searching={busy.has("search")}
          onQueryChange={setQuery}
          onSearch={(text) => void search(text)}
        />

        {shown && hits && (
          <section className="px-gutter" aria-labelledby="clips-title">
            <h2 id="clips-title" className="mb-8">
              {hits.length > 0 ? "Pick your favorites" : "No luck this time"}
            </h2>
            {hits.length === 0 && <p className="text-muted">Nothing in the bucket looks like that. Try other words.</p>}
            <ul ref={clipList} className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
              {shown.map((hit) => (
                <ClipCard
                  key={hit.clip_id}
                  hit={hit}
                  picked={pickedIds.has(hit.clip_id)}
                  cutting={busy.has(`cut:${hit.clip_id}`)}
                  onToggle={(item) => void togglePick(item)}
                />
              ))}
            </ul>
            {hits.length > shown.length && (
              <button type="button" onClick={showMore} className={`${quietButtonStyles} mt-6`}>
                Show {hits.length - shown.length} more
              </button>
            )}
          </section>
        )}

        <section className="px-gutter" aria-labelledby="send-title">
          <h2 id="send-title" className="mb-8">
            Send it to the team
          </h2>
          <SendCard
            clips={picked.map(({ clip }) => clip)}
            caption={caption}
            writing={busy.has("write")}
            onCaptionChange={(text) => setDraft({ text })}
            onWrite={() => void writeCaption()}
            onRemove={unpick}
          />
        </section>

        <div className="grid grid-cols-1 items-start gap-5 px-gutter lg:grid-cols-2">
          <BucketCard
            connection={workspace.connection}
            assets={assets}
            canAddByPath={!isDemo}
            onIndex={(asset) => void indexAsset(asset)}
            onAddPath={(path) => void addByPath(path)}
          />
          <LookoutCard
            monitors={monitors}
            events={events}
            pickedIds={pickedIds}
            adding={busy.has("monitor")}
            onAdd={(text) => void addMonitor(text)}
            onToggle={(monitor) => void toggleMonitor(monitor)}
            onUse={(event) => void togglePick(hitFromEvent(event))}
            onPretendUpload={isDemo && !uploadLanded ? () => void pretendUpload() : undefined}
          />
        </div>
      </main>

      <footer className="flex flex-wrap items-center justify-between gap-x-8 gap-y-3 border-t-2 border-ink px-gutter py-8 text-[16px]">
        <p className="text-muted">
          {isDemo ? "Solis is a made-up brand. The names and quotes are made up too." : "Built with Ice Lab."}
        </p>
        <a
          href="https://github.com/icelab-research/content-marketing-app"
          className="py-2 underline underline-offset-[5px] hover:text-violet"
        >
          Get this app on GitHub
        </a>
      </footer>

      <div role="status" aria-live="polite" className="fixed inset-x-4 bottom-5 z-10 flex justify-center">
        {notice && (
          <p
            className={`flex max-w-[640px] animate-rise items-center gap-3 rounded-card border-2 py-2 pl-5 pr-2 font-semibold shadow-pop ${notice.isError ? "border-error-border bg-error-surface text-error-text" : "border-ink bg-mint"}`}
          >
            <span className="min-w-0 break-words">{notice.text}</span>
            <button
              type="button"
              onClick={() => setNotice(null)}
              className="min-h-11 shrink-0 px-3 underline underline-offset-4"
            >
              Close
            </button>
          </p>
        )}
      </div>

      <CodeDrawer open={codeOpen} onClose={() => setCodeOpen(false)} traces={traces} />
    </>
  );
}
