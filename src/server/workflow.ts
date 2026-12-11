import { createServerFn } from "@tanstack/react-start";
import type { AskVideoResult, ExportedClip, MomentHit, RuntimeMode, WorkspaceBootstrap } from "../shared/types";
import { buildDemoAskResult, DEMO_ASSETS, DEMO_INDEX, searchDemoMoments } from "./demo-catalog";
import {
  askVideoAsset,
  createClipCut,
  createIceLabClient,
  listStorageConnections,
  readLiveSdkConfig,
} from "./icelab-sdk";

export const getWorkspaceStateFn = createServerFn({ method: "GET" }).handler(
  async (): Promise<WorkspaceBootstrap> => {
    const liveConfig = readLiveSdkConfig();
    if (!liveConfig) return { default_mode: "demo", index_name: DEMO_INDEX };

    const index_name = liveConfig.indexName;
    try {
      const { connections } = await listStorageConnections(liveConfig);
      return {
        default_mode: "live",
        index_name,
        warning: connections.length
          ? undefined
          : "No S3 bucket connected yet. Add one in the Ice Lab console under Organization Settings, Data connectors.",
      };
    } catch (error) {
      return {
        default_mode: "demo",
        index_name,
        warning: `We couldn't reach Ice Lab (${error instanceof Error ? error.message : "unknown error"}), so these are the demo videos.`,
      };
    }
  },
);

export const searchBriefFn = createServerFn({ method: "POST" })
  .validator(
    (data: {
      mode: RuntimeMode;
      query: string;
      index: string;
      modalities: Array<"video" | "transcript">;
      threshold: number;
    }) => data,
  )
  .handler(
    async ({ data }): Promise<{ results: MomentHit[]; took_ms: number }> => {
      const t0 = Date.now();
      const liveConfig = readLiveSdkConfig();
      if (data.mode === "live" && liveConfig) {
        const client = createIceLabClient(liveConfig);
        const res = await client.search({
          query: data.query,
          asset_class: data.index,
          types: data.modalities,
          threshold: data.threshold,
          limit: 12,
        });
        const hits: MomentHit[] = res.results.map((r) => ({
          clip_id: r.clip_id ?? `${r.document_id}:${r.start_ms}:${r.end_ms}`,
          asset_id: r.asset_id ?? r.document_id,
          title: r.asset_id ?? r.document_id,
          creator: "Connected S3 shoot",
          bucket_key: r.asset_id ?? r.document_id,
          start_ms: r.start_ms,
          end_ms: r.end_ms,
          asset_duration_ms: Math.max(r.end_ms + 2000, 15_000),
          score: r.score,
          match_type:
            r.match_type === "transcript" || r.match_type === "conversation"
              ? "transcript"
              : r.match_type === "text_in_video"
                ? "text_in_video"
                : "visual",
          provenance:
            r.provenance?.map((p) =>
              p.source === "speech"
                ? { source: "speech" as const, snippet: p.snippet }
                : p.source === "screen_text"
                  ? { source: "screen_text" as const, snippet: p.snippet }
                  : { source: "visual" as const },
            ) ?? [{ source: "visual" }],
          transcript_snippet: r.text ?? "",
          visual_note: "Matched via Ice Lab multimodal search",
          thumbnail_url: r.thumbnail_url ?? "",
          playback_url: r.playback_url ?? r.clip_url ?? "",
          tags: [],
        }));
        return {
          results: hits,
          took_ms: res.took_ms ?? Date.now() - t0,
        };
      }

      const results = searchDemoMoments({
        query: data.query,
        modalities: data.modalities,
        threshold: data.threshold,
      });
      const tookMs = Math.max(38, Date.now() - t0 + 34);
      return {
        results,
        took_ms: tookMs,
      };
    },
  );

export const askAssetFn = createServerFn({ method: "POST" })
  .validator(
    (data: {
      mode: RuntimeMode;
      asset_id: string;
      question: string;
      index: string;
    }) => data,
  )
  .handler(async ({ data }): Promise<{ result: AskVideoResult }> => {
    const idempotencyKey = crypto.randomUUID();
    const liveConfig = readLiveSdkConfig();
    if (data.mode === "live" && liveConfig) {
      const asked = await askVideoAsset(liveConfig, {
        asset_id: data.asset_id,
        question: data.question,
        index: data.index,
        idempotencyKey,
      });
      const result: AskVideoResult = {
        asset_id: data.asset_id,
        question: data.question,
        summary_status: asked.summary_status,
        answer_text:
          asked.text ||
          "Cited moments returned by Ice Lab (enable a reasoning model on your API host for written summaries).",
        moments: asked.moments,
        suggested_caption: asked.text || (asked.moments[0]?.quote?.text ?? ""),
      };
      return {
        result,
      };
    }

    const asset = DEMO_ASSETS.find((item) => item.asset_id === data.asset_id);
    if (!asset) throw new Error("That video isn't in the demo bucket.");
    const result = buildDemoAskResult(asset, data.question);
    return {
      result,
    };
  });

export const exportClipFn = createServerFn({ method: "POST" })
  .validator(
    (data: {
      mode: RuntimeMode;
      index: string;
      hit: MomentHit;
    }) => data,
  )
  .handler(async ({ data }): Promise<{ clip: ExportedClip }> => {
    const liveConfig = readLiveSdkConfig();
    if (data.mode === "live" && liveConfig) {
      const cut = await createClipCut(liveConfig, {
        asset_id: data.hit.asset_id,
        index: data.index,
        start_ms: data.hit.start_ms,
        end_ms: data.hit.end_ms,
      });
      const clip: ExportedClip = {
        id: `clip_${cut.asset_id}_${cut.start_ms}_${cut.end_ms}`,
        asset_id: cut.asset_id,
        title: data.hit.title,
        creator: data.hit.creator,
        start_ms: cut.start_ms,
        end_ms: cut.end_ms,
        clip_url: cut.clip_url,
        source_playback_url: data.hit.playback_url,
        expires_at: cut.expires_at,
        size_bytes: cut.size_bytes,
        content_type: cut.content_type,
        thumbnail_url: data.hit.thumbnail_url,
        transcript_snippet: data.hit.transcript_snippet,
      };
      return {
        clip,
      };
    }

    const durationSec = Math.max(1, (data.hit.end_ms - data.hit.start_ms) / 1000);
    const estimatedBytes = Math.round(durationSec * 312_000);
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000).toISOString();
    const startSec = (data.hit.start_ms / 1000).toFixed(1);
    const endSec = (data.hit.end_ms / 1000).toFixed(1);
    const clip: ExportedClip = {
      id: `clip_${data.hit.asset_id}_${data.hit.start_ms}_${data.hit.end_ms}`,
      asset_id: data.hit.asset_id,
      title: data.hit.title,
      creator: data.hit.creator,
      start_ms: data.hit.start_ms,
      end_ms: data.hit.end_ms,
      clip_url: `${data.hit.playback_url}#t=${startSec},${endSec}`,
      source_playback_url: data.hit.playback_url,
      expires_at: expiresAt,
      size_bytes: estimatedBytes,
      content_type: "video/mp4",
      thumbnail_url: data.hit.thumbnail_url,
      transcript_snippet: data.hit.transcript_snippet,
      is_demo_cut: true,
    };
    return {
      clip,
    };
  });
