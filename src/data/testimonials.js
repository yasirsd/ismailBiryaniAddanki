// Guest testimonials shown on the site. Empty until the owner confirms
// real reviews used with permission. The five earlier, unverified entries
// are preserved unchanged in docs/owner-review/unverified-testimonials.js,
// outside src/, so the production bundle does not contain them.
// Set testimonialsVerified to true only after adding confirmed entries.
// (`?qa=testimonials` renders the section with placeholder entries from
// testimonials.qa.js for the regression suite, and only on a loopback
// host: see App.jsx. Nothing on the site links to it.)
export const testimonialsVerified = false

export const testimonials = []
