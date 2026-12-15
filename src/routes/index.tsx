import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { createFileRoute, useHydrated, useRouter, useRouterState } from "@tanstack/react-router";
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
import type { Clip, Moment, Studio as StudioData } from "../shared/types";

const REPO_URL = "https://github.com/icelab-research/content-marketing-app";
const FIRST_PAGE = 3;

type SearchParams = { q?: string };
type Results = { query: string; moments: Moment[] };
type SearchAttempt = { results: Results; failure?: never } | { results?: never; failure: { id: string; message: string } };

export const Route = createFileRoute("/")({
  validateSearch: ({ q }: Record<string, unknown>): SearchParams => ({
    q: typeof q === "string" && q.trim() ? q.trim() : undefined,
  }),
  loaderDeps: ({ search }) => search,
  // the search runs here, so a shared link or the back button shows the same clips
  loader: async ({ deps: { q }, abortController }): Promise<StudioData & { search: SearchAttempt | null }> => {
    const { signal } = abortController;
    const studio = await getStudioFn({ signal });
    if (!studio.user || !q) return { ...studio, search: null };
    try {
      signal.throwIfAborted();
      const moments = await searchFn({ data: q, signal });
      return { ...studio, search: { results: { query: q, moments } } };
    } catch (error) {
      signal.throwIfAborted();
      // the same message can come from a new attempt after the last one was dismissed
      const failure = { id: crypto.randomUUID(), message: error instanceof Error ? error.message : "Search didn't work." };
      return { ...studio, search: { failure } };
    }
  },
  component: HomePage,
});

function HomePage() {
  const { user, videos, pictures, search } = Route.useLoaderData();
  const router = useRouter();
  const navigate = Route.useNavigate();
  const [changingUser, setChangingUser] = useState(false);
  const loginBusy = !useHydrated() || changingUser;
  const [loginProblem, setLoginProblem] = useState<string>();

  async function changeUser(change: () => Promise<unknown>) {
    setChangingUser(true);
    setLoginProblem(undefined);
    try {
      await change();
      // discard searches cached under the former login, including the match we navigate away from
      router.clearCache();
      await navigate({ search: {} });
      await router.invalidate({ sync: true });
      router.clearCache();
      window.scrollTo({ top: 0 });
    } catch (error) {
      setLoginProblem(error instanceof Error ? error.message : "Couldn't change sign-in. Try again.");
    } finally {
      setChangingUser(false);
    }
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
              disabled={loginBusy}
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
          <Studio
            key={`studio-${user.id}`}
            user={user}
            videos={videos}
            attempt={search}
            loginBusy={loginBusy}
            showFeedback={!loginBusy && !loginProblem}
          />
        ) : (
          <SignInHero
            busy={loginBusy}
            onSignIn={(userId) => void changeUser(() => signInFn({ data: userId }))}
          />
        )}
        <Tutorial key={`tutorial-${user?.id}`} signedInAs={user?.id} pictures={pictures} />
      </main>

      <footer className="border-t-2 border-ink px-gutter py-8 text-[16px] text-muted">
        <p>
          Solis, Maya, Claire and Tessa are made up. The videos are by the people named on them, who have nothing to do
          with this app.
        </p>
      </footer>

      {(!user || loginProblem) && <Feedback problem={loginProblem} onClose={() => setLoginProblem(undefined)} />}
    </>
  );
}

function Feedback({ problem, onClose }: { problem?: string; onClose: () => void }) {
  return (
    <div role="status" aria-live="polite" className="pointer-events-none fixed inset-x-4 bottom-5 z-10 flex justify-center">
      {problem && (
        <p className="pointer-events-auto flex max-w-[640px] animate-rise items-center gap-3 rounded-card border-2 py-2 pl-5 pr-2 font-semibold shadow-pop border-error-border bg-error-surface text-error-text">
          <span className="min-w-0 break-words">{problem}</span>
          <button type="button" onClick={onClose} className="min-h-11 shrink-0 px-3 underline underline-offset-4">
            Close
          </button>
        </p>
      )}
    </div>
  );
}

type StudioProps = {
  user: User;
  videos: StudioData["videos"];
  attempt: SearchAttempt | null;
  loginBusy: boolean;
  showFeedback: boolean;
};

