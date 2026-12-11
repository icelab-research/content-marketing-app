import { Search } from "lucide-react";
import { CAMPAIGN_BRIEF_PRESETS } from "../server/demo-catalog";
import { BucketBuddy } from "./BucketBuddy";
import { buttonStyles } from "./styles";

type HeroProps = {
  badge: string;
  query: string;
  searching: boolean;
  onQueryChange: (query: string) => void;
  onSearch: (query: string) => void;
};

export function Hero({ badge, query, searching, onQueryChange, onSearch }: HeroProps) {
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
        <p className="mb-7 max-w-[46ch] text-on-violet">
          Your videos stay in your own S3 bucket. Say what you need and we'll find the exact seconds.
        </p>

        <form
          role="search"
          className="flex max-w-[640px] flex-col gap-3 sm:flex-row"
          onSubmit={(event) => {
            event.preventDefault();
            onSearch(query);
          }}
        >
          <input
            type="search"
            aria-label="Describe the shot you need"
            placeholder="Someone opening the box, surprised"
            value={query}
            onChange={(event) => onQueryChange(event.target.value)}
            className="flex-1 rounded-full! px-5!"
          />
          <button type="submit" disabled={searching || !query.trim()} className={`${buttonStyles} shrink-0`}>
            <Search size={18} strokeWidth={2.75} aria-hidden="true" />
            {searching ? "Looking" : "Find clips"}
          </button>
        </form>

        <ul className="mt-5 flex flex-wrap gap-2" aria-label="Ideas to try">
          {CAMPAIGN_BRIEF_PRESETS.map((preset) => (
            <li key={preset.id}>
              <button
                type="button"
                disabled={searching}
                onClick={() => {
                  onQueryChange(preset.query);
                  onSearch(preset.query);
                }}
                className="min-h-11 rounded-full bg-ink/30 px-4 text-[16px] transition-colors duration-150 hover:bg-ink/45"
              >
                {preset.label}
              </button>
            </li>
          ))}
        </ul>
      </div>
      <div className="max-lg:hidden">
        <BucketBuddy searching={searching} />
      </div>
    </section>
  );
}
