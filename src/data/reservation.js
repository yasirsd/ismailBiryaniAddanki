import { site } from './site.js'

/**
 * Reservation request policy: the single source for the reservation form.
 *
 * Verified (owner, 2026-12-10, src/data/site.js): open every day
 * 11:00 AM - 11:00 PM; reservations are requests the restaurant confirms by
 * replying on WhatsApp or by phone (+91 9010 111 454). There is no table
 * inventory, so the form never shows availability or confirms a booking.
 *
 * OWNER TO CONFIRM (each value below marked so is a neutral default, not a
 * published policy; change it here and every check follows):
 *  - slotMinutes: the step between preferred times (30 minutes).
 *  - lastSlot: the last time a table can be requested. null = the last step
 *    that starts before closing (10:30 PM).
 *  - minNoticeMinutes: how far ahead a request must be. 0 = any time still to
 *    come today.
 *  - maxDaysAhead: how far ahead a table can be requested. null = no limit.
 *  - closedDates: days the restaurant is closed ('YYYY-MM-DD'). Only verified
 *    closures belong here; none are known.
 *  - largeGroupFrom: from this party size the form suggests calling. 10 comes
 *    from the site's own existing "Group booking (10+)" option.
 *  - maxGuests: the largest party the form accepts. null = no business limit;
 *    the form still stops at FORM_GUEST_LIMIT and suggests calling.
 */
export const reservationPolicy = {
  timeZone: 'Asia/Kolkata',
  opens: site.branch.opens, // verified
  closes: site.branch.closes, // verified
  slotMinutes: 30, // OWNER TO CONFIRM
  lastSlot: null, // OWNER TO CONFIRM
  minNoticeMinutes: 0, // OWNER TO CONFIRM
  maxDaysAhead: null, // OWNER TO CONFIRM
  closedDates: [], // verified closures only
  minGuests: 1,
  maxGuests: null, // OWNER TO CONFIRM
  largeGroupFrom: 10, // OWNER TO CONFIRM (from the existing form)
  // Lunch / dinner grouping of the slot buttons (presentation only).
  dinnerFrom: '16:00',
}

/** The form's own ceiling when no business maximum is set. */
export const FORM_GUEST_LIMIT = 50

export const reservationContact = {
  whatsapp: site.branch.whatsapp,
  phone: site.branch.phone,
  phoneDisplay: site.branch.phoneDisplay,
}
