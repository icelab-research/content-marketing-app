import type { KeyboardEvent } from "react";
import { Code2, Database, Film, Radio, Search } from "lucide-react";
import type {
  RuntimeMode,
  StorageConnectionView,
  WorkflowTab,
} from "../shared/types";

type TopBarProps = {
  activeTab: WorkflowTab;
  onSelectTab: (tab: WorkflowTab) => void;
  connection: StorageConnectionView | null;
  mode: RuntimeMode;
  liveConfigured: boolean;
  onToggleMode: (next: RuntimeMode) => void;
  unindexedCount: number;
  clipCount: number;
  eventCount: number;
  traceCount: number;
  onOpenTraceDrawer: () => void;
};

const TABS: Array<{
  id: WorkflowTab;
  label: string;
  icon: typeof Search;
}> = [
  { id: "brief", label: "Campaign brief", icon: Search },
  { id: "bucket", label: "S3 bucket", icon: Database },
  { id: "review", label: "Review card", icon: Film },
  { id: "scout", label: "UGC scout", icon: Radio },
];

export function TopBar({
  activeTab,
  onSelectTab,
  connection,
  mode,
  liveConfigured,
  onToggleMode,
  unindexedCount,
  clipCount,
  eventCount,
  traceCount,
  onOpenTraceDrawer,
}: TopBarProps) {
  function handleTabKeyDown(e: KeyboardEvent<HTMLButtonElement>, idx: number) {
    if (e.key === "ArrowRight") {
      e.preventDefault();
      const next = TABS[(idx + 1) % TABS.length]!;
      onSelectTab(next.id);
      document.getElementById(`tab-${next.id}`)?.focus();
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      const prev = TABS[(idx - 1 + TABS.length) % TABS.length]!;
      onSelectTab(prev.id);
      document.getElementById(`tab-${prev.id}`)?.focus();
    } else if (e.key === "Home") {
      e.preventDefault();
      onSelectTab(TABS[0]!.id);
      document.getElementById(`tab-${TABS[0]!.id}`)?.focus();
    } else if (e.key === "End") {
      e.preventDefault();
      const last = TABS[TABS.length - 1]!;
      onSelectTab(last.id);
      document.getElementById(`tab-${last.id}`)?.focus();
    }
  }

  return (
    <header className="sticky top-0 z-30 border-b border-[var(--hairline)] bg-[var(--surface)]">
      <div className="mx-auto flex max-w-[1400px] flex-wrap items-center justify-between lg:h-14 lg:flex-nowrap lg:gap-4 lg:px-6">
        {/* Brand + S3 status */}
        <div className="order-1 flex h-12 shrink-0 items-center gap-3 pl-4 lg:h-full lg:pl-0">
          <div className="flex items-center gap-2.5 whitespace-nowrap">
            <span
              className="flex h-6 w-6 shrink-0 items-center justify-center bg-[var(--ink)] text-xs font-semibold text-white"
              aria-hidden="true"
            >
              S
            </span>
            <span className="text-sm font-semibold tracking-[-0.02em] text-[var(--ink)]">
              Solis Studio
            </span>
          </div>

          <button
            type="button"
            onClick={() => onSelectTab("bucket")}
            className="hidden shrink-0 items-center gap-2 whitespace-nowrap border border-[var(--hairline)] bg-[var(--canvas)] px-2.5 py-1 text-xs text-[var(--ink)] transition-colors hover:bg-[var(--quiet)] xl:inline-flex"
            title="Inspect connected AWS S3 bucket"
          >
            <span
              className={`h-2 w-2 shrink-0 ${
                connection ? "bg-[var(--success)]" : "bg-[var(--warn)]"
              }`}
              aria-hidden="true"
            />
            <span className="font-mono text-[11px]">
              {connection ? `s3://${connection.bucket}` : "No S3 bucket"}
            </span>
            {connection && (
              <span className="text-[11px] text-[var(--muted-fg)]">
                · zero-copy
              </span>
            )}
          </button>
        </div>

        {/* Single accessible tablist: full-width second row on mobile/tablet, centered inline on desktop */}
        <div
          role="tablist"
          aria-label="Content marketing workflow"
          className="order-3 flex h-11 w-full items-stretch overflow-x-auto border-t border-[var(--hairline)] px-2 lg:order-2 lg:h-full lg:w-auto lg:border-t-0 lg:px-0"
        >
          {TABS.map((tab, idx) => {
            const Icon = tab.icon;
            const selected = activeTab === tab.id;
            const badge =
              tab.id === "bucket" && unindexedCount > 0
                ? unindexedCount
                : tab.id === "review" && clipCount > 0
                  ? clipCount
                  : tab.id === "scout" && eventCount > 0
                    ? eventCount
                    : null;

            return (
              <button
                key={tab.id}
                id={`tab-${tab.id}`}
                type="button"
                role="tab"
                aria-selected={selected}
                tabIndex={selected ? 0 : -1}
                onClick={() => onSelectTab(tab.id)}
                onKeyDown={(e) => handleTabKeyDown(e, idx)}
                className="workflow-tab"
              >
                <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{tab.label}</span>
                {badge !== null && (
                  <span className="inline-flex min-w-[18px] items-center justify-center bg-[var(--quiet)] px-1 text-[11px] font-medium tabular-nums text-[var(--ink)]">
                    {badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Mode & SDK Trace */}
        <div className="order-2 flex h-12 shrink-0 items-center gap-2 pr-4 lg:order-3 lg:h-full lg:pr-0">
          <div
            className="hidden items-center border border-[var(--hairline)] bg-[var(--canvas)] p-0.5 sm:inline-flex"
            role="group"
            aria-label="SDK runtime mode"
          >
            <button
              type="button"
              onClick={() => onToggleMode("demo")}
              aria-pressed={mode === "demo"}
              className={`whitespace-nowrap px-2 py-1 text-xs font-medium transition-colors ${
                mode === "demo"
                  ? "bg-[var(--ink)] text-white"
                  : "text-[var(--muted-fg)] hover:text-[var(--ink)]"
              }`}
            >
              Demo
            </button>
            <button
              type="button"
              disabled={!liveConfigured}
              onClick={() => onToggleMode("live")}
              aria-pressed={mode === "live"}
              title={
                liveConfigured
                  ? "Use live Ice Lab API via ICELAB_API_KEY"
                  : "Set ICELAB_API_KEY in .env to enable live SDK mode"
              }
              className={`whitespace-nowrap px-2 py-1 text-xs font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-45 ${
                mode === "live"
                  ? "bg-[var(--ink)] text-white"
                  : "text-[var(--muted-fg)] hover:text-[var(--ink)]"
              }`}
            >
              Live SDK
            </button>
          </div>

          <button
            type="button"
            onClick={onOpenTraceDrawer}
            aria-label={`Open SDK trace (${traceCount} calls)`}
            className="btn-base btn-secondary h-8 px-2.5 text-xs"
          >
            <Code2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>SDK trace</span>
            <span className="bg-[var(--surface)] px-1.5 py-0.5 text-[11px] tabular-nums text-[var(--ink)]">
              {traceCount}
            </span>
          </button>
        </div>
      </div>
    </header>
  );
}
