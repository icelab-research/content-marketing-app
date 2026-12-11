import type { AskVideoResult, MomentHit, S3ShootAsset } from "../shared/types";

export const DEMO_INDEX = "ugc-q4-launch";

export const CAMPAIGN_BRIEF_PRESETS = [
  { id: "unboxing", label: "Opening the box", query: "unboxing reaction and product close-up" },
  { id: "morning", label: "Morning glow", query: "applying cream in morning light" },
  { id: "product", label: "Just the product", query: "product close-up in the studio" },
] as const;

/**
 * Curated royalty-free video clips under the Mixkit Free Video License
 * (https://mixkit.co/license/#videoFree). Every duration and URL below was
 * probed directly against Mixkit's CDN so #t=start,end seeks stay in bounds.
 */
export const DEMO_ASSETS: S3ShootAsset[] = [
  {
    asset_id: "maya-moisturizer-demo",
    bucket_key: "ugc/2026-q4/maya-moisturizer-phone-demo.mp4",
    title: "Moisturizer test",
    creator: "Maya",
    duration_ms: 9092,
    tags: ["ugc", "product-demo", "skincare", "hook"],
    thumbnail_url: "https://assets.mixkit.co/videos/50417/50417-thumb-720-0.jpg",
    playback_url: "https://assets.mixkit.co/videos/50417/50417-720.mp4",
  },
  {
    asset_id: "unboxing-reaction-01",
    bucket_key: "ugc/2026-q4/couple-package-unboxing-reaction.mp4",
    title: "The first open",
    creator: "Tessa and Leo",
    duration_ms: 13346,
    tags: ["ugc", "unboxing", "reaction", "hook"],
    thumbnail_url: "https://assets.mixkit.co/videos/42122/42122-thumb-720-0.jpg",
    playback_url: "https://assets.mixkit.co/videos/42122/42122-720.mp4",
  },
  {
    asset_id: "claire-morning-cream",
    bucket_key: "ugc/2026-q4/claire-morning-cream-application.mp4",
    title: "Morning cream",
    creator: "Claire",
    duration_ms: 24520,
    tags: ["ugc", "application", "texture", "morning-routine"],
    thumbnail_url: "https://assets.mixkit.co/videos/33201/33201-thumb-720-0.jpg",
    playback_url: "https://assets.mixkit.co/videos/33201/33201-720.mp4",
  },
  {
    asset_id: "studio-flatlay-kit",
    bucket_key: "ugc/2026-q4/studio-flatlay-launch-kit.mp4",
    title: "The whole kit",
    creator: "Solis studio",
    duration_ms: 11011,
    tags: ["studio", "product-closeup", "flat-lay", "b-roll"],
    thumbnail_url: "https://assets.mixkit.co/videos/40549/40549-thumb-720-0.jpg",
    playback_url: "https://assets.mixkit.co/videos/40549/40549-720.mp4",
  },
  {
    asset_id: "nina-mirror-hook",
    bucket_key: "ugc/2026-q4/nina-mirror-pain-point-hook.mp4",
    title: "Mirror check",
    creator: "Nina",
    duration_ms: 38538,
    tags: ["ugc", "pain-point", "mirror", "before-after"],
    thumbnail_url: "https://assets.mixkit.co/videos/33462/33462-thumb-720-0.jpg",
    playback_url: "https://assets.mixkit.co/videos/33462/33462-720.mp4",
  },
  {
    asset_id: "studio-kit-brushes",
    bucket_key: "ugc/2026-q4/studio-kit-unboxing-tabletop.mp4",
    title: "Brushes, up close",
    creator: "Solis studio",
    duration_ms: 7007,
    tags: ["studio", "unboxing", "tabletop", "b-roll"],
    thumbnail_url: "https://assets.mixkit.co/videos/39910/39910-thumb-720-4.jpg",
    playback_url: "https://assets.mixkit.co/videos/39910/39910-720.mp4",
  },
];

type DemoMomentFixture = {
  asset_id: string;
  start_ms: number;
  end_ms: number;
  match_type: "visual" | "transcript" | "text_in_video";
  visual_note: string;
  transcript_snippet: string;
  screen_text?: string;
  keywords: string[];
  base_score: number;
};

