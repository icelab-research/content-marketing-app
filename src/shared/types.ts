export type RuntimeMode = "demo" | "live";

export type WorkflowTab = "bucket" | "brief" | "review" | "scout";

export type S3IngestStatus = "unindexed" | "pending" | "indexing" | "ready" | "failed";

export type StorageConnectionView = {
  provider: string;
  bucket: string;
  prefix?: string;
  region?: string;
  endpoint_url?: string;
  storage_mode: "managed" | "external_readonly";
  verified_at?: string;
};

export type S3ShootAsset = {
  asset_id: string;
  bucket_key: string;
  filename: string;
  title: string;
  creator: string;
  shoot_label: string;
  duration_ms: number;
  size_bytes: number;
  aspect: "16:9" | "9:16";
  status: S3IngestStatus;
  storage_mode: "external_readonly" | "managed";
  tags: string[];
  thumbnail_url: string;
  playback_url: string;
  indexed_at?: string;
  task_id?: string;
};

export type MomentProvenance =
  | { source: "visual" }
  | { source: "speech"; snippet: string }
  | { source: "screen_text"; snippet: string };

export type MomentHit = {
  clip_id: string;
  asset_id: string;
  title: string;
  creator: string;
  bucket_key: string;
  start_ms: number;
  end_ms: number;
  asset_duration_ms: number;
  score: number;
  match_type: "visual" | "transcript" | "text_in_video";
  provenance: MomentProvenance[];
  transcript_snippet: string;
  visual_note: string;
  thumbnail_url: string;
  playback_url: string;
  tags: string[];
};

export type AskCitationMoment = {
  n: number;
  start_ms: number;
  end_ms: number;
  thumbnail_url?: string;
  quote?: {
    speaker?: string;
    text: string;
  };
};

export type AskVideoResult = {
  asset_id: string;
  question: string;
  summary_status: "on" | "off" | "failed";
  answer_text: string;
  moments: AskCitationMoment[];
  suggested_hook: string;
  suggested_caption: string;
};

export type ExportedClip = {
  id: string;
  asset_id: string;
  title: string;
  creator: string;
  start_ms: number;
  end_ms: number;
  clip_url: string;
  source_playback_url: string;
  expires_at: string;
  size_bytes: number;
  content_type: string;
  thumbnail_url: string;
  transcript_snippet: string;
  is_demo_cut?: boolean;
};

export type UgcMonitor = {
  id: string;
  slug: string;
  text: string;
  index: string;
  threshold: number;
  enabled: boolean;
  created_at: string;
  updated_at: string;
};

export type UgcMonitorEvent = {
  id: string;
  monitor_id: string;
  monitor_slug: string;
  asset_id: string;
  title: string;
  creator: string;
  bucket_key: string;
  matched: boolean;
  score: number;
  start_ms: number;
  end_ms: number;
  match_type: "visual" | "transcript";
  thumbnail_url: string;
  playback_url: string;
  transcript_snippet: string;
  webhook_sent: boolean;
  created_at: string;
};

export type SdkTraceEntry = {
  id: string;
  timestamp: string;
  step: "connections" | "ingest" | "search" | "ask" | "clip" | "monitor";
  label: string;
  method: "GET" | "POST" | "PATCH" | "DELETE";
  endpoint: string;
  duration_ms: number;
  mode: RuntimeMode;
  code_snippet: string;
  response_preview: string;
};

export type WorkspaceBootstrap = {
  live_configured: boolean;
  default_mode: RuntimeMode;
  index_name: string;
  base_url: string;
  connection: StorageConnectionView | null;
  assets: S3ShootAsset[];
  monitors: UgcMonitor[];
  monitor_events: UgcMonitorEvent[];
  traces: SdkTraceEntry[];
  warning?: string;
};
