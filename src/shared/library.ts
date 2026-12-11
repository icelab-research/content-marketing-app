// stands in for two tables in your own database: your users, and the videos
// they own. ice lab never needs to know about either, only the tags.

export const USERS = [
  { id: "maya", name: "Maya", about: "Beauty and hair", ideas: ["putting on eyeshadow", "the finished hair", "lavender up close"] },
  { id: "claire", name: "Claire", about: "Crafts", ideas: ["opening the box", "colorful yarn", "the finished earrings"] },
  { id: "tessa", name: "Tessa", about: "Food", ideas: ["bread out of the oven", "filling the cups", "mixing dough"] },
];

export type User = (typeof USERS)[number];

export type Video = {
  asset_id: string;
  user_id: string;
  filename: string;
  title: string;
  /** what the user tagged it with. */
  topics: string[];
  added_on: string;
  duration_ms: number;
  /** the real person who made the video. */
  author: string;
  page: string;
  /** a still for the tutorial, saved in public/. */
  frame: string;
};

export const LIBRARY: Video[] = [
  video("maya", "makeup-coral", {
    title: "Everyday coral makeup",
    topics: ["makeup", "tutorial"],
    added_on: "2026-12-08",
    duration_ms: 393_533,
    author: "민가든",
    page: "https://commons.wikimedia.org/wiki/File:%EC%BD%94%EB%9E%84_%EB%8D%B0%EC%9D%BC%EB%A6%AC%EB%A9%94%EC%9D%B4%ED%81%AC%EC%97%85_%EC%B0%A8%EC%B0%A8%ED%8B%B4%ED%8A%B8-_Coral_Daily_Makeup_Tutorial_-_%EB%B7%B0%ED%8B%B0%EC%9C%A0%ED%88%AC%EB%B2%84%EB%AF%BC%EA%B0%80%EB%93%A0.webm",
    frame: "196",
  }),
  video("maya", "wig-install", {
    title: "Half up, half down wig",
    topics: ["hair", "tutorial"],
    added_on: "2026-12-02",
    duration_ms: 532_061,
    author: "Sham Bates",
    page: "https://commons.wikimedia.org/wiki/File:Half_Up_Half_Down_V-Part_Wig_Install_-_Kinky_Curly_-_Ft._Nadula_Hair.webm",
    frame: "504",
  }),
  video("maya", "lavender-cosmetics", {
    title: "The lavender farm",
    topics: ["skincare"],
    added_on: "2026-11-24",
    duration_ms: 295_110,
    author: "Slovely.eu",
    page: "https://commons.wikimedia.org/wiki/File:Ren%C4%8Delj_Cosmetics_-_La_lavanda_di_Povir.webm",
    frame: "10",
  }),
  video("claire", "yarn-unboxing", {
    title: "Yarn unboxing",
    topics: ["unboxing", "crafts"],
    added_on: "2026-12-09",
    duration_ms: 499_021,
    author: "Yarnspirations",
    page: "https://commons.wikimedia.org/wiki/File:Yarn_Unboxing!_Caron_x_Pantone_Bamboo_With_Kristy_Glass_Knits.webm",
    frame: "376",
  }),
  video("claire", "desk-light-unboxing", {
    title: "A light for the desk",
    topics: ["unboxing"],
    added_on: "2026-12-03",
    duration_ms: 244_400,
    author: "Cyn",
    page: "https://commons.wikimedia.org/wiki/File:Divoom_Planet_9_Aesthetic_Mood_Light_-_Unboxing_%26_Review_-_RGB_Kawaii_Desk_Accessories.webm",
    frame: "48",
  }),
  video("claire", "beaded-earrings", {
    title: "Handmade beaded earrings",
    topics: ["crafts", "tutorial"],
    added_on: "2026-11-19",
    duration_ms: 289_672,
    author: "The O'Neil Sisters",
    page: "https://commons.wikimedia.org/wiki/File:How_To_Make_Handmade_Beaded_Earrings.webm",
    frame: "78",
  }),
  video("tessa", "persian-bread", {
    title: "Bread from a stone oven",
    topics: ["baking"],
    added_on: "2026-12-05",
    duration_ms: 761_599,
    author: "Street Food Tourists",
    page: "https://commons.wikimedia.org/wiki/File:Baking_the_Best_Persian_Bread_in_a_Traditional_Oven_-_Iranian_Bakeries.webm",
    frame: "672",
  }),
  video("tessa", "vegan-ice-cream", {
    title: "How vegan ice cream is made",
    topics: ["dessert"],
    added_on: "2026-11-27",
    duration_ms: 247_564,
    author: "Vegan.com",
    page: "https://commons.wikimedia.org/wiki/File:See_How_Vegan_Ice_Cream_is_Made!.webm",
    frame: "88",
  }),
];

function video(
  user_id: string,
  name: string,
  rest: Omit<Video, "asset_id" | "user_id" | "filename">,
): Video {
  const frame = frameUrl(name, rest.frame);
  return { ...rest, frame, asset_id: `${user_id}-${name}`, user_id, filename: `${name}.mp4` };
}

export function frameUrl(name: string, second: number | string) {
  return `/frames/${name}-${second}.jpg`;
}

/** every user gets their own folder in the bucket. */
export function bucketKey({ user_id, filename }: Video) {
  return `creators/${user_id}/${filename}`;
}

/** the tags each video is added to ice lab with: whose it is, when, and the user's own. */
export function tagsFor({ user_id, added_on, topics }: Video) {
  return [`user:${user_id}`, `month:${added_on.slice(0, 7)}`, ...topics];
}
