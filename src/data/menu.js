import { fryPic, lassiPic, muttonBiryaniPic, muttonBiryaniSrcSet, nizamiPic, rotiPic } from '@/assets/images'

/*
 * The menu: one catalogue of the printed table menu (sheets IMG_8807 and
 * IMG_8808): 17 categories and 129 entries, in printed order. The quick menu
 * on the page and the menu book both read from it; nothing is listed twice.
 *
 * No prices, ratings, discounts or availability are stored. The archived
 * transcription keeps the printed prices on record, outside the website.
 *
 * Dish fields
 * - id       stable identifier: never rename or reuse (photos, tests and the
 *            owner questions refer to it)
 * - name     display name; `printed` keeps the printed spelling where the
 *            display differs only in spacing or punctuation
 * - photo    id in the book's photograph register (src/data/menuPhotos.js).
 *            Only dishes with an accurate, cleared photograph are published
 *            in the book; every other entry stays here, unpublished.
 * - house    house or kitchen-specific dish: an owner photograph only
 * - ask      an open owner question (docs/MENU_OWNER_QUESTIONS.md). Answers
 *            are recorded there first; code never settles them silently.
 * - variant, portion  portions of one dish (for example the piece count)
 * - quick    the quick menu's own fields (its category, description, image)
 */

const d = (id, name, o = {}) => ({ id, name, ...o })
const c = (id, name, dishes, printed) => ({ id, name, ...(printed ? { printed } : {}), dishes })

const img = (id) =>
  `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=1600&q=80`

