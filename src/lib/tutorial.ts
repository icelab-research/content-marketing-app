import { firstVideoOf, USERS } from "../shared/library";

/** this app's users, each with the first of their videos. */
export const PEOPLE = USERS.flatMap(({ id, name }) => {
  const video = firstVideoOf(id);
  return video ? [{ id, name, filename: video.filename }] : [];
});

export type Person = (typeof PEOPLE)[number];

// docs/aws-s3-content-marketing.mdx shows the same snippets.
export const uploadCode = ({ id, filename }: Person) => `import { PutObjectCommand, S3Client } from "@aws-sdk/client-s3";

// take this from your own login, on your server
const userId = "${id}";

await new S3Client({}).send(
  new PutObjectCommand({
    Bucket: process.env.S3_BUCKET,
    Key: \`creators/\${userId}/${filename}\`,
    Body: file,
  }),
);`;

export const templateCode = ({ id, filename }: Person) => `// Console → Data connectors → your bucket → Auto sync
Folder:        creators/
Path template: {user}/{filename}

// what ice lab saves with each video it finds
tags:     ["user:${id}"]
metadata: { user: "${id}", original_filename: "${filename}" }`;

export const searchCode = ({ id }: Person) => `import { IceLabMedia } from "@ice-lab/media";

const client = new IceLabMedia({ apiKey: process.env.ICELAB_API_KEY! });

// again from your own login, never from the browser
const userId = "${id}";

const search = {
  query: "a close-up",
  tags: [\`user:\${userId}\`],
};
const { results } = await client.search(search);`;

export const showOwnerCode = ({ id, filename }: Person) => `for (const hit of results) {
  if (!hit.asset_id) continue;
  const { metadata } = await client.getAsset(hit.asset_id);
  if (metadata?.user !== userId) continue;
  console.log(metadata?.user, metadata?.original_filename);
  // "${id}" "${filename}"
}`;
