// Opening hours: the single source for the hero status card, the visit
// section and (checked by a unit test) the JSON-LD in index.html.
// RELEASE BLOCKER: the printed table menu says the restaurant closes at
// 10.45 p.m.; the site says 11:00 PM. Owner to confirm, then change these
// two values and "closes" in index.html.
const OPENS = '11:00'
const CLOSES = '23:00'
const clock = (hhmm) => {
  const [h, m] = hhmm.split(':').map(Number)
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`
}

const address =
  'D.No. 6-130/A, Kakani Palem, Near Bhavani Center, Addanki, Andhra Pradesh, India'

export const site = {
  name: 'Ismail Biryani',
  tagline: 'The Art of Authentic Hyderabadi Dum Biryani',
  since: 2005,
  proprietor: 'Syed Vaseem Akram',
  founder: 'Syed Ismail Basha',
  gstin: '37GCQPS9732B1ZZ',
  branch: {
    name: 'Ismail Biryani - Addanki',
    city: 'Addanki',
    district: 'Prakasam, Andhra Pradesh',
    country: 'India',
    address,
    phone: '+91 9010 111 454',
    phoneDisplay: '+91 9010 111 454',
    whatsapp: '+919010111454',
    email: 'ismailbiryaniaddanki@gmail.com',
    opens: OPENS,
    closes: CLOSES,
    hours: [{ day: 'Everyday', time: `${clock(OPENS)} - ${clock(CLOSES)}` }],
    opensLabel: clock(OPENS),
    closesLabel: clock(CLOSES),
    mapLink: 'https://maps.app.goo.gl/BzYFt11WB5eTqSCDA?g_st=iw',
    // Embed for the resolved listing ISMAIL BIRYANI ADDANKI, not an address search.
    mapEmbed:
      'https://www.google.com/maps/embed?origin=mfe&pb=!1m3!3m2!1m1!4s14501262356899843107',
    latitude: 15.8141599,
    longitude: 79.9731476,
  },
  socials: {
    facebook: 'https://www.facebook.com/share/1DCABYaUF2/?mibextid=wwXIfr',
    instagram: 'https://www.instagram.com/ismail_biryani_addanki',
    youtube: 'https://youtube.com/@ismailbiryaniaddanki',
  },
  mission:
    'We treat every customer like family, serving premium Hyderabadi Dum Biryani made with tradition, patience, and the finest ingredients.',
  seo: {
    title: 'Ismail Biryani - The Art of Authentic Hyderabadi Dum Biryani',
    description:
      'Since 2005, Ismail Biryani has crafted the finest Hyderabadi Dum Biryani with premium basmati rice, traditional masalas and Sneha Farm chicken. Visit our Addanki branch.',
    url: 'https://ismailbiryani.com/',
    image: 'https://images.unsplash.com/photo-1589302168068-964664d93dc0?auto=format&fit=crop&w=1200&q=75',
  },
}

export const stats = [
  { value: 20, suffix: '+', label: 'Years of Craft', hint: 'Since 2005' },
  { value: 500, suffix: 'k+', label: 'Plates Served', hint: 'Across our branches' },
  { value: 8, suffix: '', label: 'Branches', hint: 'Ongole • Chimakurti • Addanki' },
  { value: 100, suffix: '%', label: 'Fresh Daily', hint: 'Premium ingredients only' },
]
