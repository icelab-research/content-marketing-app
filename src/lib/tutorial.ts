import { LIBRARY, USERS } from "../shared/library";

/** this app's users, each with the first of their videos. */
export const PEOPLE = USERS.map(({ id, name }) => {
  const video = LIBRARY.find(({ user_id }) => user_id === id)!;
  return { id, name, filename: video.filename };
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

const { results } = await client.search({
  query: "a close-up",
  tags: [\`user:\${userId}\`],
});`;

export const showOwnerCode = ({ id, filename }: Person) => `for (const hit of results) {
  const { metadata } = await client.getAsset(hit.asset_id!);
  console.log(metadata?.user, metadata?.original_filename);
  // "${id}" "${filename}"
}`;
