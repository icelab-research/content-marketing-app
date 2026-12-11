import { AwsClient } from "aws4fetch";
import { bucketKey, type Video } from "../shared/library";

const LINK_SECONDS = 60 * 60;

/**
 * links to a video and its picture that stop working after an hour. the bucket
 * stays private, and the browser plays straight from it.
 */
export async function videoLinks(video: Video) {
  const key = bucketKey(video);
  const [playback_url, thumbnail_url] = await Promise.all([
    signedLink(key),
    signedLink(key.replace(/\.mp4$/, ".jpg")),
  ]);
  return {
    // no bucket set up: play the original from wikimedia commons instead
    playback_url: playback_url ?? video.page.replace("/File:", "/Special:FilePath/"),
    thumbnail_url: thumbnail_url ?? video.frame,
  };
}

async function signedLink(key: string): Promise<string | null> {
  const { S3_BUCKET, S3_REGION = "us-east-1", S3_ACCESS_KEY_ID, S3_SECRET_ACCESS_KEY } = process.env;
  if (!S3_BUCKET || !S3_ACCESS_KEY_ID || !S3_SECRET_ACCESS_KEY) return null;
  const aws = new AwsClient({
    accessKeyId: S3_ACCESS_KEY_ID,
    secretAccessKey: S3_SECRET_ACCESS_KEY,
    region: S3_REGION,
    service: "s3",
  });
  const url = `https://${S3_BUCKET}.s3.${S3_REGION}.amazonaws.com/${key}?X-Amz-Expires=${LINK_SECONDS}`;
  return (await aws.sign(url, { aws: { signQuery: true } })).url;
}
