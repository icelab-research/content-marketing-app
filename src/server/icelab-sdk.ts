import { IceLabMedia, IceLabMediaError } from "@ice-lab/media";
import type {
  AskCitationMoment,
  StorageConnectionView,
} from "../shared/types";

export type LiveSdkConfig = {
  apiKey: string;
  baseUrl: string;
  indexName: string;
};

export function readLiveSdkConfig(): LiveSdkConfig | null {
  const apiKey = process.env.ICELAB_API_KEY?.trim();
  if (!apiKey) return null;
  const baseUrl = (process.env.ICELAB_BASE_URL?.trim() || "https://api.icelab.sh").replace(
    /\/$/,
    "",
  );
  const indexName = process.env.ICELAB_INDEX?.trim() || "ugc-q4-launch";
  return { apiKey, baseUrl, indexName };
}

export function createIceLabClient(config: LiveSdkConfig): IceLabMedia {
  return new IceLabMedia({
    apiKey: config.apiKey,
    baseUrl: config.baseUrl,
  });
}

// Forward-compatible helpers: call native @ice-lab/media 0.6+ methods when present,
// or hit the exact same REST endpoints directly when running against published 0.5.0.
type ExtendedClient = IceLabMedia & {
  listStorageConnections?: () => Promise<{ connections: StorageConnectionView[] }>;
  createClip?: (req: {
    asset_id: string;
    index?: string;
    start_ms: number;
    end_ms: number;
  }) => Promise<{
    clip_url: string;
    expires_at: string;
    start_ms: number;
    end_ms: number;
    asset_id: string;
    content_type: string;
    size_bytes: number;
  }>;
  askAsset?: (
    assetId: string,
    req: { question: string; index?: string },
    opts?: { idempotencyKey?: string },
  ) => AsyncGenerator<{ event: string; data: unknown }>;
};

