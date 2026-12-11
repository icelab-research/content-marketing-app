import { useRef, useState } from "react";
import { flushSync } from "react-dom";
import { createFileRoute } from "@tanstack/react-router";
import { Code } from "lucide-react";
import { BucketMark } from "../components/BucketBuddy";
import { ClipCard } from "../components/ClipCard";
import { Hero } from "../components/Hero";
import { SendCard } from "../components/SendCard";
import { quietButtonStyles } from "../components/styles";
import { Tutorial } from "../components/Tutorial";
import { CAMPAIGN_BRIEF_PRESETS, searchDemoMoments } from "../server/demo-catalog";
import { askAssetFn, exportClipFn, getWorkspaceStateFn, searchBriefFn } from "../server/workflow";
import type { ExportedClip, MomentHit } from "../shared/types";

const REPO_URL = "https://github.com/icelab-research/content-marketing-app";
const FIRST_QUERY = CAMPAIGN_BRIEF_PRESETS[0].query;
const FIRST_PAGE = 3;
const MODALITIES: Array<"video" | "transcript"> = ["video", "transcript"];
const THRESHOLD = 0.55;

export const Route = createFileRoute("/")({
  loader: async () => {
    const workspace = await getWorkspaceStateFn();
    // live searches cost credits, so only the demo starts with one already run
    const hits =
      workspace.default_mode === "demo"
        ? searchDemoMoments({ query: FIRST_QUERY, modalities: MODALITIES, threshold: THRESHOLD })
        : null;
    return { workspace, hits };
  },
  component: StudioPage,
});

type Picked = { hit: MomentHit; clip: ExportedClip };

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
  const [busy, setBusy] = useState<ReadonlySet<string>>(new Set());
  const clipList = useRef<HTMLUListElement>(null);
  const [problem, setProblem] = useState(workspace.warning);

  /** runs one sdk call: marks it busy and shows what went wrong. */
  async function run<T>(
    name: string,
    call: () => Promise<T>,
    onDone: (result: T) => void,
  ): Promise<boolean> {
    setBusy((all) => new Set(all).add(name));
    setProblem(undefined);
    try {
      const result = await call();
      onDone(result);
      return true;
    } catch (error) {
      setProblem(error instanceof Error ? error.message : "That didn't work. Try again.");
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
    setDraft((current) => (current.clipId === clipId ? { text: "" } : current));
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
    if (!clip) return;
    return run(
      "write",
      () =>
        askAssetFn({
          data: {
            mode,
            asset_id: clip.asset_id,
            index,
            question: "Write a short, friendly social caption for this video. Two sentences at most.",
          },
        }),
      // drop the [1] style citations, they mean nothing in a post
      ({ result }) => setDraft({ text: result.suggested_caption.replace(/\s*\[\d+\]/g, ""), clipId: clip.id }),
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

  return (
    <>
      <header className="flex items-center justify-between gap-4 px-gutter py-5">
        <p className="flex items-center gap-2.5 whitespace-nowrap text-[20px] sm:text-[24px] font-bold tracking-[-0.03em]">
          <BucketMark />
          solis studio
        </p>
        <a href={REPO_URL} className={`${quietButtonStyles} whitespace-nowrap max-sm:px-4`}>
          <Code size={18} strokeWidth={2.75} aria-hidden="true" />
          <span>
            <span className="max-[359px]:sr-only">See the </span>code
          </span>
        </a>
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

        <Tutorial />
      </main>

      <footer className="border-t-2 border-ink px-gutter py-8 text-[16px]">
        <p className="text-muted">
          {isDemo ? "Solis is a made-up brand. The names and quotes are made up too." : "Built with Ice Lab."}
        </p>
      </footer>

      <div role="status" aria-live="polite" className="fixed inset-x-4 bottom-5 z-10 flex justify-center">
        {problem && (
          <p
            className="flex max-w-[640px] animate-rise items-center gap-3 rounded-card border-2 py-2 pl-5 pr-2 font-semibold shadow-pop border-error-border bg-error-surface text-error-text"
          >
            <span className="min-w-0 break-words">{problem}</span>
            <button
              type="button"
              onClick={() => setProblem(undefined)}
              className="min-h-11 shrink-0 px-3 underline underline-offset-4"
            >
              Close
            </button>
          </p>
        )}
      </div>
    </>
  );
}
