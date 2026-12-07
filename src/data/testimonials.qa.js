// Placeholder entries for the regression suite only. They are not reviews:
// no names, no ratings. Loaded lazily, and only under ?qa=testimonials on a
// loopback host (App.jsx), so production visitors never receive them.
export const qaTestimonials = [1, 2, 3, 4, 5].map((n) => ({
  id: `qa-${n}`,
  name: `Layout sample ${n}`,
  role: 'Test fixture, not a review',
  quote: 'Placeholder text used to test the carousel layout. This is not a guest review.',
  rating: null,
}))