async function apiJson<T>(
  config: LiveSdkConfig,
  method: "GET" | "POST",
  path: string,
  body?: unknown,
  extraHeaders?: Record<string, string>,
): Promise<T> {
  const headers: Record<string, string> = {
    Authorization: `Bearer ${config.apiKey}`,
    ...extraHeaders,
  };
  if (body !== undefined) {
    headers["Content-Type"] = "application/json";
  }
  const res = await fetch(`${config.baseUrl}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const json = (await res.json().catch(() => null)) as
    | { error?: { code?: string; message?: string } }
    | T
    | null;
  if (!res.ok) {
    const err = json as { error?: { code?: string; message?: string } } | null;
    throw new IceLabMediaError(
      err?.error?.code ?? "provider_unavailable",
      err?.error?.message ?? `Request failed (${res.status})`,
      res.status,
    );
  }
  return json as T;
}

export async function listStorageConnections(
  config: LiveSdkConfig,
): Promise<{ connections: StorageConnectionView[] }> {
  const client = createIceLabClient(config) as ExtendedClient;
  if (typeof client.listStorageConnections === "function") {
    return client.listStorageConnections();
  }
  return apiJson<{ connections: StorageConnectionView[] }>(
    config,
    "GET",
    "/api/v1/storage/connections",
  );
}

export async function ingestExternalS3Object(
  config: LiveSdkConfig,
  req: {
    bucket_key: string;
    asset_id: string;
    index: string;
    tags?: string[];
  },
) {
  const client = createIceLabClient(config);
  // @ice-lab/media spreads extra S3 fields directly onto POST /api/v1/ingest
  const payload = {
    source: "s3" as const,
    bucket_key: req.bucket_key,
    storage_mode: "external_readonly",
    asset_id: req.asset_id,
    asset_class: req.index,
    index: req.index,
    media_kind: "video" as const,
    tags: req.tags,
  };
  return client.ingest(payload as Parameters<IceLabMedia["ingest"]>[0]);
}

export async function createClipCut(
  config: LiveSdkConfig,
  req: {
    asset_id: string;
    index?: string;
    start_ms: number;
    end_ms: number;
  },
) {
  const client = createIceLabClient(config) as ExtendedClient;
  if (typeof client.createClip === "function") {
    return client.createClip(req);
  }
  return apiJson<{
    clip_url: string;
    expires_at: string;
    start_ms: number;
    end_ms: number;
    asset_id: string;
    content_type: string;
    size_bytes: number;
  }>(config, "POST", "/api/v1/clips", req);
}

export async function askVideoAsset(
  config: LiveSdkConfig,
  req: {
    asset_id: string;
    question: string;
    index?: string;
    idempotencyKey?: string;
  },
): Promise<{
  summary_status: "on" | "off" | "failed";
  text: string;
  moments: AskCitationMoment[];
}> {
  const client = createIceLabClient(config) as ExtendedClient;
  let moments: AskCitationMoment[] = [];
  let streamed = "";
  let finalText = "";
  let summaryStatus: "on" | "off" | "failed" = "off";

  if (typeof client.askAsset === "function") {
    for await (const evt of client.askAsset(
      req.asset_id,
      { question: req.question, index: req.index },
      { idempotencyKey: req.idempotencyKey },
    )) {
      if (evt.event === "moments" && evt.data && typeof evt.data === "object") {
        const list = (evt.data as { moments?: AskCitationMoment[] }).moments;
        if (Array.isArray(list)) moments = list;
      } else if (evt.event === "text" && evt.data && typeof evt.data === "object") {
        streamed += String((evt.data as { text?: string }).text ?? "");
      } else if (evt.event === "done" && evt.data && typeof evt.data === "object") {
        const d = evt.data as { summary?: "on" | "off" | "failed"; text?: string };
        summaryStatus = d.summary ?? "off";
        if (d.text) finalText = d.text;
      }
    }
    return {
      summary_status: summaryStatus,
      text: finalText || streamed,
      moments,
    };
  }

  // Fallback SSE reader for @ice-lab/media 0.5.0
  const res = await fetch(
    `${config.baseUrl}/api/v1/assets/${encodeURIComponent(req.asset_id)}/ask`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${config.apiKey}`,
        "Content-Type": "application/json",
        Accept: "text/event-stream",
        ...(req.idempotencyKey ? { "Idempotency-Key": req.idempotencyKey } : {}),
      },
      body: JSON.stringify({ question: req.question, index: req.index }),
    },
  );
  if (!res.ok) {
    const err = (await res.json().catch(() => null)) as {
      error?: { code?: string; message?: string };
    } | null;
    throw new IceLabMediaError(
      err?.error?.code ?? "provider_unavailable",
      err?.error?.message ?? `Ask failed (${res.status})`,
      res.status,
    );
  }
  const raw = await res.text();
  for (const frame of raw.split(/\r?\n\r?\n/)) {
    let eventName = "message";
    const dataLines: string[] = [];
    for (const line of frame.split(/\r?\n/)) {
      if (line.startsWith("event:")) eventName = line.slice(6).trim();
      else if (line.startsWith("data:")) dataLines.push(line.slice(5).trim());
    }
    if (dataLines.length === 0) continue;
    try {
      const parsed = JSON.parse(dataLines.join("\n")) as Record<string, unknown>;
      if (eventName === "moments" && Array.isArray(parsed.moments)) {
        moments = parsed.moments as AskCitationMoment[];
      } else if (eventName === "text" && typeof parsed.text === "string") {
        streamed += parsed.text;
      } else if (eventName === "done") {
        summaryStatus = (parsed.summary as "on" | "off" | "failed") ?? "off";
        if (typeof parsed.text === "string") finalText = parsed.text;
      }
    } catch {
      // ignore non-json SSE comment or heartbeat
    }
  }
  return {
    summary_status: summaryStatus,
    text: finalText || streamed,
    moments,
  };
}