function Studio({ user, videos, attempt, loginBusy, showFeedback }: StudioProps) {
  const router = useRouter();
  const navigate = Route.useNavigate();
  const searching = useRouterState({
    select: (state) => state.isLoading && Boolean((state.location.search as SearchParams).q),
  });
  // the box follows the url even before its search is done, so back mid-search puts the old words back
  const typed = useRouterState({ select: (state) => (state.location.search as SearchParams).q ?? "" });
  const [busy, setBusy] = useState<ReadonlySet<string>>(new Set());
  const [problem, setProblem] = useState(attempt?.failure?.message);
  const failure = attempt?.failure;
  useEffect(() => setProblem(failure?.message), [failure]);

  const [lastResults, setLastResults] = useState<Results>();
  const results = attempt?.results ?? (failure ? lastResults : undefined);
  const successfulResults = attempt?.results;
  useEffect(() => {
    if (successfulResults || !failure) setLastResults(successfulResults);
  }, [successfulResults, failure]);

  const [shownFor, setShownFor] = useState<string>();
  const [renewedLibrary, setRenewedLibrary] = useState<{ source: typeof videos; videos: typeof videos; revision: number }>();
  const [picked, setPicked] = useState<Clip[]>([]);
  // a written caption belongs to its clip: take the clip away and the caption goes too
  const [draft, setDraft] = useState<{ text: string; clipId?: string }>({ text: "" });
  const captionSource = useRef<Clip | null>(null);
  const clipList = useRef<HTMLUListElement>(null);

  async function run<T>(name: string, call: () => Promise<T>, onDone: (result: T) => void) {
    setBusy((all) => new Set(all).add(name));
    setProblem(undefined);
    try {
      onDone(await call());
    } catch (error) {
      setProblem(error instanceof Error ? error.message : "That didn't work. Try again.");
    } finally {
      setBusy((all) => new Set([...all].filter((item) => item !== name)));
    }
  }

  function search(text: string) {
    if (loginBusy) return;
    const q = text.trim() || undefined;
    if (q && q === typed) void router.invalidate({ sync: true });
    else void navigate({ search: { q } });
  }

  function refreshLibrary() {
    return run("refresh", () => getStudioFn(), (studio) => {
      if (studio.user?.id !== user.id) {
        setProblem("Your sign-in changed. Reload the page to open your current library.");
        return;
      }
      setRenewedLibrary((previous) => ({
        source: videos,
        videos: studio.videos,
        revision: (previous?.revision ?? 0) + 1,
      }));
    });
  }

  function unpick(id: string) {
    if (captionSource.current?.id === id) captionSource.current = null;
    setPicked((all) => all.filter((clip) => clip.id !== id));
    setDraft((current) => (current.clipId === id ? { text: "" } : current));
  }

  function togglePick(moment: Moment) {
    if (picked.some(({ id }) => id === moment.id)) return unpick(moment.id);
    const { asset_id, start_ms, end_ms } = moment;
    return run(
      `cut:${moment.id}`,
      () => cutClipFn({ data: { asset_id, start_ms, end_ms } }),
      (link) =>
        setPicked((all) => (all.some(({ id }) => id === moment.id) ? all : [...all, { ...moment, ...link }])),
    );
  }

  function writeCaption() {
    const clip = picked[0];
    if (!clip) return;
    const { asset_id, start_ms, end_ms } = clip;
    captionSource.current = clip;
    return run(
      "write",
      () => writeCaptionFn({ data: { asset_id, start_ms, end_ms } }),
      (text) => {
        if (captionSource.current === clip) setDraft({ text, clipId: clip.id });
      },
    );
  }

  function showMore() {
    flushSync(() => setShownFor(results?.query));
    // the button is gone now, so carry keyboard users on to the first new clip
    clipList.current?.children[FIRST_PAGE]?.querySelector("button")?.focus();
  }

  const moments = results?.moments;
  const shown = shownFor === results?.query ? moments : moments?.slice(0, FIRST_PAGE);
  const caption = draft.clipId && !picked.some(({ id }) => id === draft.clipId) ? "" : draft.text;

  return (
    <>
      <SearchHero user={user} query={typed} searching={searching} onSearch={search} />

      {results && moments && shown && (
        <section className="px-gutter" aria-labelledby="clips-title">
          <h2 id="clips-title" className="mb-2">
            {moments.length > 0 ? "Pick your favorites" : "No luck this time"}
          </h2>
          <p className="mb-8 break-words text-muted">Results for “{results.query}”</p>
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
            onCaptionChange={(text) => setDraft((current) => ({ ...current, text }))}
            onWrite={() => void writeCaption()}
            onRemove={unpick}
          />
        </section>
      )}

      <section className="px-gutter" aria-labelledby="library-title">
        <h2 id="library-title" className="mb-8">
          Your videos
        </h2>
        {/* signing twice in the same second can return the same URL. remount to retry failed players. */}
        <Library
          key={renewedLibrary?.revision}
          videos={renewedLibrary?.source === videos ? renewedLibrary.videos : videos}
          refreshing={busy.has("refresh") || loginBusy}
          onRefresh={() => void refreshLibrary()}
        />
      </section>

      {showFeedback && <Feedback problem={problem} onClose={() => setProblem(undefined)} />}
    </>
  );
}
