import { frameUrl, tagsFor, type Video } from "../shared/library";

// what the demo finds when there's no ice lab key. we watched the videos and
// wrote these down by hand, so it only knows the moments below.
type Entry = [start: number, end: number, what: string, alsoCalled?: string];

const MOMENTS: Record<string, Entry[]> = {
  "makeup-coral": [
    [75, 88, "Patting on foundation", "cushion compact puff face skin"],
    [196, 206, "Putting on eyeshadow", "brush eye close-up applying"],
    [243, 249, "Curling the lashes", "eyelash curler eye close-up"],
    [309, 316, "Dabbing on lip tint", "lips lipstick coral close-up applying"],
  ],
  "wig-install": [
    [16, 26, "Showing the inside of the wig", "cap hair product close-up curly"],
    [206, 216, "Smoothing the curls", "hair curly parting"],
    [371, 380, "Brushing the edges", "hair baby hairs brush styling"],
    [504, 516, "The finished hair", "result final look reveal curly after"],
  ],
  "lavender-cosmetics": [
    [10, 16, "Lavender up close", "flowers purple field nature farm"],
    [128, 142, "Bottles on the market stall", "products cosmetics table skincare close-up"],
    [144, 154, "Making lavender oil", "copper still distilling process"],
  ],
  "yarn-unboxing": [
    [28, 40, "Opening the box", "unboxing package parcel reaction"],
    [80, 88, "The first colorful yarn", "skein pink yellow hold product close-up"],
    [376, 386, "Three colorful yarns together", "skeins compare colors favorites product"],
  ],
  "desk-light-unboxing": [
    [4, 15, "Opening the parcel", "unboxing box package delivery"],
    [18, 28, "The pink box", "unboxing packaging product close-up"],
    [48, 57, "Lifting the light out of its box", "unboxing opening product reveal lamp"],
    [132, 144, "Changing the color from a phone", "light lamp app glow dark night"],
  ],
  "beaded-earrings": [
    [21, 30, "Laying out the pliers", "tools materials jewelry table"],
    [78, 90, "Threading the bead", "making wire hands close-up jewelry earrings"],
    [266, 274, "The finished earrings", "result reveal jewelry box sisters show"],
  ],
  "persian-bread": [
    [158, 165, "Fire in the oven", "flame stone bakery heat"],
    [237, 250, "Pressing lines into the dough", "hands shaping bakery bread"],
    [394, 408, "Mixing the dough", "mixer flour bakery bread making"],
    [662, 671, "Fresh bread up close", "loaf golden crust stack product"],
    [672, 682, "Bread coming out of the oven", "baker hot loaf fire baking"],
  ],
  "vegan-ice-cream": [
    [71, 77, "Grinding the nuts", "ingredients machine factory making"],
    [88, 100, "Filling the cups", "ice cream swirl factory product close-up"],
    [140, 148, "Tasting it", "try spoon ice cream person"],
  ],
};

const CAPTIONS: Record<string, string> = {
  "makeup-coral": "A soft coral look, start to finish. Lip tint on the cheeks is the trick.",
  "wig-install": "Half up, half down, and all those curls. Watch how it comes together.",
  "lavender-cosmetics": "From the field to the bottle. This is where the lavender comes from.",
  "yarn-unboxing": "One box, so many colors. Which one would you start with?",
  "desk-light-unboxing": "Small, pink and glowing. Let's open it.",
  "beaded-earrings": "A few beads, some wire and three pairs of pliers. That's all you need.",
  "persian-bread": "Pressed by hand and straight into the fire. We can almost smell it.",
  "vegan-ice-cream": "It starts with nuts and ends with a swirl. Here's how it's made.",
};

const SMALL_WORDS = new Set(["and", "the", "with", "for", "from", "that", "this", "into", "out", "its", "someone"]);

const nameOf = ({ filename }: Video) => filename.replace(".mp4", "");

/** counts matching words, best first. real search understands meaning, this only spells. */
export function searchDemo(videos: Video[], tags: string[], query: string) {
  const words = (query.toLowerCase().match(/[\p{L}\p{N}]{3,}/gu) ?? [])
    .filter((word) => !SMALL_WORDS.has(word))
    .map((word) => word.replace(/(ing|s)$/, ""));

  return videos
    .filter((video) => tags.every((tag) => tagsFor(video).includes(tag)))
    .flatMap((video) =>
      (MOMENTS[nameOf(video)] ?? []).map(([start, end, what, alsoCalled]) => {
        const exact = what.toLowerCase();
        const text = `${exact} ${alsoCalled} ${video.title} ${video.topics}`.toLowerCase();
        const score = words.filter((word) => text.includes(word)).length + words.filter((word) => exact.includes(word)).length;
        return { video, start_ms: start * 1000, end_ms: end * 1000, what, frame: frameUrl(nameOf(video), start), score };
      }),
    )
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score);
}

export function demoCaption(video: Video) {
  return CAPTIONS[nameOf(video)] ?? "";
}