export const catalogue = [
  c('soups-veg', 'Soups (Veg)', [
    d('tomato-soup', 'Tomato Soup'),
    d('veg-sweet-corn-soup', 'Veg Sweet Corn Soup'),
    d('veg-hot-n-sour-soup', "Veg Hot 'N' Sour Soup"),
    d('mushroom-soup', 'Mushroom Soup'),
    d('veg-clear-soup', 'Veg Clear Soup'),
    d('veg-dragon-soup', 'Veg Dragon Soup', { house: true }),
  ]),
  c('soups-non-veg', 'Soups (Non-Veg)', [
    d('chicken-clear-soup', 'Chicken Clear Soup'),
    d('chicken-sweet-corn-soup', 'Chicken Sweet Corn Soup'),
    d('chicken-hot-n-sour-soup', "Chicken Hot 'N' Sour Soup"),
    d('chicken-dragon-soup', 'Chicken Dragon Soup', { house: true }),
    d('mutton-soup', 'Mutton Soup'),
  ]),
  c('chicken-snacks-bones', 'Chicken Snacks (Bones)', [
    d('chicken-fry-roast', 'Chicken Fry / Roast', { ask: true }),
    d('chicken-lolly-pop', 'Chicken Lolly pop', { photo: 'chicken-lollipop' }),
    d('chicken-pakoda', 'Chicken Pakoda'),
    d('pepper-chicken-bone', 'Pepper Chicken', { ask: true }),
    d('chicken-drums', 'Chicken Drums', { ask: true }),
    d('chicken-drum-sticks', 'Chicken Drum Sticks', { ask: true }),
  ]),
  c('chicken-snacks-boneless', 'Chicken Snacks (Bone Less)', [
    d('chicken-65', 'Chicken 65', { photo: 'chicken-65' }),
    d('chicken-liver-fry', 'Chicken Liver Fry'),
    d('chilly-chicken', 'Chilly Chicken', { photo: 'chilli-chicken' }),
    d('chicken-manchuria', 'Chicken Manchuria', { photo: 'chicken-manchurian' }),
    d('spl-chicken-fry', 'Spl. Chicken Fry', { house: true }),
    d('chicken-555', 'Chicken 555', { house: true, ask: true }),
    d('lemon-chicken', 'Lemon Chicken'),
    d('pepper-chicken-boneless', 'Pepper Chicken', { ask: true }),
    d('star-chicken', 'Star Chicken', { house: true, ask: true }),
    d('ismails-spl-chicken-snack', "Ismail's Spl. Chicken", { printed: "Ismail's Spl.Chicken", house: true, ask: true }),
  ]),
  c('prawns', 'Prawns Snacks & Curry', [
    d('prawns-fry', 'Prawns Fry'),
    d('prawns-curry', 'Prawns Curry'),
    d('loose-prawns', 'Loose Prawns', { house: true, ask: true }),
    d('prawns-manchuria', 'Prawns Manchuria'),
    d('chilly-ginger-prawns', 'Chilly / Ginger Prawns', { ask: true }),
    d('kadai-gongura-prawns', 'Kadai / Gongura Prawns', { ask: true }),
  ]),
  c('mutton', 'Mutton Snacks & Curries', [
    d('mutton-fry-roast', 'Mutton Fry / Roast', { ask: true }),
    d('mutton-curry', 'Mutton Curry', { photo: 'mutton-curry' }),
    d('kadai-mutton', 'Kadai Mutton'),
    d('gongoora-mutton', 'Gongoora Mutton', { ask: true }),
    d('ismails-spl-mutton-fry-curry', "Ismail's Spl. Mutton Fry / Curry", { printed: "Ismail's Spl.Mutton Fry/Curry", house: true, ask: true }),
  ]),
  c('fish', 'Fish Snacks & Curries', [
    d('apollo-fish', 'Apollo Fish', { house: true, ask: true }),
    d('fish-curry-boneless', 'Fish Curry Bone Less'),
    d('fish-fry-boneless', 'Fish Fry Bone Less'),
  ]),
  c('veg-snacks', 'Vegetarian Snacks', [
    d('aloo-gobi-65', 'Aloo / Gobi 65', { ask: true }),
    d('babycorn-65', 'Babycorn 65'),
    d('gobi-manchuria', 'Gobi Manchuria'),
    d('veg-manchuria', 'Veg. Manchuria'),
    d('chilli-baby-corn', 'Chilli Baby Corn', { photo: 'chilli-baby-corn' }),
    d('crispy-veg', 'Crispy Veg.', { house: true }),
    d('chilly-veg', 'Chilly Veg.'),
    d('mushroom-pepper-salt', 'Mushroom Pepper Salt'),
    d('mushroom-fry', 'Mushroom Fry'),
    d('paneer-65', 'Paneer 65'),
    d('crispy-corn', 'Crispy Corn'),
    d('paneer-majestic', 'Paneer Majestic', { house: true }),
    d('dragon-paneer', 'Dragon Paneer', { house: true }),
    d('chilly-paneer', 'Chilly Paneer', { photo: 'chilli-paneer' }),
    d('mushroom-65', 'Mushroom 65'),
    d('ismails-spl-veg', "Ismail's Spl. Veg", { house: true }),
  ]),
  c('egg', 'Egg', [
    d('boiled-egg', 'Boiled Egg'),
    d('omlet', 'Omlet', { photo: 'omelette' }),
    d('egg-burji', 'Egg Burji', { photo: 'egg-bhurji' }),
    d('egg-fry', 'Egg Fry'),
    d('egg-curry', 'Egg Curry', { photo: 'egg-curry' }),
    d('egg-masala', 'Egg Masala'),
    d('chilli-egg', 'Chilli Egg'),
  ]),
  c('thandoor', 'Thandoor', [
    d('chicken-tikka-4', 'Chicken Tikka (4 pcs.)'),
    d('tangdi-kabob-2', 'Tangdi Kabob (2 pcs.)'),
    d('tandoori-chicken-half', 'Tandoori Chicken (Half)', { variant: 'tandoori-chicken', portion: 'Half', ask: true }),
    d('tandoori-chicken-full', 'Tandoori Chicken (Full)', { variant: 'tandoori-chicken', portion: 'Full', ask: true }),
  ]),
  c('indian-bread', 'Indian Bread', [
    d('roti', 'Roti', {
      photo: 'roti',
      quick: { category: 'bread', description: 'Whole-wheat roti, cooked on the tandoor.', image: rotiPic },
    }),
    d('plain-naan', 'Plain Naan', { photo: 'plain-naan' }),
    d('butter-naan', 'Butter Naan', {
      photo: 'butter-naan',
      quick: {
        category: 'bread',
        description: 'Soft tandoor naan, finished with butter.',
        image:
          'https://upload.wikimedia.org/wikipedia/commons/thumb/2/29/Butter_Naan_2.jpg/960px-Butter_Naan_2.jpg',
      },
    }),
    d('butter-roti', 'Butter Roti', { photo: 'butter-roti' }),
  ], 'Indian Bred'),
  c('biryani', "Ismail's Biryani Specials", [
    d('veg-biryani', 'Veg. Biryani'),
    d('biryani-rice', 'Biryani Rice', { house: true, ask: true }),
    d('chicken-dum-2', 'Chicken Dum (2 Pcs.) Biryani', {
      variant: 'chicken-dum', portion: '2 Pcs.', photo: 'chicken-dum', ask: true,
      quick: {
        category: 'biryani',
        description: 'Chicken and long-grain basmati, slow-cooked the dum way with saffron and mint.',
        image: nizamiPic,
        objectPosition: '38% 58%',
      },
    }),
    d('chicken-dum-3', 'Chicken Dum (3 Pcs.) Biryani', { variant: 'chicken-dum', portion: '3 Pcs.', photo: 'chicken-dum', ask: true }),
    d('chicken-fry-3', 'Chicken Fry (3 Pcs.) Biryani', {
      variant: 'chicken-fry', portion: '3 Pcs.',
      quick: {
        category: 'biryani',
        description: 'Dum biryani served with fried chicken pieces.',
        image: fryPic,
        objectPosition: '62% 55%',
      },
    }),
    d('chicken-fry-5', 'Chicken Fry (5 Pcs.) Biryani', { variant: 'chicken-fry', portion: '5 Pcs.' }),
    d('chicken-liver-fry-biryani', 'Chicken Liver Fry Biryani', { house: true }),
    d('spl-chicken-biryani', 'Spl. Chicken Biryani', { house: true }),
    d('chicken-mughlai-biryani', 'Chicken Mughlai Biryani', { house: true }),
    d('chicken-lollipop-biryani', 'Chicken Lollipop Biryani', { house: true }),
    d('chicken-wings-biryani', 'Chicken Wings Biryani', { house: true }),
    d('mutton-dum-4', 'Mutton Dum (4 Pcs.) Biryani', {
      photo: 'mutton-dum',
      quick: {
        category: 'biryani',
        description: 'Slow-cooked mutton dum biryani, finished with saffron rice.',
        // R7: replaces an Unsplash photograph with glace cherries on the rice (see the R7 image audit).
        image: muttonBiryaniPic,
        srcSet: muttonBiryaniSrcSet,
        objectPosition: '50% 55%',
      },
    }),
    d('egg-biryani', 'Egg Biryani'),
    d('prawns-biryani', 'Prawns Biryani'),
    d('fish-biryani', 'Fish Biryani'),
  ]),
  c('veg-curries', 'Veg Curries', [
    d('aloo-onion-tomato-curry', 'Aloo Onion Tomato Curry'),
    d('aloo-gobi-masala', 'Aloo Gobi Masala', { photo: 'aloo-gobi' }),
    d('cashew-nut-curry', 'Cashew Nut Curry', { photo: 'cashew-curry' }),
    d('kadai-paneer', 'Kadai Paneer', {
      photo: 'kadai-paneer',
      quick: {
        category: 'veg',
        description: 'Paneer and capsicum in a kadai masala.',
        image:
          'https://upload.wikimedia.org/wikipedia/commons/thumb/7/7e/Kadai_paneer_with_garlic_naan.jpg/960px-Kadai_paneer_with_garlic_naan.jpg',
      },
    }),
    d('kadai-veg', 'Kadai Veg'),
    d('kaju-tomato-curry', 'Kaju Tomato Curry'),
    d('methi-chammen', 'Methi Chammen', { house: true, ask: true }),
    d('mixed-veg-curry', 'Mixed Veg. Curry'),
    d('mushroom-curry', 'Mushroom Curry'),
    d('palak', 'Palak'),
    d('palak-paneer', 'Palak Paneer', {
      photo: 'palak-paneer',
      quick: {
        category: 'veg',
        description: 'Paneer simmered in a spinach gravy.',
        image:
          'https://upload.wikimedia.org/wikipedia/commons/thumb/b/b5/Palak_Paneer_at_WCI_2023.jpg/960px-Palak_Paneer_at_WCI_2023.jpg',
      },
    }),
    d('paneer-butter-masala', 'Paneer Butter Masala', {
      photo: 'paneer-butter-masala',
      quick: { category: 'veg', description: 'Paneer in a tomato and butter gravy.', image: img('1588166524941-3bf61a9c41db') },
    }),
    d('tomato-curry', 'Tomato Curry'),
    d('veg-jaipuri', 'Veg. Jaipuri', { house: true, ask: true }),
    d('ismails-spl-veg-curry', "Ismail's Spl. Veg. Curry", { house: true }),
  ]),
  c('chicken-curries-bones', 'Chicken Curries (Bones)', [
    d('chicken-curry-bone', 'Chicken Curry', {
      photo: 'chicken-curry-bone', ask: true,
      quick: {
        category: 'chicken-bone',
        description: 'Chicken simmered in a spiced onion and tomato gravy.',
        image: img('1565557623262-b51c2513a641'),
      },
    }),
    d('andhra-chicken-curry-bone', 'Andhra Chicken Curry', { photo: 'andhra-chicken-curry', ask: true }),
    d('ginger-chicken-bone', 'Ginger Chicken', { ask: true }),
    d('kadai-chicken-bone', 'Kadai Chicken', { ask: true }),
    d('butter-chicken-bone', 'Butter Chicken', { ask: true }),
  ]),
  c('chicken-curries-boneless', 'Chicken Curries (Bone Less)', [
    d('chicken-curry-boneless', 'Chicken Curry', { ask: true }),
    d('ginger-chicken-boneless', 'Ginger Chicken', { ask: true }),
    d('butter-chicken', 'Butter Chicken', {
      photo: 'butter-chicken', ask: true,
      quick: {
        category: 'chicken-boneless',
        description: 'Boneless chicken in a creamy tomato and butter gravy.',
        image: img('1603894584373-5ac82b2ae398'),
      },
    }),
    d('kadai-chicken-boneless', 'Kadai Chicken', { ask: true }),
    d('andhra-chicken-curry-boneless', 'Andhra Chicken Curry', { ask: true }),
    d('methi-chicken', 'Methi Chicken'),
    d('chicken-moghalai', 'Chicken Moghalai'),
    d('chicken-kohlapuri', 'Chicken Kohlapuri'),
    d('ismails-spl-chicken-curry', "Ismail's Spl. Chicken", { house: true, ask: true }),
  ]),
  c('fried-rice', 'Fried Rice', [
    d('veg-fried-rice', 'Veg. Fried Rice', {
      printed: 'Veg.Fried Rice',
      photo: 'veg-fried-rice',
      quick: { category: 'rice', description: 'Rice tossed with mixed vegetables.', image: img('1603133872878-684f208fb84b') },
    }),
    d('zeera-rice', 'Zeera Rice', {
      photo: 'zeera-rice',
      quick: {
        category: 'rice',
        description: 'Steamed rice tempered with cumin.',
        image:
          'https://upload.wikimedia.org/wikipedia/commons/thumb/7/77/Jeera_rice.jpg/960px-Jeera_rice.jpg',
      },
    }),
    d('egg-fried-rice', 'Egg Fried Rice', {
      photo: 'egg-fried-rice',
      quick: {
        category: 'rice',
        description: 'Rice tossed with egg.',
        image:
          'https://upload.wikimedia.org/wikipedia/commons/thumb/c/c9/Egg_Fried_Rice.jpg/960px-Egg_Fried_Rice.jpg',
      },
    }),
    d('chinese-chicken-fried-rice', 'Chinese Chicken Fried Rice'),
    d('spl-chi-fried-rice', 'Spl. Chi. Fried Rice', { house: true, ask: true }),
    d('plain-rice', 'Plain Rice'),
    d('curd-rice', 'Curd Rice', { variant: 'curd-rice', photo: 'curd-rice', ask: true }),
    d('curd-rice-one-by-two', 'Curd Rice One by Two', { variant: 'curd-rice', house: true, ask: true }),
  ]),
  c('desserts', 'Desserts', [
    d('curd', 'Curd', { ask: true }),
    d('lassi', 'Lassi (Sweet / Salt)', {
      ask: true,
      quick: {
        category: 'desserts',
        description: 'Chilled yogurt lassi, served sweet or salted.',
        image: lassiPic,
        objectPosition: '50% 68%',
      },
    }),
    d('butter-milk', 'Butter Milk', { ask: true }),
    d('badam-milk', 'Badam Milk', { photo: 'badam-milk', ask: true }),
    d('apricot', 'Apricot', { house: true, ask: true }),
  ]),
]

