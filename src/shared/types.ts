export type RuntimeMode = "demo" | "live";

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
  title: string;
  creator: string;
  duration_ms: number;
  tags: string[];
  thumbnail_url: string;
  playback_url: string;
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

export type WorkspaceBootstrap = {
  default_mode: RuntimeMode;
  index_name: string;
  warning?: string;
};
