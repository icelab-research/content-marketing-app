import { IceLabMedia, IceLabMediaError } from "@ice-lab/media";

/** your ice lab settings, or null to run on the demo videos. */
export function iceLab() {
  const apiKey = process.env.ICELAB_API_KEY?.trim();
  if (!apiKey) return null;
  const baseUrl = (process.env.ICELAB_BASE_URL?.trim() || "https://api.icelab.sh").replace(/\/$/, "");
  return {
    apiKey,
    baseUrl,
    index: process.env.ICELAB_INDEX?.trim() || "creator-videos",
    projectId: process.env.ICELAB_PROJECT_ID?.trim() || undefined,
    client: new IceLabMedia({ apiKey, baseUrl }),
  };
}

type IceLab = NonNullable<ReturnType<typeof iceLab>>;

// @ice-lab/media 0.6 adds createClip and askAsset. until it's on npm, these two call the api directly.

export async function createClip(
  lab: IceLab,
  clip: { asset_id: string; start_ms: number; end_ms: number },
): Promise<{ clip_url: string }> {
  const res = await post(lab, "/api/v1/clips", { ...clip, index: lab.index, project_id: lab.projectId });
  return res.json();
}

/** asks about one video and returns the written answer. */
export async function askAsset(lab: IceLab, assetId: string, question: string): Promise<string> {
  const res = await post(lab, `/api/v1/assets/${encodeURIComponent(assetId)}/ask`, { question, index: lab.index });
  let text = "";
  // the answer arrives as server-sent events: pieces of text, then "done" with the checked version
  for (const event of (await res.text()).split(/\r?\n\r?\n/)) {
    const name = event.match(/^event: ?(.*)$/m)?.[1];
    const data = event.match(/^data: ?(.*)$/m)?.[1];
    if (!data || (name !== "text" && name !== "done")) continue;
    const { text: piece } = JSON.parse(data) as { text?: string };
    if (name === "text") text += piece ?? "";
    else if (piece) text = piece;
  }
  if (!text) throw new Error("Ice Lab didn't write anything for this video. Try again.");
  return text;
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