// ---- the menu book's dish descriptions ----------------------------------
// One short line per published dish (8–16 words), shown under the name in
// the menu book and its list view. They describe each dish as it is
// generally made, not this kitchen's own recipe: no claimed ingredients
// beyond what the dish is, no portion sizes, no promotional claims. All are
// awaiting the owner's approval (docs/MENU_OWNER_QUESTIONS.md, "Book
// descriptions"). A variant item (Chicken Dum 2 / 3 Pcs.) uses its first entry's line.
const BLURBS = {
  'chicken-lolly-pop': 'Frenched chicken wings, marinated in spices and fried until crisp outside and juicy within.',
  'chicken-65': 'Boneless chicken in a spiced red marinade, fried until crisp at the edges.',
  'chilly-chicken': 'Boneless chicken tossed with green chillies, onion and capsicum in an Indo-Chinese sauce.',
  'chicken-manchuria': 'Fried chicken pieces coated in a savoury garlic and soy sauce with spring onion.',
  'mutton-curry': 'Tender mutton simmered slowly in a deeply spiced onion and tomato gravy.',
  'chilli-baby-corn': 'Crisp baby corn tossed with chillies, onion and capsicum in a tangy sauce.',
  'chilly-paneer': 'Cubes of paneer tossed with green chillies, onion and capsicum, wok style.',
  omlet: 'Beaten eggs cooked on the griddle into a soft, golden omelette.',
  'egg-burji': 'Scrambled eggs cooked with onion, tomato and warm Indian spices.',
  'egg-curry': 'Boiled eggs simmered in a well-spiced onion and tomato gravy.',
  roti: 'Whole-wheat flatbread baked in the tandoor, a simple partner to any curry.',
  'plain-naan': 'Soft leavened bread baked against the tandoor wall, lightly charred and warm.',
  'butter-naan': 'Soft tandoor naan brushed with melted butter, served warm from the oven.',
  'butter-roti': 'Whole-wheat tandoor roti finished with a generous brush of butter.',
  'chicken-dum-2': 'Chicken and long-grain basmati, cooked together the dum way under a sealed lid.',
  'chicken-dum-3': 'Chicken and long-grain basmati, cooked together the dum way under a sealed lid.',
  'mutton-dum-4': 'Tender mutton and fragrant basmati, layered and slow-cooked in the Hyderabadi dum style.',
  'aloo-gobi-masala': 'Potato and cauliflower cooked together in a dry, aromatic masala.',
  'cashew-nut-curry': 'Whole cashew nuts in a smooth, creamy and mildly spiced gravy.',
  'kadai-paneer': 'Paneer and capsicum in a robust kadai masala of onion and tomato.',
  'palak-paneer': 'Soft paneer cubes simmered in a smooth, lightly spiced spinach gravy.',
  'paneer-butter-masala': 'Paneer in a rich tomato and butter gravy with a mellow, creamy finish.',
  'chicken-curry-bone': 'Bone-in chicken simmered in a homestyle onion and tomato gravy.',
  'andhra-chicken-curry-bone': 'Bone-in chicken in a bold, spicy gravy cooked in the Andhra style.',
  'butter-chicken': 'Boneless chicken in a velvety tomato and butter gravy.',
  'veg-fried-rice': 'Rice tossed over high heat with mixed vegetables and spring onion.',
  'zeera-rice': 'Steamed rice tempered with cumin seeds, light and fragrant.',
  'egg-fried-rice': 'Rice tossed over high heat with scrambled egg and spring onion.',
  'curd-rice': 'Cooling rice folded into fresh curd, a soothing end to a spicy meal.',
  'badam-milk': 'Sweetened milk flavoured with ground almonds, smooth and delicately fragrant.',
}
for (const cat of catalogue) for (const dish of cat.dishes) if (BLURBS[dish.id]) dish.blurb = BLURBS[dish.id]

