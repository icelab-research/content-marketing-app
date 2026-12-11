import type { User } from "./library";

/** one of the signed-in user's videos, with links that work for an hour. */
export type StudioVideo = {
  asset_id: string;
  title: string;
  filename: string;
  added_on: string;
  duration_ms: number;
  /** every tag except whose it is. */
  tags: string[];
  author: string;
  page: string;
  playback_url: string;
  thumbnail_url: string;
};

export type Studio = {
  demo: boolean;
  user: User | null;
  videos: StudioVideo[];
};

/** a few seconds of one video that match a search. */
export type Moment = {
  id: string;
  asset_id: string;
  heading: string;
  detail: string;
  start_ms: number;
  end_ms: number;
  playback_url: string;
  thumbnail_url: string;
};

/** a moment that was cut out, ready to send. */
export type Clip = Moment & { clip_url: string };
