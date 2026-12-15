import type { ClipLink, Moment } from "../shared/types";
import { IceLabMedia, IceLabMediaError } from "@ice-lab/media";

/** your ice lab settings. */
export function iceLab() {
  const apiKey = process.env.ICELAB_API_KEY?.trim();
  if (!apiKey) throw new Error("Set ICELAB_API_KEY. .env.example says how.");
  const baseUrl = (process.env.ICELAB_BASE_URL?.trim() || "https://api.icelab.sh").replace(/\/$/, "");
  return { apiKey, baseUrl, client: new IceLabMedia({ apiKey, baseUrl }) };
}

type IceLab = ReturnType<typeof iceLab>;
type ClipRange = Pick<Moment, "asset_id" | "start_ms" | "end_ms">;

export async function createClip(
  lab: IceLab,
  clip: ClipRange,
): Promise<ClipLink> {
  const res = await post(lab, "/api/v1/clips", clip);
  const { clip_url, expires_at } = await res.json() as ClipLink;
  return { clip_url, expires_at };
}

/** asks about the selected moment and returns the written answer. */
export async function askAsset(lab: IceLab, clip: ClipRange, question: string): Promise<string> {
  const { asset_id, start_ms, end_ms } = clip;
  const res = await post(lab, "/api/v1/ask", { question, asset_ids: [asset_id], start_ms, end_ms, answer: "always" });
  const { answer } = await res.json() as { answer?: { status: string; text?: string } | null };
  if (answer?.status !== "ok" || !answer.text?.trim()) {
    throw new Error("Ice Lab didn't write anything for this video. Try again.");
  }
  return answer.text;
}

async function post({ apiKey, baseUrl }: IceLab, path: string, body: unknown) {
  const res = await fetch(baseUrl + path, {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (res.ok) return res;
  const { error } = ((await res.json().catch(() => null)) ?? {}) as { error?: { code?: string; message?: string } };
  throw new IceLabMediaError(
    error?.code ?? "provider_unavailable",
    error?.message ?? `Ice Lab said no (${res.status}).`,
    res.status,
  );
}