const DEMO_MOMENTS: DemoMomentFixture[] = [
  {
    asset_id: "unboxing-reaction-01",
    start_ms: 1500,
    end_ms: 8500,
    match_type: "visual",
    visual_note: "Hands lift lid off shipping box; immediate eyebrow-raise reaction as product is pulled out.",
    transcript_snippet: "Okay wait, I didn't expect it to feel this heavy.",
    keywords: ["unboxing", "reaction", "box", "package", "tiktok", "hook", "launch", "surprise", "15s", "first"],
    base_score: 0.94,
  },
  {
    asset_id: "studio-flatlay-kit",
    start_ms: 1000,
    end_ms: 7000,
    match_type: "visual",
    visual_note: "Slow overhead pan across frosted bottles and cosmetic kit in crisp daylight.",
    transcript_snippet: "Here's the whole kit: cleanser, cream and tint.",
    screen_text: "SOLIS Q4 KIT",
    keywords: ["product", "close-up", "closeup", "flat", "lay", "bottle", "kit", "studio", "launch", "tiktok", "b-roll", "packshot"],
    base_score: 0.91,
  },
  {
    asset_id: "maya-moisturizer-demo",
    start_ms: 1000,
    end_ms: 7500,
    match_type: "transcript",
    visual_note: "Creator holds moisturizer toward smartphone rig and taps texture onto cheek.",
    transcript_snippet: "If your moisturizer pills under SPF, watch how fast this sinks in.",
    keywords: ["moisturizer", "skincare", "product", "demo", "tiktok", "hook", "creator", "phone", "cream", "texture", "spf", "launch"],
    base_score: 0.89,
  },
  {
    asset_id: "claire-morning-cream",
    start_ms: 4000,
    end_ms: 13500,
    match_type: "visual",
    visual_note: "Warm window-lit close-up applying hydrating cream evenly across cheeks with visible dewy finish.",
    transcript_snippet: "Day seven of testing the Solis barrier cream every morning, my dry patches are completely gone.",
    keywords: ["cream", "applying", "morning", "routine", "glow", "skincare", "daylight", "texture", "face", "close-up", "dewy"],
    base_score: 0.88,
  },
  {
    asset_id: "claire-morning-cream",
    start_ms: 15000,
    end_ms: 23000,
    match_type: "transcript",
    visual_note: "Creator tilts chin toward sunlight to show smooth glass-skin sheen without white cast.",
    transcript_snippet: "No white cast, no fragrance sting, and makeup sits right over it in thirty seconds.",
    keywords: ["glow", "white", "cast", "spf", "morning", "routine", "reaction", "skincare", "after", "finish"],
    base_score: 0.84,
  },
  {
    asset_id: "nina-mirror-hook",
    start_ms: 2000,
    end_ms: 11000,
    match_type: "visual",
    visual_note: "Bathroom mirror close-up; creator leans in checking dry skin texture with relatable frustration.",
    transcript_snippet: "Every winter my skin flakes by 2 PM no matter how many serums I layer.",
    keywords: ["mirror", "pain", "point", "before", "frustrated", "hook", "dry", "winter", "skin", "problem"],
    base_score: 0.87,
  },
  {
    asset_id: "studio-kit-brushes",
    start_ms: 500,
    end_ms: 6200,
    match_type: "visual",
    visual_note: "Crisp tabletop close-up arranging beauty brushes and kit accessories in clean studio frame.",
    transcript_snippet: "Unpacking the full travel kit takes ten seconds, every brush snaps into the magnetic tray.",
    keywords: ["unboxing", "tabletop", "kit", "brush", "brushes", "close-up", "closeup", "studio", "setup", "accessories"],
    base_score: 0.85,
  },
];

const STOPWORDS = new Set(["and", "the", "with", "for", "from", "that", "this", "who", "has", "any", "some", "someone"]);

