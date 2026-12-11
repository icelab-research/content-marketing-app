import type {
  AskVideoResult,
  MomentHit,
  S3ShootAsset,
  StorageConnectionView,
  UgcMonitor,
  UgcMonitorEvent,
} from "../shared/types";

export const DEMO_INDEX = "ugc-q4-launch";

export const DEMO_CONNECTION: StorageConnectionView = {
  provider: "s3",
  bucket: "solis-raw-shoots",
  prefix: "ugc/2026-q4",
  region: "us-east-1",
  storage_mode: "external_readonly",
  verified_at: "2026-12-10T16:40:00Z",
};

export const CAMPAIGN_BRIEF_PRESETS = [
  {
    id: "tiktok-unboxing-hook",
    label: "15s TikTok launch hook: unboxing reaction + product close-up",
    query: "15s TikTok launch hook showing unboxing reaction and product close-up",
    channel: "TikTok · Paid Social",
  },
  {
    id: "morning-routine-glow",
    label: "Morning skincare routine: cream application + mirror glow",
    query: "creator applying moisturizing skincare cream in warm daylight with glow reaction",
    channel: "Instagram Reels · Organic",
  },
  {
    id: "pain-point-before-after",
    label: "Pain-point opener: mirror check + studio kit payoff",
    query: "frustrated mirror check pain point followed by skincare kit flat lay and demo",
    channel: "Meta Ads · Hook Test",
  },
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
    filename: "maya-moisturizer-phone-demo.mp4",
    title: "Maya — Smartphone moisturizer demo",
    creator: "Maya Chen (@mayaglows)",
    shoot_label: "Creator UGC · Batch 14",
    duration_ms: 9092,
    size_bytes: 2804389,
    aspect: "16:9",
    status: "ready",
    storage_mode: "external_readonly",
    tags: ["ugc", "product-demo", "skincare", "hook"],
    thumbnail_url: "https://assets.mixkit.co/videos/50417/50417-thumb-720-0.jpg",
    playback_url: "https://assets.mixkit.co/videos/50417/50417-720.mp4",
    indexed_at: "2026-12-10T17:02:11Z",
  },
  {
    asset_id: "unboxing-reaction-01",
    bucket_key: "ugc/2026-q4/couple-package-unboxing-reaction.mp4",
    filename: "couple-package-unboxing-reaction.mp4",
    title: "Tessa & Leo — First-open package reaction",
    creator: "Tessa & Leo (@dailyunbox)",
    shoot_label: "Creator UGC · Batch 14",
    duration_ms: 13346,
    size_bytes: 4652051,
    aspect: "16:9",
    status: "ready",
    storage_mode: "external_readonly",
    tags: ["ugc", "unboxing", "reaction", "hook"],
    thumbnail_url: "https://assets.mixkit.co/videos/42122/42122-thumb-720-0.jpg",
    playback_url: "https://assets.mixkit.co/videos/42122/42122-720.mp4",
    indexed_at: "2026-12-10T17:08:44Z",
  },
  {
    asset_id: "claire-morning-cream",
    bucket_key: "ugc/2026-q4/claire-morning-cream-application.mp4",
    filename: "claire-morning-cream-application.mp4",
    title: "Claire — Morning barrier cream application",
    creator: "Claire Moreau (@claireskin)",
    shoot_label: "Creator UGC · Batch 13",
    duration_ms: 24520,
    size_bytes: 7669909,
    aspect: "16:9",
    status: "ready",
    storage_mode: "external_readonly",
    tags: ["ugc", "application", "texture", "morning-routine"],
    thumbnail_url: "https://assets.mixkit.co/videos/33201/33201-thumb-720-0.jpg",
    playback_url: "https://assets.mixkit.co/videos/33201/33201-720.mp4",
    indexed_at: "2026-12-10T16:54:09Z",
  },
  {
    asset_id: "studio-flatlay-kit",
    bucket_key: "ugc/2026-q4/studio-flatlay-launch-kit.mp4",
    filename: "studio-flatlay-launch-kit.mp4",
    title: "Studio B — Q4 launch kit product flat-lay",
    creator: "Solis In-House Studio",
    shoot_label: "Studio Shoot · Packshots",
    duration_ms: 11011,
    size_bytes: 3840627,
    aspect: "16:9",
    status: "ready",
    storage_mode: "external_readonly",
    tags: ["studio", "product-closeup", "flat-lay", "b-roll"],
    thumbnail_url: "https://assets.mixkit.co/videos/40549/40549-thumb-720-0.jpg",
    playback_url: "https://assets.mixkit.co/videos/40549/40549-720.mp4",
    indexed_at: "2026-12-10T16:48:20Z",
  },
  {
    asset_id: "nina-mirror-hook",
    bucket_key: "ugc/2026-q4/nina-mirror-pain-point-hook.mp4",
    filename: "nina-mirror-pain-point-hook.mp4",
    title: "Nina — Bathroom mirror before-state hook",
    creator: "Nina Patel (@ninadaily)",
    shoot_label: "Creator UGC · Batch 15 (new in S3)",
    duration_ms: 38538,
    size_bytes: 11971928,
    aspect: "16:9",
    status: "unindexed",
    storage_mode: "external_readonly",
    tags: ["ugc", "pain-point", "mirror", "before-after"],
    thumbnail_url: "https://assets.mixkit.co/videos/33462/33462-thumb-720-0.jpg",
    playback_url: "https://assets.mixkit.co/videos/33462/33462-720.mp4",
  },
  {
    asset_id: "studio-kit-brushes",
    bucket_key: "ugc/2026-q4/studio-kit-unboxing-tabletop.mp4",
    filename: "studio-kit-unboxing-tabletop.mp4",
    title: "Studio B — Tabletop applicator & kit reveal",
    creator: "Solis In-House Studio",
    shoot_label: "Studio Shoot · Packshots (new in S3)",
    duration_ms: 7007,
    size_bytes: 2313201,
    aspect: "16:9",
    status: "unindexed",
    storage_mode: "external_readonly",
    tags: ["studio", "unboxing", "tabletop", "b-roll"],
    thumbnail_url: "https://assets.mixkit.co/videos/39910/39910-thumb-720-4.jpg",
    playback_url: "https://assets.mixkit.co/videos/39910/39910-720.mp4",
  },
];

