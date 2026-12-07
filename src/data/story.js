import { fryPic, muttonBiryaniPic, muttonBiryaniSrcSet, premiumPic } from '@/assets/images'

export const storyChapters = [
  {
    id: 'chapter-1',
    year: '2005',
    yearDisplay: '2005',
    chapter: 'Chapter 01',
    title: 'A dream begins.',
    kicker: 'The founder’s kitchen',
    body:
      'In a small kitchen in Ongole, Syed Ismail Basha began with a single plate of biryani, a recipe from his elders, and one rule - never rush the dum. That patience became a language every guest could taste.',
    accent: 'Ongole • 2005',
    tone: 'founding',
  },
  {
    id: 'chapter-2',
    year: '2008 →',
    yearDisplay: '2008',
    chapter: 'Chapter 02',
    title: 'Word travels.',
    kicker: 'The Ongole years',
    body:
      'Queues grew longer. Regulars became family. One kitchen bloomed into many across Ongole and Chimakurti - each one holding the same recipe, the same soul.',
    accent: 'Ongole • Chimakurti',
    tone: 'growth',
  },
  {
    id: 'chapter-3',
    year: 'Today',
    yearDisplay: 'ADDANKI',
    chapter: 'Chapter 03',
    title: 'Addanki finds a home.',
    kicker: 'A new proprietor, the same soul',
    body:
      'Syed Vaseem Akram carried the family flame to Addanki - a proprietor firm with the heart of a household. Every table set like it is being set for kin.',
    accent: 'Ismail Biryani • Addanki',
    tone: 'addanki',
  },
  {
    id: 'chapter-4',
    year: 'The Craft',
    yearDisplay: 'DUM',
    chapter: 'Chapter 04',
    title: 'The secret is patience.',
    kicker: 'How a Hyderabadi Dum is really made',
    body:
      'Premium long-grain basmati. Hand-pounded masalas. Saffron milk. Sneha Farm chicken. Layered with care, slow-cooked over a whisper of flame. No shortcuts.',
    accent: 'Rice • Spice • Fire • Time',
    tone: 'craft',
  },
  {
    id: 'chapter-5',
    year: 'Now',
    yearDisplay: '2026',
    chapter: 'Chapter 05',
    title: 'A restaurant that feels like home.',
    kicker: 'Family. Ceremony. Every day.',
    body:
      'Families gather here. Elders return with grandchildren. Every biryani is served at the table so the first breath of steam belongs to you.',
    accent: 'Guests, not customers',
    tone: 'today',
  },
  {
    id: 'chapter-6',
    year: 'Tomorrow',
    yearDisplay: 'NEXT',
    chapter: 'Chapter 06',
    title: 'The world, next.',
    kicker: 'A global Indian flag',
    body:
      'Our vision is to carry Hyderabadi Dum Biryani to the world - a modern, premium, deeply authentic brand that stays true to the family kitchen it was born in.',
    accent: 'Beyond borders • Beyond generations',
    tone: 'tomorrow',
  },
]

export const dumStages = [
  {
    id: 'stage-1',
    title: 'The signature plate',
    body:
      'Long-grain basmati, saffron and mint, plated for the table. Nothing is rushed - not the rice, not the aroma, not the tradition.',
    image:
      'https://images.unsplash.com/photo-1589302168068-964664d93dc0?auto=format&fit=crop&w=1800&q=80',
  },
  {
    id: 'stage-2',
    title: 'The first steam',
    body:
      'Saffron steam rises off the biryani. The room falls quiet for a heartbeat.',
    image: premiumPic,
    objectPosition: '50% 58%',
  },
  {
    id: 'stage-3',
    title: 'The reveal',
    body:
      'Layers of basmati, marinated meat, browned onion and mint - a landscape of colour and aroma.',
    image: fryPic,
    objectPosition: '55% 48%',
  },
  {
    id: 'stage-4',
    title: 'The plate',
    body:
      'Set down at the table, like family.',
    // R7: was an Unsplash photograph (see the R7 image audit) of a platter garnished with glace
    // cherries, which this kitchen does not use. Final refinement: now a
    // CC BY-SA 4.0 Commons photograph of Hyderabad mutton biryani (the
    // previous replacement's tomato garnish still read as cherries).
    image: muttonBiryaniPic,
    srcSet: muttonBiryaniSrcSet,
    // Portrait crops: keep the mutton pieces (right of centre) in frame.
    objectPosition: '64% 35%',
  },
]
