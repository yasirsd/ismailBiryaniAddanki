/**
 * Reservation request rules: dates, preferred times, guests, validation and
 * the WhatsApp message. Pure functions with no browser state, so the form,
 * its final submit check and the unit tests share one implementation.
 *
 * Dates are calendar days in the restaurant's time zone (Asia/Kolkata),
 * written 'YYYY-MM-DD'. They are never parsed as local Date objects, so a
 * visitor abroad, or a browser in another zone, sees the restaurant's days
 * and times. Day arithmetic uses UTC midnights of those calendar days.
 */
import { FORM_GUEST_LIMIT, reservationPolicy } from '../data/reservation.js'

const ISO = /^(\d{4})-(\d{2})-(\d{2})$/
const HHMM = /^([01]\d|2[0-3]):([0-5]\d)$/

export const toMinutes = (hhmm) => {
  const m = HHMM.exec(hhmm)
  return m ? Number(m[1]) * 60 + Number(m[2]) : NaN
}
const fromMinutes = (n) => `${String(Math.floor(n / 60)).padStart(2, '0')}:${String(n % 60).padStart(2, '0')}`

/** 'HH:MM' (24 h) to '8:30 PM'. */
export function timeLabel(hhmm) {
  const n = toMinutes(hhmm)
  if (Number.isNaN(n)) return ''
  const h = Math.floor(n / 60)
  const m = n % 60
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`
}

/** A real calendar day? ('2025-02-29' is not.) */
export function isValidDate(iso) {
  const m = typeof iso === 'string' ? ISO.exec(iso) : null
  if (!m) return false
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])]
  const t = new Date(Date.UTC(y, mo - 1, d))
  return t.getUTCFullYear() === y && t.getUTCMonth() === mo - 1 && t.getUTCDate() === d
}

const utc = (iso) => {
  const [y, m, d] = iso.split('-').map(Number)
  return Date.UTC(y, m - 1, d)
}
const isoOf = (ms) => new Date(ms).toISOString().slice(0, 10)

export function addDays(iso, days) {
  return isoOf(utc(iso) + days * 86400000)
}

export function daysBetween(fromIso, toIso) {
  return Math.round((utc(toIso) - utc(fromIso)) / 86400000)
}

/** The restaurant's current day and minute of the day, for any instant. */
export function restaurantNow(instant = new Date(), timeZone = reservationPolicy.timeZone) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-GB', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    })
      .formatToParts(instant)
      .map((p) => [p.type, p.value])
  )
  return {
    date: `${parts.year}-${parts.month}-${parts.day}`,
    minutes: Number(parts.hour) * 60 + Number(parts.minute),
  }
}

const fmt = (iso, options) =>
  new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC', ...options }).format(new Date(utc(iso)))

/** 'Friday, 12 December 2026' */
export const longDate = (iso) => fmt(iso, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
/** 'Fri 12 Dec' */
export const shortDate = (iso) => fmt(iso, { weekday: 'short', day: 'numeric', month: 'short' })
export const weekdayShort = (iso) => fmt(iso, { weekday: 'short' })
export const dayOfMonth = (iso) => Number(iso.slice(8, 10))
export const monthShort = (iso) => fmt(iso, { month: 'short' })

/** Every preferred time the restaurant offers on any day, in order. */
export function slotTimes(policy = reservationPolicy) {
  const open = toMinutes(policy.opens)
  const close = toMinutes(policy.closes)
  const step = policy.slotMinutes
  const last = policy.lastSlot ? toMinutes(policy.lastSlot) : close - step
  const out = []
  for (let t = open; t <= last && t < close; t += step) out.push(fromMinutes(t))
  return out
}

/**
 * Preferred times for one day, each with `available` (false for a time that
 * has passed or is inside the minimum notice) and its meal `period`.
 */
export function slotsFor(dateIso, now, policy = reservationPolicy) {
  const dinner = toMinutes(policy.dinnerFrom)
  const status = dateStatus(dateIso, now, policy, { ignoreSlots: true })
  const earliest = dateIso === now.date ? now.minutes + policy.minNoticeMinutes : -1
  return slotTimes(policy).map((time) => {
    const minutes = toMinutes(time)
    return {
      time,
      label: timeLabel(time),
      period: minutes >= dinner ? 'dinner' : 'lunch',
      available: status === 'ok' && minutes > earliest,
    }
  })
}

/**
 * Why a day cannot be chosen, or 'ok':
 * 'invalid' | 'past' | 'beyond' | 'closed' | 'full' (no time left today).
 */
export function dateStatus(dateIso, now, policy = reservationPolicy, { ignoreSlots = false } = {}) {
  if (!isValidDate(dateIso)) return 'invalid'
  const ahead = daysBetween(now.date, dateIso)
  if (ahead < 0) return 'past'
  if (policy.maxDaysAhead != null && ahead > policy.maxDaysAhead) return 'beyond'
  if (policy.closedDates.includes(dateIso)) return 'closed'
  if (!ignoreSlots && !slotsFor(dateIso, now, policy).some((s) => s.available)) return 'full'
  return 'ok'
}

/** The first day a table can still be requested (today or later). */
export function firstOpenDate(now, policy = reservationPolicy) {
  for (let i = 0; i < 400; i++) {
    const iso = addDays(now.date, i)
    const status = dateStatus(iso, now, policy)
    if (status === 'ok') return iso
    if (status === 'beyond') return null
  }
  return null
}

/** The latest day that can be requested, or null when there is no limit. */
export function lastOpenDate(now, policy = reservationPolicy) {
  return policy.maxDaysAhead == null ? null : addDays(now.date, policy.maxDaysAhead)
}

/** The next `count` days that can be requested, starting at the first open day. */
export function quickDates(now, count = 7, policy = reservationPolicy) {
  const out = []
  const first = firstOpenDate(now, policy)
  if (!first) return out
  for (let i = 0; out.length < count && i < count + 60; i++) {
    const iso = addDays(first, i)
    const status = dateStatus(iso, now, policy)
    if (status === 'beyond') break
    if (status === 'ok') out.push(iso)
  }
  return out
}

export function guestLimit(policy = reservationPolicy) {
  return policy.maxGuests == null ? FORM_GUEST_LIMIT : Math.min(policy.maxGuests, FORM_GUEST_LIMIT)
}

/** An integer guest count within the limits, or NaN. */
export function parseGuests(value, policy = reservationPolicy) {
  const n = typeof value === 'number' ? value : typeof value === 'string' && /^\s*\d+\s*$/.test(value) ? Number(value) : NaN
  if (!Number.isInteger(n) || n < policy.minGuests || n > guestLimit(policy)) return NaN
  return n
}

// Letters (any script), spaces and common name punctuation.
const NAME = /^[\p{L}\p{M}][\p{L}\p{M} .'&-]*$/u
export const NAME_MAX = 60
export const NOTE_MAX = 300

// Control characters become spaces; whitespace runs collapse to one space.
const clean = (v) =>
  typeof v === 'string'
    ? Array.from(v, (c) => (c.charCodeAt(0) < 32 || c.charCodeAt(0) === 127 ? ' ' : c)).join('').replace(/\s+/g, ' ').trim()
    : ''

/**
 * The one validation for the whole flow. Returns { ok, errors, value } where
 * `errors` maps field to a message (in field order) and `value` is the
 * cleaned request.
 */
export function validateRequest(input, now, policy = reservationPolicy) {
  const errors = {}
  const date = typeof input?.date === 'string' ? input.date : ''
  const time = typeof input?.time === 'string' ? input.time : ''
  const status = date ? dateStatus(date, now, policy) : 'missing'
  if (status === 'missing') errors.date = 'Choose a date.'
  else if (status === 'invalid') errors.date = 'Choose a date from the calendar.'
  else if (status === 'past') errors.date = 'That date has passed. Choose another date.'
  else if (status === 'beyond') errors.date = 'That date is too far ahead. Choose an earlier date.'
  else if (status === 'closed') errors.date = 'The restaurant is closed that day. Choose another date.'
  else if (status === 'full') errors.date = 'No times are left that day. Choose another date.'

  if (!errors.date) {
    const slot = slotsFor(date, now, policy).find((s) => s.time === time)
    if (!time) errors.time = 'Choose a preferred time.'
    else if (!slot) errors.time = 'Choose one of the listed times.'
    else if (!slot.available) errors.time = `${slot.label} has passed. Choose a later time.`
  } else if (!time) {
    errors.time = 'Choose a preferred time.'
  }

  const guests = parseGuests(input?.guests, policy)
  if (Number.isNaN(guests)) errors.guests = `Choose between ${policy.minGuests} and ${guestLimit(policy)} guests.`

  const name = clean(input?.name)
  if (!name) errors.name = 'Enter your name.'
  else if (name.length < 2) errors.name = 'Enter your full name.'
  else if (name.length > NAME_MAX) errors.name = `Keep the name under ${NAME_MAX} characters.`
  else if (!NAME.test(name)) errors.name = 'Use letters only in the name.'

  const note = clean(input?.note)
  if (note.length > NOTE_MAX) errors.note = `Keep the note under ${NOTE_MAX} characters.`

  return {
    ok: Object.keys(errors).length === 0,
    errors,
    value: { date, time, guests, name, note },
  }
}

/** The WhatsApp message for a valid request. */
export function requestMessage({ date, time, guests, name, note }) {
  const lines = [
    'Table reservation request',
    '',
    `Name: ${name}`,
    `Date: ${longDate(date)}`,
    `Preferred time: ${timeLabel(time)}`,
    `Guests: ${guests}`,
  ]
  if (note) lines.push(`Note: ${note}`)
  lines.push('', 'Please confirm if a table is available.')
  return lines.join('\n')
}

export function whatsappUrl(number, text) {
  return `https://wa.me/${String(number).replace(/\D/g, '')}?text=${encodeURIComponent(text)}`
}