export const INCOMING_DEMO_ASSET: S3ShootAsset = {
  asset_id: "devon-creator-reel",
  bucket_key: "ugc/2026-q4/devon-vertical-creator-review.mp4",
  filename: "devon-vertical-creator-review.mp4",
  title: "Devon — 9:16 vertical studio review & CTA",
  creator: "Devon Brooks (@devonreviews)",
  shoot_label: "Creator UGC · Fresh S3 Drop",
  duration_ms: 20020,
  size_bytes: 7040640,
  aspect: "9:16",
  status: "ready",
  storage_mode: "external_readonly",
  tags: ["ugc", "vertical-9x16", "testimonial", "hook"],
  thumbnail_url: "https://assets.mixkit.co/videos/41289/41289-thumb-720-0.jpg",
  playback_url: "https://assets.mixkit.co/videos/41289/41289-720.mp4",
  indexed_at: new Date().toISOString(),
};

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
    transcript_snippet: "Wait, look at the packaging—okay, I actually did not expect it to feel this heavy.",
    keywords: ["unboxing", "reaction", "box", "package", "tiktok", "hook", "launch", "surprise", "15s", "first"],
    base_score: 0.94,
  },
  {
    asset_id: "studio-flatlay-kit",
    start_ms: 1000,
    end_ms: 7000,
    match_type: "visual",
    visual_note: "Slow overhead pan across frosted bottles and cosmetic kit in crisp daylight.",
    transcript_snippet: "Here is everything inside the Q4 Barrier Kit—cleanser, cloud cream, and daily mineral tint.",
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
    transcript_snippet: "If your moisturizer pills under SPF, watch how fast this sinks in—zero sticky finish.",
    keywords: ["moisturizer", "skincare", "product", "demo", "tiktok", "hook", "creator", "phone", "cream", "texture", "spf", "launch"],
    base_score: 0.89,
  },
  {
    asset_id: "claire-morning-cream",
    start_ms: 4000,
    end_ms: 13500,
    match_type: "visual",
    visual_note: "Warm window-lit close-up applying hydrating cream evenly across cheeks with visible dewy finish.",
    transcript_snippet: "Day seven of testing the Solis barrier cream every morning—my dry patches are completely gone.",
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
    transcript_snippet: "Unpacking the full travel kit takes ten seconds—every brush snaps into the magnetic tray.",
    keywords: ["unboxing", "tabletop", "kit", "brush", "brushes", "close-up", "closeup", "studio", "setup", "accessories"],
    base_score: 0.85,
  },
  {
    asset_id: "devon-creator-reel",
    start_ms: 2000,
    end_ms: 11500,
    match_type: "transcript",
    visual_note: "Vertical 9:16 creator speaking directly to lens in home studio with energetic hand gesture.",
    transcript_snippet: "Three weeks in and this is the only bottle still sitting on my sink—link is in the pin.",
    keywords: ["review", "vertical", "creator", "testimonial", "tiktok", "reels", "cta", "hook", "discount", "studio"],
    base_score: 0.86,
  },
];

