import { useRef, useState } from "react";
import { flushSync } from "react-dom";
import { createFileRoute, useRouter } from "@tanstack/react-router";
import { Code } from "lucide-react";
import { BucketMark } from "../components/BucketBuddy";
import { ClipCard } from "../components/ClipCard";
import { SearchHero, SignInHero } from "../components/Hero";
import { Library } from "../components/Library";
import { SendCard } from "../components/SendCard";
import { quietButtonStyles } from "../components/styles";
import { Tutorial } from "../components/Tutorial";
import { cutClipFn, getStudioFn, searchFn, signInFn, signOutFn, writeCaptionFn } from "../server/workflow";
import type { User } from "../shared/library";
import type { Clip, Moment, StudioVideo } from "../shared/types";

const REPO_URL = "https://github.com/icelab-research/content-marketing-app";
const FIRST_PAGE = 3;

export const Route = createFileRoute("/")({
  loader: () => getStudioFn(),
  component: HomePage,
});

/** runs one server call: marks it busy and shows what went wrong. */
type Run = <T>(name: string, call: () => Promise<T>, onDone: (result: T) => void) => Promise<void>;

function HomePage() {
  const { demo, user, videos } = Route.useLoaderData();
  const router = useRouter();
  const [busy, setBusy] = useState<ReadonlySet<string>>(new Set());
  const [problem, setProblem] = useState<string>();

  const run: Run = async (name, call, onDone) => {
    setBusy((all) => new Set(all).add(name));
    setProblem(undefined);
    try {
      onDone(await call());
    } catch (error) {
      setProblem(error instanceof Error ? error.message : "That didn't work. Try again.");
    } finally {
      setBusy((all) => new Set([...all].filter((item) => item !== name)));
    }
  };

  function changeUser(change: () => Promise<unknown>) {
    return run("login", () => change().then(() => router.invalidate()), () => window.scrollTo({ top: 0 }));
  }

  return (
    <>
      <header className="flex items-center justify-between gap-4 px-gutter py-5">
        <p className="flex items-center gap-2.5 whitespace-nowrap text-[20px] sm:text-[24px] font-bold tracking-[-0.03em]">
          <BucketMark />
          solis studio
        </p>
        <div className="flex gap-2">
          {user && (
            <button
              type="button"
              disabled={busy.has("login")}
              onClick={() => void changeUser(() => signOutFn())}
              className={`${quietButtonStyles} whitespace-nowrap max-sm:px-4`}
            >
              Sign out
            </button>
          )}
          <a href={REPO_URL} className={`${quietButtonStyles} whitespace-nowrap ${user ? "max-sm:hidden" : "max-sm:px-4"}`}>
            <Code size={18} strokeWidth={2.75} aria-hidden="true" />
            <span>
              <span className="max-[359px]:sr-only">See the </span>code
            </span>
          </a>
        </div>
      </header>

      <main className="grid grid-cols-1 gap-[clamp(56px,7vw,96px)] pb-[clamp(56px,7vw,96px)]">
        {user ? (
          // a new key per user, so nothing of the last one is left on screen
          <Studio key={`studio-${user.id}`} user={user} videos={videos} busy={busy} run={run} />
        ) : (
          <SignInHero
            busy={busy.has("login")}
            onSignIn={(userId) => void changeUser(() => signInFn({ data: userId }))}
          />
        )}
        <Tutorial key={`tutorial-${user?.id}`} signedInAs={user?.id} />
      </main>

      <footer className="border-t-2 border-ink px-gutter py-8 text-[16px] text-muted">
        <p>
          {demo
            ? "Solis, Maya, Claire and Tessa are made up. The videos are by the people named on them, who have nothing to do with this app."
            : "Built with Ice Lab."}
        </p>
      </footer>

      <div role="status" aria-live="polite" className="fixed inset-x-4 bottom-5 z-10 flex justify-center">
        {problem && (
          <p className="flex max-w-[640px] animate-rise items-center gap-3 rounded-card border-2 py-2 pl-5 pr-2 font-semibold shadow-pop border-error-border bg-error-surface text-error-text">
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

type StudioProps = { user: User; videos: StudioVideo[]; busy: ReadonlySet<string>; run: Run };

function Studio({ user, videos, busy, run }: StudioProps) {
  const [query, setQuery] = useState("");
  const [tag, setTag] = useState("");
  // null means nobody has searched yet
  const [moments, setMoments] = useState<Moment[] | null>(null);
  const [showAll, setShowAll] = useState(false);
  const [picked, setPicked] = useState<Clip[]>([]);
  // a written caption belongs to its clip: take the clip away and the caption goes too
  const [draft, setDraft] = useState<{ text: string; clipId?: string }>({ text: "" });
  const clipList = useRef<HTMLUListElement>(null);

  function search(text: string, withTag = tag) {
    if (!text.trim()) return;
    setQuery(text);
    return run(
      "search",
      () => searchFn({ data: { query: text.trim(), tag: withTag } }),
      (found) => {
        setMoments(found);
        setShowAll(false);
      },
    );
  }

  function changeTag(next: string) {
    setTag(next);
    if (moments) void search(query, next);
  }

  function unpick(id: string) {
    setPicked((all) => all.filter((clip) => clip.id !== id));
    setDraft((current) => (current.clipId === id ? { text: "" } : current));
  }

  function togglePick(moment: Moment) {
    if (picked.some(({ id }) => id === moment.id)) return unpick(moment.id);
    const { asset_id, start_ms, end_ms } = moment;
    return run(
      `cut:${moment.id}`,
      () => cutClipFn({ data: { asset_id, start_ms, end_ms } }),
      (clip_url) =>
        setPicked((all) => (all.some(({ id }) => id === moment.id) ? all : [...all, { ...moment, clip_url }])),
    );
  }

  function writeCaption() {
    const clip = picked[0];
    if (!clip) return;
    return run(
      "write",
      () => writeCaptionFn({ data: clip.asset_id }),
      (text) => setDraft({ text, clipId: clip.id }),
    );
  }

  function showMore() {
    flushSync(() => setShowAll(true));
    // the button is gone now, so carry keyboard users on to the first new clip
    clipList.current?.children[FIRST_PAGE]?.querySelector("button")?.focus();
  }

  const tags = [...new Set(videos.flatMap((video) => video.tags))].sort();
  const shownVideos = videos.filter((video) => !tag || video.tags.includes(tag));
  const shown = showAll ? moments : moments?.slice(0, FIRST_PAGE);
  const caption = draft.clipId && !picked.some(({ id }) => id === draft.clipId) ? "" : draft.text;

  return (
    <>
      <SearchHero
        user={user}
        query={query}
        tag={tag}
        tags={tags}
        searching={busy.has("search")}
        onQueryChange={setQuery}
        onTagChange={changeTag}
        onSearch={(text) => void search(text)}
      />

      {moments && shown && (
        <section className="px-gutter" aria-labelledby="clips-title">
          <h2 id="clips-title" className="mb-8">
            {moments.length > 0 ? "Pick your favorites" : "No luck this time"}
          </h2>
          {moments.length === 0 && <p className="text-muted">None of your videos look like that. Try other words.</p>}
          <ul ref={clipList} className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
            {shown.map((moment) => (
              <ClipCard
                key={moment.id}
                hit={moment}
                picked={picked.some(({ id }) => id === moment.id)}
                cutting={busy.has(`cut:${moment.id}`)}
                onToggle={(item) => void togglePick(item)}
              />
            ))}
          </ul>
          {moments.length > shown.length && (
            <button type="button" onClick={showMore} className={`${quietButtonStyles} mt-6`}>
              Show {moments.length - shown.length} more
            </button>
          )}
        </section>
      )}

      {(moments || picked.length > 0) && (
        <section className="px-gutter" aria-labelledby="send-title">
          <h2 id="send-title" className="mb-8">
            Send it to the team
          </h2>
          <SendCard
            clips={picked}
            caption={caption}
            writing={busy.has("write")}
            onCaptionChange={(text) => setDraft({ text })}
            onWrite={() => void writeCaption()}
            onRemove={unpick}
          />
        </section>
      )}

      <section className="px-gutter" aria-labelledby="library-title">
        <h2 id="library-title" className="mb-8">
          Your videos
        </h2>
        <Library videos={shownVideos} />
      </section>
    </>
  );
}
