// Photograph register for the menu book (M3). Loaded only with the book.
//
// Every photograph is either the owner's own or a freely licensed Wikimedia
// Commons file whose licence and author were read from the file page. None
// shows this kitchen's plate unless `kind` is 'owner'. The book carries no
// per-dish labels: one notice on its contents page says photographs are
// representative, and the full attribution (file, author, licence, changes)
// is in the site footer's Photo credits, built from this register by
// photoCreditsForBook(). Local derivatives live in
// src/assets/menu-book/<id>-<width>.webp (graded, cropped by object-position
// only, resized). The archive keeps the full provenance register
// (Claude Restoration Archive/menu-book/m3-provenance-register.md).
//
// kind: owner | licensed (the named dish) | illustration (the category, never
// attached to a dish). position: CSS object-position, the dish's focal point.

const commons = (file) => `https://commons.wikimedia.org/wiki/File:${file.replace(/ /g, '_')}`
const LIC = {
  'CC BY-SA 4.0': 'https://creativecommons.org/licenses/by-sa/4.0/',
  'CC BY-SA 2.0': 'https://creativecommons.org/licenses/by-sa/2.0/',
  'CC BY 4.0': 'https://creativecommons.org/licenses/by/4.0/',
  'CC BY 2.0': 'https://creativecommons.org/licenses/by/2.0/',
  CC0: 'https://creativecommons.org/publicdomain/zero/1.0/',
}
const CHANGES = 'colour graded, cropped, resized'
const lic = (file, author, license, position = '50% 50%', extra = {}) => ({
  kind: 'licensed',
  file,
  author,
  license,
  licenseUrl: LIC[license],
  source: commons(file),
  changes: CHANGES,
  position,
  ...extra,
})

export const menuPhotos = {
  'dum-handi': lic('HyderabadiDumBiryani.jpg', 'Greeshma856', 'CC0', '50% 38%', {
    kind: 'illustration',
    label: 'Hyderabadi dum biryani as the seal is opened',
  }),
  desserts: {
    kind: 'owner',
    file: 'IMG_6868',
    author: 'Ismail Biryani',
    license: 'Owner photograph',
    source: 'Owner photograph IMG_6868, 19 April 2026',
    changes: 'resized',
    position: '55% 55%',
    label: 'Desserts portioned at Ismail Biryani, Addanki',
  },
  'mutton-dum': lic('Mutton biryani.JPG', 'Bhaskaranaidu', 'CC BY-SA 4.0', '55% 45%'),
  'chicken-dum': lic('Chicken Biryani from the streets of Hyderabad.JPG', 'FoodPlate', 'CC BY-SA 4.0', '60% 50%'),
  'chilli-paneer': lic('Paneer Chilli, Bengaluru (2026) 01.jpg', 'Gpkp', 'CC BY-SA 4.0'),
  'chilli-baby-corn': lic('Crispy chilli baby corn.....jpg', 'Dikshita Bairagi', 'CC BY-SA 4.0', '45% 50%'),
  'chicken-lollipop': lic('Chicken Lollipop.jpg', 'Ramesh NG', 'CC BY-SA 2.0', '45% 40%'),
  'chicken-65': lic('Chicken 65 2.jpg', 'Gaurav Dhwaj Khadka', 'CC BY-SA 4.0', '50% 45%'),
  'chilli-chicken': lic('Chicken Chilli 1.jpg', 'Gaurav Dhwaj Khadka', 'CC BY-SA 4.0', '50% 40%'),
  'chicken-manchurian': lic('Chicken Manchurian (Hyderabad Style) (11960049916).jpg', 'Abhinaba Basu', 'CC BY 2.0', '58% 22%'),
  omelette: lic('Masala omelette.JPG', 'SwingingUvula', 'CC BY-SA 4.0', '50% 40%'),
  'egg-bhurji': lic('Spicy egg bhurji @ the eggfactory.jpg', 'Praveen from Bangalore', 'CC BY 2.0', '45% 55%'),
  'egg-curry': lic('Egg curry pic.jpg', 'Ekabhishek', 'CC BY-SA 4.0', '50% 35%'),
  'mutton-curry': lic('Mutton Curry 1.jpg', 'Gaurav Dhwaj Khadka', 'CC BY-SA 4.0', '50% 45%'),
  'paneer-butter-masala': lic('Paneer Butter Masala 4.jpg', 'Gannu03', 'CC BY-SA 4.0', '48% 45%'),
  'palak-paneer': lic('Palak Paneer at WCI 2023.jpg', 'Koshur', 'CC BY-SA 4.0', '45% 33%'),
  'kadai-paneer': lic('Kadai paneer with garlic naan.jpg', 'YKanchan07', 'CC BY-SA 4.0', '80% 40%'),
  'aloo-gobi': lic('Aloo gobi.jpg', 'Paul Goyette (via Flickr)', 'CC BY-SA 2.0', '40% 45%'),
  'cashew-curry': lic('Cashew Curry.JPG', 'Prasadsovani', 'CC BY-SA 4.0', '55% 40%'),
  'chicken-curry-bone': lic('IMG-20240601-WA0049Chicken on the bone curry.jpg', "Fouzia's Catering Services", 'CC BY 4.0', '50% 45%'),
  'andhra-chicken-curry': lic('Andhra kodi kura (chicken gravy).JPG', 'Karteeki4u', 'CC BY-SA 4.0', '50% 45%'),
  'butter-chicken': lic('Chicken makhani.jpg', 'stu_spivack', 'CC BY-SA 2.0', '55% 45%'),
  roti: lic('Tandoori-roti.jpg', 'Ravi Dwivedi', 'CC BY-SA 4.0'),
  'plain-naan': lic('Plain Naan - Gurkha Kitchen 2025-10-17.jpg', 'Andy Li', 'CC0', '50% 40%'),
  'butter-naan': lic('Butter Naan 2.jpg', 'Ganesh Mohan T', 'CC BY-SA 4.0', '38% 55%'),
  'butter-roti': lic('Butter-tandoori-roti.jpg', 'Ravi Dwivedi', 'CC BY-SA 4.0', '35% 50%'),
  'veg-fried-rice': lic('Vegetable Fried Rice.jpg', 'Gaurav Dhwaj Khadka', 'CC BY-SA 4.0'),
  'zeera-rice': lic('Jeera rice.jpg', 'Marajozkee', 'CC BY-SA 4.0'),
  'egg-fried-rice': lic('Egg Fried Rice.jpg', 'Gaurav Dhwaj Khadka', 'CC BY-SA 4.0'),
  'curd-rice': lic('Curd Rice.jpg', 'Sudharshan Shanmugasundaram', 'CC BY-SA 4.0', '35% 55%'),
  'badam-milk': lic('Bapatla Badam Milk.jpg', 'Saiphani02', 'CC BY-SA 4.0', '50% 60%'),
}

/**
 * The book's photographs as footer credit entries: what each shows (the dishes
 * that use it, or the opener's label), with file link, author, licence and changes.
 */
export function photoCreditsForBook(dishes) {
  return Object.entries(menuPhotos).map(([id, p]) => {
    const names = [...new Set(dishes.filter((d) => d.photo === id).map((d) => d.name))]
    return { id, ...p, subject: names.length ? names.join(', ') : p.label }
  })
}