/** Every dish, in printed order, each with its category id. */
export const allDishes = catalogue.flatMap((cat) => cat.dishes.map((dish) => ({ ...dish, category: cat.id })))

export const dishById = Object.fromEntries(allDishes.map((dish) => [dish.id, dish]))

// ---- the quick menu on the page ----------------------------------------
// `tagline` is presentation copy. Category names follow the printed table
// menu. The quick menu shows a selection; its dishes are catalogue entries
// with a `quick` field, in the order below.

export const menuCategories = [
  { id: 'bread', name: 'Indian Bread', tagline: 'From the tandoor' },
  { id: 'biryani', name: "Ismail's Biryani Specials", tagline: 'The house specials' },
  { id: 'veg', name: 'Veg Curries', tagline: 'From the curry pot' },
  { id: 'chicken-bone', name: 'Chicken Curries (Bones)', tagline: 'Cooked on the bone' },
  { id: 'chicken-boneless', name: 'Chicken Curries (Bone Less)', tagline: 'Bone less curries' },
  { id: 'rice', name: 'Fried Rice', tagline: 'Tossed to order' },
  { id: 'desserts', name: 'Desserts', tagline: 'A sweet ending' },
]

const QUICK_ORDER = [
  'butter-naan', 'roti',
  'chicken-dum-2', 'chicken-fry-3', 'mutton-dum-4',
  'paneer-butter-masala', 'palak-paneer', 'kadai-paneer',
  'chicken-curry-bone',
  'butter-chicken',
  'veg-fried-rice', 'egg-fried-rice', 'zeera-rice',
  'lassi',
]

export const menuItems = QUICK_ORDER.map((id) => {
  const { quick, name } = dishById[id]
  return { id, name, ...quick }
})
