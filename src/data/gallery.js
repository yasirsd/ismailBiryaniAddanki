import {
  branchPic,
  branchSrcSet,
  diningPic,
  diningSrcSet,
  dumHandiPic,
  dumHandiSrcSet,
  dessertsPic,
  dessertsSrcSet,
  founderAvatar,
  founderSrcSet,
  fryPic,
  nizamiPic,
  takeawayPic,
  takeawaySrcSet,
} from '@/assets/images'

/**
 * The gallery (R7). Eight curated frames.
 *
 * `kind` says what each photograph is. The page shows it as a quiet caption
 * suffix, not a badge (Gallery.jsx): 'ai' reads "recreated", 'illustration'
 * reads "representative", 'restaurant' has none.
 * - 'restaurant': an owner-supplied camera photograph of Ismail Biryani
 *   (the dining room, the takeaway counter, desserts being portioned).
 * - 'ai': an AI-generated image (the source files carry OpenAI C2PA
 *   credentials): the branch exterior and the early shopfront. Shown as
 *   illustrations, never as documentary photographs.
 * - 'illustration': a photograph of the dish that was not taken in this
 *   kitchen. CC0 and CC BY-SA files are credited in data/credits.js; the
 *   rest are stand-ins of unidentified origin and are labelled the same way.
 *
 * Removed in R7: a Western salad captioned as chef plating, a platter
 * garnished with cherries captioned as mutton biryani, and two Unsplash
 * frames that repeated the menu.
 */
export const galleryImages = [
  {
    id: 'branch',
    area: 'a',
    kind: 'ai',
    src: branchPic,
    srcSet: branchSrcSet,
    objectPosition: '50% 22%',
    alt: 'AI-generated illustration of the Ismail Biryani branch in Addanki at night',
    caption: 'Our Addanki branch',
  },
  {
    id: 'handi',
    area: 'b',
    kind: 'illustration',
    src: dumHandiPic,
    srcSet: dumHandiSrcSet,
    objectPosition: '50% 50%',
    alt: 'Photograph illustrating a dum biryani pot as it is opened',
    caption: 'Dum biryani, as the seal is opened',
  },
  {
    id: 'heritage',
    area: 'c',
    kind: 'ai',
    src: founderAvatar,
    srcSet: founderSrcSet,
    objectPosition: '55% 50%',
    alt: 'AI-generated illustration of an early Hotel Ismail shopfront, signed Hyderabadi Special Dum Biryani',
    caption: 'Our beginnings in Ongole, 2005',
  },
  {
    id: 'fry',
    area: 'd',
    kind: 'illustration',
    src: fryPic,
    objectPosition: '55% 48%',
    alt: 'Photograph illustrating a chicken fry biryani',
    caption: 'Chicken Fry Biryani',
  },
  {
    id: 'nizami',
    area: 'e',
    kind: 'illustration',
    src: nizamiPic,
    objectPosition: '40% 55%',
    alt: 'Photograph illustrating a chicken dum biryani',
    caption: 'Chicken Dum Biryani',
  },
  {
    id: 'takeaway',
    area: 'f',
    kind: 'restaurant',
    src: takeawayPic,
    srcSet: takeawaySrcSet,
    objectPosition: '50% 40%',
    alt: 'The Ismail Biryani takeaway counter in Addanki, with a staff member at the counter',
    caption: 'Our takeaway counter, Addanki',
  },
  {
    id: 'dining',
    area: 'g',
    kind: 'restaurant',
    src: diningPic,
    srcSet: diningSrcSet,
    objectPosition: '50% 60%',
    alt: 'The dining room at Ismail Biryani, Addanki, under the I love Ismail Biryani sign',
    caption: 'The dining room, Addanki',
  },
  {
    id: 'desserts',
    area: 'h',
    kind: 'restaurant',
    src: dessertsPic,
    srcSet: dessertsSrcSet,
    objectPosition: '60% 55%',
    alt: 'Desserts being portioned into cups at Ismail Biryani',
    caption: 'Desserts, portioned by hand',
  },
]
