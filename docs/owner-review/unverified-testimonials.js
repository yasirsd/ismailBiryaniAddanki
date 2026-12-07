// Unverified guest testimonials, preserved unchanged for owner review.
//
// These five quotes, names and 5-star ratings have no traceable source.
// They are kept here, OUTSIDE src/, so no build ever ships them: hiding
// the section was not enough, because the data still sat in a public
// JavaScript chunk (final refinement). To publish a testimonial, the owner
// confirms it is a real review used with permission (for example a Google
// review, with the name as published there); then copy that entry into
// src/data/testimonials.js and set testimonialsVerified to true.
export const unverifiedTestimonials = [
  {
    id: 't1',
    name: 'Aditya R.',
    role: 'Guest',
    quote:
      'Every Sunday, we drive down from Ongole just to eat here. The mutton dum tastes exactly like my grandmother’s. That is the highest compliment I can give.',
    rating: 5,
  },
  {
    id: 't2',
    name: 'Farheen S.',
    role: 'Guest',
    quote:
      'They served our biryani at the table. The steam, the aroma - my son thought we were at a wedding. This is not a meal, this is a memory.',
    rating: 5,
  },
  {
    id: 't3',
    name: 'Kiran M.',
    role: 'Guest',
    quote:
      'The rice is long, separated, kissed by saffron. The chicken is honestly the best branded chicken I have tasted in a biryani. Premium is the right word.',
    rating: 5,
  },
  {
    id: 't4',
    name: 'Zoya K.',
    role: 'Guest',
    quote:
      'Ismail Biryani has quietly, patiently become the benchmark for Hyderabadi Dum in this region. Traditional soul, modern polish.',
    rating: 5,
  },
  {
    id: 't5',
    name: 'Ravi Teja',
    role: 'Guest',
    quote:
      'They treated us like family from the first hello to the last thank-you. That is the real recipe.',
    rating: 5,
  },
]
