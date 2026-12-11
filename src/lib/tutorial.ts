import { LIBRARY, USERS } from "../shared/library";

/** this app's users, each with the first of their videos. */
export const PEOPLE = USERS.map(({ id, name }) => {
  const video = LIBRARY.find(({ user_id }) => user_id === id)!;
  return { id, name, filename: video.filename, date: video.added_on, topic: video.topics[0]!, thumbnail: video.frame };
});

export type Person = (typeof PEOPLE)[number];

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

export const addVideoCode = ({ id, name, filename, date, topic }: Person) => `const { task_id } = await client.ingest({
  source: "s3",
  bucket_key: "creators/${id}/${filename}",
  storage_mode: "external_readonly",
  project_id: project.id,
  index: "creator-videos",
  asset_id: "${id}-${filename.replace(".mp4", "")}",
  tags: ["user:${id}", "month:${date.slice(0, 7)}", "${topic}"],
  metadata: {
    user_id: "${id}",
    user_name: "${name}",
    filename: "${filename}",
    added_on: "${date}",
  },
});

// longer videos take longer, so give it time
const task = await client.pollTask(task_id, { timeoutMs: 30 * 60_000 });
if (task.status === "failed") throw new Error(task.error);`;

export const searchCode = ({ id, topic }: Person) => `// take this from your own login, on your server
const userId = "${id}";

const { results } = await client.search({
  query: "a close-up",
  project_id: project.id,
  index: "creator-videos",
  tags: [\`user:\${userId}\`], // add "${topic}" to narrow it down
});`;

export const showOwnerCode = ({ name, filename, date }: Person) => `for (const hit of results) {
  const { metadata } = await client.getAsset(hit.asset_id!);
  console.log(metadata?.user_name, metadata?.filename, metadata?.added_on);
  // "${name}" "${filename}" "${date}"
}`;
