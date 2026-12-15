import type { ReactNode } from "react";
import { Search } from "lucide-react";
import { ActionButton } from "./ActionButton";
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
            <ActionButton
              disabled={busy}
              onClick={() => onSignIn(id)}
              className={`${buttonStyles} h-full w-full flex-col gap-0! rounded-card! py-3!`}
            >
              <span>I'm {name}</span>
              <span className="text-[16px] font-normal">{about}</span>
            </ActionButton>
          </li>
        ))}
      </ul>
    </Hero>
  );
}

type SearchHeroProps = {
  user: User;
  query: string;
  searching: boolean;
  onSearch: (query: string) => void;
};

/** what's in the search box lives in the url, so a search can be shared or gone back to. */
export function SearchHero({ user, query, searching, onSearch }: SearchHeroProps) {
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
          const form = new FormData(event.currentTarget);
          onSearch(String(form.get("q")));
        }}
      >
        <input
          // a new search in the url (back button, a link) puts its words back in the box
          key={query}
          name="q"
          type="search"
          aria-label="Describe the shot you need"
          placeholder={user.ideas[0]}
          defaultValue={query}
          className="flex-1 rounded-full! px-5!"
        />
        <button type="submit" disabled={searching} className={`${buttonStyles} shrink-0`}>
          <Search size={18} strokeWidth={2.75} aria-hidden="true" />
          {searching ? "Looking" : "Find clips"}
        </button>
      </form>

      <ul className="mt-5 flex flex-wrap gap-2" aria-label="Ideas to try">
        {user.ideas.map((idea) => (
          <li key={idea}>
            <ActionButton
              // aria-disabled, not disabled: a disabled button drops keyboard focus
              aria-disabled={searching}
              onClick={() => !searching && onSearch(idea)}
              className="min-h-11 rounded-full bg-ink/30 px-4 text-[16px] transition-colors duration-150 hover:bg-ink/45 aria-disabled:cursor-not-allowed"
            >
              {idea}
            </ActionButton>
          </li>
        ))}
      </ul>
    </Hero>
  );
}
