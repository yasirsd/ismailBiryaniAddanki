// RC corrections: these five quotes, names and 5-star ratings have no
// source in the repository. They are kept here, unchanged, for restoration,
// but are not shown to customers until the owner confirms they are real
// reviews used with permission. Set to true only after that confirmation.
// (`?qa=testimonials` renders the section for the regression suite, and
// only on a loopback host: see App.jsx. Nothing on the site links to it.)
export const testimonialsVerified = false

export const testimonials = [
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
