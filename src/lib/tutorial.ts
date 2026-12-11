import { DEMO_ASSETS } from "../server/demo-catalog";

/** three made-up customers of a made-up app, each with one video. */
export const PEOPLE = [
  person("maya", "Maya", "moisturizer-demo.mp4", "2026-12-08", "maya-moisturizer-demo"),
  person("claire", "Claire", "morning-cream.mp4", "2026-12-03", "claire-morning-cream"),
  person("tessa", "Tessa", "first-open.mp4", "2026-11-27", "unboxing-reaction-01"),
];

export type Person = (typeof PEOPLE)[number];

function person(id: string, name: string, filename: string, date: string, demoAssetId: string) {
  const thumbnail = DEMO_ASSETS.find((asset) => asset.asset_id === demoAssetId)?.thumbnail_url ?? "";
  return { id, name, filename, date, thumbnail };
}

// these need @ice-lab/media 0.6. docs/aws-s3-content-marketing.mdx shows the same four snippets.
export const setUpCode = `import { IceLabMedia } from "@ice-lab/media";

const client = new IceLabMedia({
  apiKey: process.env.ICELAB_API_KEY!,
});

// run these once and save project.id
const project = await client.createProject({
  name: "Content studio",
});
await client.createIndex({ name: "creator-videos" });`;

export const addVideoCode = ({ id, name, filename, date }: Person) => `const { task_id } = await client.ingest({
  source: "s3",
  bucket_key: "creators/${id}/${filename}",
  storage_mode: "external_readonly",
  project_id: project.id,
  index: "creator-videos",
  asset_id: "${id}-${filename.replace(".mp4", "")}",
  tags: ["user:${id}", "month:${date.slice(0, 7)}"],
  metadata: {
    user_id: "${id}",
    user_name: "${name}",
    filename: "${filename}",
    filmed_on: "${date}",
  },
});

// longer videos take longer, so give it time
const task = await client.pollTask(task_id, { timeoutMs: 30 * 60_000 });
if (task.status === "failed") throw new Error(task.error);`;

export const searchCode = ({ id }: Person) => `// take this from your own login, on your server
const userId = "${id}";

const { results } = await client.search({
  query: "product close-up",
  project_id: project.id,
  index: "creator-videos",
  tags: [\`user:\${userId}\`],
});`;

export const showOwnerCode = ({ name, filename, date }: Person) => `for (const hit of results) {
  const { metadata } = await client.getAsset(hit.asset_id!);
  console.log(metadata?.user_name, metadata?.filename, metadata?.filmed_on);
  // "${name}" "${filename}" "${date}"
}`;
