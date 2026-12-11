import type { ReactNode } from "react";
import { Search } from "lucide-react";
import { formatTag } from "../lib/format";
import { USERS, type User } from "../shared/library";
import { BucketBuddy } from "./BucketBuddy";
import { buttonStyles } from "./styles";

function Hero({ badge, intro, searching, children }: { badge: string; intro: string; searching: boolean; children: ReactNode }) {
  return (
    <section className="mx-gutter grid grid-cols-1 items-center gap-12 rounded-[28px] border-2 border-ink bg-violet px-[clamp(20px,5vw,72px)] py-[clamp(36px,5vw,72px)] text-surface shadow-pop-lg lg:grid-cols-[minmax(0,1fr)_280px] [&_:focus-visible]:outline-surface">
      <div>
        <p className="mb-5 inline-block rounded-full border-2 border-surface px-3 py-1 text-[14px] font-semibold">
          {badge}
        </p>
        <h1 className="mb-6">
          Describe the shot.
          <br />
          <span className="mt-1 inline-block rounded-[14px] bg-mint px-3 pb-2 pt-1 text-ink">Get the clip.</span>
        </h1>
        <p className="mb-7 max-w-[46ch] text-on-violet">{intro}</p>
        {children}
      </div>
      <div className="max-lg:hidden">
        <BucketBuddy searching={searching} />
      </div>
    </section>
  );
}

type SignInHeroProps = { busy: boolean; onSignIn: (userId: string) => void };

export function SignInHero({ busy, onSignIn }: SignInHeroProps) {
  return (
    <Hero
      badge="Example app"
      intro="A studio where creators search their own videos. Each one only sees what's theirs. Sign in as one of them to try it."
      searching={busy}
    >
      <ul className="grid max-w-[640px] grid-cols-1 gap-3 sm:grid-cols-3" aria-label="Sign in as">
        {USERS.map(({ id, name, about }) => (
          <li key={id}>
            <button
              type="button"
              disabled={busy}
              onClick={() => onSignIn(id)}
              className={`${buttonStyles} h-full w-full flex-col gap-0! rounded-card! py-3!`}
            >
              <span>I'm {name}</span>
              <span className="text-[16px] font-normal">{about}</span>
            </button>
          </li>
        ))}
      </ul>
    </Hero>
  );
}

type SearchHeroProps = {
  user: User;
  query: string;
  tag: string;
  tags: string[];
  searching: boolean;
  onQueryChange: (query: string) => void;
  onTagChange: (tag: string) => void;
  onSearch: (query: string) => void;
};

export function SearchHero({ user, query, tag, tags, searching, onQueryChange, onTagChange, onSearch }: SearchHeroProps) {
  return (
    <Hero
      badge={`Hi ${user.name}`}
      intro="Say what you need and we'll find the exact seconds in your videos."
      searching={searching}
    >
      <form
        role="search"
        className="flex max-w-[720px] flex-col gap-3 sm:flex-row"
        onSubmit={(event) => {
          event.preventDefault();
          onSearch(query);
        }}
      >
        <input
          type="search"
          aria-label="Describe the shot you need"
          placeholder={user.ideas[0]}
          value={query}
          onChange={(event) => onQueryChange(event.target.value)}
          className="flex-1 rounded-full! px-5!"
        />
        <select
          aria-label="Which videos"
          value={tag}
          onChange={(event) => onTagChange(event.target.value)}
          className="rounded-full! px-5! sm:w-auto! sm:shrink-0"
        >
          <option value="">All my videos</option>
          {tags.map((item) => (
            <option key={item} value={item}>
              {formatTag(item)}
            </option>
          ))}
        </select>
        <button type="submit" disabled={searching || !query.trim()} className={`${buttonStyles} shrink-0`}>
          <Search size={18} strokeWidth={2.75} aria-hidden="true" />
          {searching ? "Looking" : "Find clips"}
        </button>
      </form>

      <ul className="mt-5 flex flex-wrap gap-2" aria-label="Ideas to try">
        {user.ideas.map((idea) => (
          <li key={idea}>
            <button
              type="button"
              // aria-disabled, not disabled: a disabled button drops keyboard focus
              aria-disabled={searching}
              onClick={() => !searching && onSearch(idea)}
              className="min-h-11 rounded-full bg-ink/30 px-4 text-[16px] transition-colors duration-150 hover:bg-ink/45 aria-disabled:cursor-not-allowed"
            >
              {idea}
            </button>
          </li>
        ))}
      </ul>
    </Hero>
  );
}