export const INITIAL_DEMO_MONITORS: UgcMonitor[] = [
  {
    id: "mon-unboxing-hook",
    slug: "unboxing-reaction-hook",
    text: "creator opens package with genuine surprise reaction or product reveal",
    index: DEMO_INDEX,
    threshold: 0.72,
    enabled: true,
    created_at: "2026-12-08T09:15:00Z",
    updated_at: "2026-12-10T14:20:00Z",
  },
  {
    id: "mon-texture-daylight",
    slug: "skincare-texture-daylight",
    text: "close-up applying moisturizer or serum in natural morning light",
    index: DEMO_INDEX,
    threshold: 0.7,
    enabled: true,
    created_at: "2026-12-09T11:30:00Z",
    updated_at: "2026-12-10T16:05:00Z",
  },
  {
    id: "mon-creator-cta",
    slug: "creator-testimonial-cta",
    text: "vertical creator talking to camera recommending product or code",
    index: DEMO_INDEX,
    threshold: 0.68,
    enabled: true,
    created_at: "2026-12-10T08:00:00Z",
    updated_at: "2026-12-10T08:00:00Z",
  },
];

export const INITIAL_DEMO_EVENTS: UgcMonitorEvent[] = [
  {
    id: "evt-01",
    monitor_id: "mon-unboxing-hook",
    monitor_slug: "unboxing-reaction-hook",
    asset_id: "unboxing-reaction-01",
    title: "Tessa & Leo — First-open package reaction",
    creator: "Tessa & Leo (@dailyunbox)",
    bucket_key: "ugc/2026-q4/couple-package-unboxing-reaction.mp4",
    matched: true,
    score: 0.92,
    start_ms: 1500,
    end_ms: 8500,
    match_type: "visual",
    thumbnail_url: "https://assets.mixkit.co/videos/42122/42122-thumb-720-0.jpg",
    playback_url: "https://assets.mixkit.co/videos/42122/42122-720.mp4",
    transcript_snippet: "Wait, look at the packaging—okay, I actually did not expect it to feel this heavy.",
    webhook_sent: true,
    created_at: "2026-12-10T17:09:02Z",
  },
  {
    id: "evt-02",
    monitor_id: "mon-texture-daylight",
    monitor_slug: "skincare-texture-daylight",
    asset_id: "claire-morning-cream",
    title: "Claire — Morning barrier cream application",
    creator: "Claire Moreau (@claireskin)",
    bucket_key: "ugc/2026-q4/claire-morning-cream-application.mp4",
    matched: true,
    score: 0.89,
    start_ms: 4000,
    end_ms: 13500,
    match_type: "visual",
    thumbnail_url: "https://assets.mixkit.co/videos/33201/33201-thumb-720-0.jpg",
    playback_url: "https://assets.mixkit.co/videos/33201/33201-720.mp4",
    transcript_snippet: "Day seven of testing the Solis barrier cream every morning—my dry patches are completely gone.",
    webhook_sent: true,
    created_at: "2026-12-10T16:54:38Z",
  },
];

export function searchDemoMoments(params: {
  query: string;
  indexedAssetIds: string[];
  modalities: Array<"video" | "transcript">;
  threshold: number;
  assets: S3ShootAsset[];
}): MomentHit[] {
  const tokens = params.query
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, " ")
    .split(/\s+/)
    .filter((t) => t.length >= 2);

  const assetMap = new Map(params.assets.map((a) => [a.asset_id, a]));
  const indexedSet = new Set(params.indexedAssetIds);

  const scored: MomentHit[] = [];

  for (const m of DEMO_MOMENTS) {
    if (!indexedSet.has(m.asset_id)) continue;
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

    const boost = tokens.length > 0 ? Math.min(0.14, (overlap / Math.max(3, tokens.length)) * 0.22) : 0;
    const penalty = tokens.length > 0 && overlap === 0 ? 0.16 : 0;
    const score = Math.max(0.52, Math.min(0.97, Number((m.base_score - 0.06 + boost - penalty).toFixed(2))));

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

  const suggestedHook =
    asset.asset_id === "unboxing-reaction-01"
      ? "“Wait—I did not expect a skincare drop to feel this weighty.”"
      : asset.asset_id === "claire-morning-cream"
        ? "“Day 7 of Solis Barrier Cream—watch what happens in direct morning light.”"
        : asset.asset_id === "studio-flatlay-kit"
          ? "“Everything inside the Q4 Barrier Kit in 6 seconds flat.”"
          : asset.asset_id === "nina-mirror-hook"
            ? "“If your skin flakes by 2 PM every winter, stop layering five serums.”"
            : "“If your moisturizer pills under SPF, watch this 7-second test.”";

  const suggestedCaption = `${suggestedHook.replace(/[“”]/g, "")} Cut directly from ${asset.creator.split(" (")[0]}'s raw S3 take (${fmt(first.start_ms)}–${fmt(first.end_ms)}) — zero re-uploads. Shop the Q4 Barrier Kit at solisgoods.co.`;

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
    suggested_hook: suggestedHook,
    suggested_caption: suggestedCaption,
  };
}