export function searchDemoMoments(params: {
  query: string;
  modalities: Array<"video" | "transcript">;
  threshold: number;
}): MomentHit[] {
  const tokens = params.query
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, " ")
    .split(/\s+/)
    .filter((t) => t.length >= 3 && !STOPWORDS.has(t));

  const assetMap = new Map(DEMO_ASSETS.map((a) => [a.asset_id, a]));

  const scored: MomentHit[] = [];

  for (const m of DEMO_MOMENTS) {
    const asset = assetMap.get(m.asset_id);
    if (!asset) continue;

    // Modality filter
    const wantsVisual = params.modalities.includes("video");
    const wantsSpeech = params.modalities.includes("transcript");
    if (!wantsVisual && m.match_type === "visual") continue;
    if (!wantsSpeech && m.match_type === "transcript") continue;

    // Compute deterministic relevance score combining keyword overlap + base quality
    const haystack = [
      ...m.keywords,
      m.visual_note.toLowerCase(),
      m.transcript_snippet.toLowerCase(),
      asset.title.toLowerCase(),
      ...asset.tags,
    ].join(" ");

    let overlap = 0;
    for (const token of tokens) {
      if (haystack.includes(token)) overlap += 1;
    }

    if (overlap === 0) continue;

    const boost = Math.min(0.14, (overlap / Math.max(3, tokens.length)) * 0.22);
    const score = Math.max(0.52, Math.min(0.97, Number((m.base_score - 0.06 + boost).toFixed(2))));

    if (score < params.threshold) continue;

    const provenance: MomentHit["provenance"] = [{ source: "visual" }];
    if (m.transcript_snippet) {
      provenance.push({ source: "speech", snippet: m.transcript_snippet });
    }
    if (m.screen_text) {
      provenance.push({ source: "screen_text", snippet: m.screen_text });
    }

    scored.push({
      clip_id: `${m.asset_id}:${m.start_ms}:${m.end_ms}`,
      asset_id: m.asset_id,
      title: asset.title,
      creator: asset.creator,
      bucket_key: asset.bucket_key,
      start_ms: m.start_ms,
      end_ms: m.end_ms,
      asset_duration_ms: asset.duration_ms,
      score,
      match_type: m.match_type,
      provenance,
      transcript_snippet: m.transcript_snippet,
      visual_note: m.visual_note,
      thumbnail_url: asset.thumbnail_url,
      playback_url: asset.playback_url,
      tags: asset.tags,
    });
  }

  return scored.sort((a, b) => b.score - a.score);
}

const DEMO_CAPTIONS: Record<string, string> = {
  "unboxing-reaction-01": "Nobody warned them it would feel this good to hold. The Q4 Barrier Kit is here.",
  "claire-morning-cream": "Day seven, and the dry patches have left the building. Meet your new morning cream.",
  "studio-flatlay-kit": "Cleanser, cream, tint. That's the whole routine, and it all fits in one kit.",
  "nina-mirror-hook": "If your skin gives up by 2 PM every winter, this one's for you.",
  "studio-kit-brushes": "Ten seconds to unpack, and every brush snaps right into place.",
  "maya-moisturizer-demo": "Pills under your SPF? Watch how fast this one sinks in.",
};

export function buildDemoAskResult(asset: S3ShootAsset, question: string): AskVideoResult {
  const assetMoments = DEMO_MOMENTS.filter((m) => m.asset_id === asset.asset_id);
  const picked = assetMoments.length > 0 ? assetMoments : [
    {
      asset_id: asset.asset_id,
      start_ms: 1000,
      end_ms: Math.min(8000, asset.duration_ms),
      match_type: "visual" as const,
      visual_note: "Opening product visual beat.",
      transcript_snippet: "Watch how cleanly this applies on camera with zero residue.",
      keywords: [],
      base_score: 0.88,
    },
  ];

  const moments = picked.map((m, i) => ({
    n: i + 1,
    start_ms: m.start_ms,
    end_ms: m.end_ms,
    thumbnail_url: asset.thumbnail_url,
    quote: {
      speaker: asset.creator.split(" (")[0],
      text: m.transcript_snippet,
    },
  }));

  const first = picked[0]!;
  const fmt = (ms: number) => {
    const s = Math.floor(ms / 1000);
    return `0:${String(s).padStart(2, "0")}`;
  };

  const suggestedCaption = DEMO_CAPTIONS[asset.asset_id] ?? DEMO_CAPTIONS["maya-moisturizer-demo"]!;

  const answerText = [
    `Grounded cut recommendation for "${question}":`,
    `Open at ${fmt(first.start_ms)}–${fmt(first.end_ms)} [1], where ${first.visual_note.charAt(0).toLowerCase()}${first.visual_note.slice(1)}`,
    `Pair with the on-camera line "${first.transcript_snippet}" [1] and cut straight into a 3-second studio packshot for the CTA.`,
  ].join(" ");

  return {
    asset_id: asset.asset_id,
    question,
    summary_status: "on",
    answer_text: answerText,
    moments,
    suggested_caption: suggestedCaption,
  };
}
