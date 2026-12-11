import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  addDays,
  dateStatus,
  firstOpenDate,
  isValidDate,
  longDate,
  parseGuests,
  quickDates,
  requestMessage,
  restaurantNow,
  slotTimes,
  slotsFor,
  timeLabel,
  validateRequest,
  whatsappUrl,
} from '../../src/lib/reservation.js'
import { reservationPolicy } from '../../src/data/reservation.js'

// An instant given as India time (UTC+5:30), independent of the machine zone.
const ist = (date, hhmm) => {
  const [y, m, d] = date.split('-').map(Number)
  const [h, mi] = hhmm.split(':').map(Number)
  return new Date(Date.UTC(y, m - 1, d, h, mi) - 330 * 60000)
}
const at = (date, hhmm) => restaurantNow(ist(date, hhmm))
const avail = (date, now, policy) => slotsFor(date, now, policy).filter((s) => s.available).map((s) => s.time)
const P = (over) => ({ ...reservationPolicy, ...over })
const valid = { name: 'Ravi Kumar', guests: 2, note: '' }

test('slots run from opening to the last step before closing, 30 minutes apart', () => {
  const t = slotTimes()
  assert.equal(t[0], '11:00')
  assert.equal(t.at(-1), '22:30')
  assert.equal(t.length, 24)
  assert.equal(timeLabel('11:00'), '11:00 AM')
  assert.equal(timeLabel('12:00'), '12:00 PM')
  assert.equal(timeLabel('12:30'), '12:30 PM')
  assert.equal(timeLabel('22:30'), '10:30 PM')
  assert.deepEqual(slotTimes(P({ lastSlot: '22:00' })).at(-1), '22:00')
})

test('meal periods: lunch before 4 PM, dinner from 4 PM', () => {
  const s = slotsFor('2026-12-14', at('2026-12-12', '10:00'))
  assert.equal(s.find((x) => x.time === '15:30').period, 'lunch')
  assert.equal(s.find((x) => x.time === '16:00').period, 'dinner')
})

test('before opening: every time today is open', () => {
  const now = at('2026-12-12', '08:15')
  assert.equal(avail('2026-12-12', now).length, 24)
  assert.equal(firstOpenDate(now), '2026-12-12')
})

test("today's past times are disabled; later ones stay open", () => {
  const now = at('2026-12-12', '13:10')
  const open = avail('2026-12-12', now)
  assert.equal(open[0], '13:30')
  assert.ok(!open.includes('13:00'))
  assert.ok(!open.includes('11:00'))
})

test('exactly on a slot boundary: that time is no longer open', () => {
  const now = at('2026-12-12', '13:30')
  const open = avail('2026-12-12', now)
  assert.equal(open[0], '14:00')
})

test('no time left today (after the last slot, and after closing): today is full, tomorrow is first', () => {
  for (const hhmm of ['22:30', '22:45', '23:20', '23:59']) {
    const now = at('2026-12-12', hhmm)
    assert.equal(dateStatus('2026-12-12', now), 'full', hhmm)
    assert.equal(firstOpenDate(now), '2026-12-13', hhmm)
    assert.equal(quickDates(now)[0], '2026-12-13', hhmm)
  }
})

test('yesterday and earlier months are past; future dates have every time', () => {
  const now = at('2026-12-12', '15:00')
  assert.equal(dateStatus('2026-12-11', now), 'past')
  assert.equal(dateStatus('2026-11-30', now), 'past')
  assert.equal(dateStatus('2025-12-31', now), 'past')
  assert.equal(avail('2026-12-13', now).length, 24)
  assert.equal(dateStatus('2027-06-01', now), 'ok')
})

test('midnight rollover: the selected evening becomes past, the new day opens', () => {
  const before = at('2026-12-31', '22:10')
  assert.deepEqual(avail('2026-12-31', before), ['22:30'])
  const after = at('2027-01-01', '00:01')
  assert.equal(after.date, '2027-01-01')
  assert.equal(dateStatus('2026-12-31', after), 'past')
  assert.equal(avail('2027-01-01', after).length, 24)
  const r = validateRequest({ ...valid, date: '2026-12-31', time: '22:30' }, after)
  assert.equal(r.ok, false)
  assert.match(r.errors.date, /passed/)
})

test('month-end, year-end and leap years', () => {
  assert.equal(addDays('2026-01-31', 1), '2026-02-01')
  assert.equal(addDays('2026-12-31', 1), '2027-01-01')
  assert.equal(addDays('2028-02-28', 1), '2028-02-29')
  assert.equal(addDays('2027-02-28', 1), '2027-03-01')
  assert.equal(isValidDate('2028-02-29'), true)
  assert.equal(isValidDate('2026-02-29'), false)
  assert.equal(isValidDate('2026-13-01'), false)
  assert.equal(isValidDate('2026-12-1'), false)
  assert.equal(quickDates(at('2026-12-29', '23:00'), 7).join(','), '2026-12-30,2026-12-31,2027-01-01,2027-01-02,2027-01-03,2027-01-04,2027-01-05')
  assert.equal(longDate('2028-02-29'), 'Tuesday, 29 February 2028')
})

test("the restaurant's day and time, whatever the visitor's zone", () => {
  // 20:00 UTC on 11 Dec is 1:30 AM on 12 Dec in India.
  assert.deepEqual(restaurantNow(new Date(Date.UTC(2026, 11, 11, 20, 0))), { date: '2026-12-12', minutes: 90 })
  // 18:29 UTC is 23:59 India; 18:30 UTC is midnight.
  assert.equal(restaurantNow(new Date(Date.UTC(2026, 11, 31, 18, 29))).date, '2026-12-31')
  assert.equal(restaurantNow(new Date(Date.UTC(2026, 11, 31, 18, 30))).date, '2027-01-01')
  // Formatting never shifts the calendar day.
  assert.equal(longDate('2027-01-01'), 'Friday, 1 January 2027')
})

test('policy values apply when the owner sets them', () => {
  const now = at('2026-12-12', '13:10')
  assert.equal(avail('2026-12-12', now, P({ minNoticeMinutes: 60 }))[0], '14:30')
  assert.equal(dateStatus('2027-01-11', now, P({ maxDaysAhead: 30 })), 'ok')
  assert.equal(dateStatus('2027-01-12', now, P({ maxDaysAhead: 30 })), 'beyond')
  assert.equal(dateStatus('2026-12-25', now, P({ closedDates: ['2026-12-25'] })), 'closed')
  assert.ok(!quickDates(now, 14, P({ closedDates: ['2026-12-14'] })).includes('2026-12-14'))
  assert.equal(parseGuests(13, P({ maxGuests: 12 })), NaN)
})

test('guests: whole numbers within limits only', () => {
  assert.equal(parseGuests(1), 1)
  assert.equal(parseGuests('4'), 4)
  assert.equal(parseGuests(50), 50)
  for (const bad of [0, -1, 2.5, '2.5', '', ' ', 'two', '1e1', 51, null, undefined, NaN, Infinity]) {
    assert.ok(Number.isNaN(parseGuests(bad)), String(bad))
  }
})

test('validation: missing, whitespace, manipulated and stale values', () => {
  const now = at('2026-12-12', '13:10')
  const empty = validateRequest({}, now)
  assert.deepEqual(Object.keys(empty.errors), ['date', 'time', 'guests', 'name'])
  const blank = validateRequest({ date: '2026-12-13', time: '19:00', guests: 2, name: '   \t ' }, now)
  assert.equal(blank.errors.name, 'Enter your name.')
  assert.match(validateRequest({ ...valid, date: '2026-12-13', time: '19:15' }, now).errors.time, /listed/)
  assert.match(validateRequest({ ...valid, date: '2026-12-13', time: '23:00' }, now).errors.time, /listed/)
  assert.match(validateRequest({ ...valid, date: '2026-12-13', time: '7:00 PM' }, now).errors.time, /listed/)
  assert.match(validateRequest({ ...valid, date: '2026-12-12', time: '12:00' }, now).errors.time, /passed/)
  assert.match(validateRequest({ ...valid, date: '2026-12-11', time: '19:00' }, now).errors.date, /passed/)
  assert.match(validateRequest({ ...valid, date: '12/13/2026', time: '19:00' }, now).errors.date, /calendar/)
  assert.ok(validateRequest({ ...valid, guests: 0, date: '2026-12-13', time: '19:00' }, now).errors.guests)
  assert.ok(validateRequest({ ...valid, name: 'R2D2', date: '2026-12-13', time: '19:00' }, now).errors.name)
  assert.ok(validateRequest({ ...valid, note: 'x'.repeat(301), date: '2026-12-13', time: '19:00' }, now).errors.note)
  // A time chosen at 13:10 is stale at 19:05.
  const chosen = { ...valid, date: '2026-12-12', time: '19:00' }
  assert.equal(validateRequest(chosen, now).ok, true)
  assert.equal(validateRequest(chosen, at('2026-12-12', '19:05')).ok, false)
})

test('a valid request is cleaned; Telugu and accented names are accepted', () => {
  const now = at('2026-12-12', '09:00')
  const r = validateRequest({ date: '2026-12-12', time: '20:00', guests: '12', name: '  Sai   Kumar ', note: ' Window\nseat ' }, now)
  assert.equal(r.ok, true)
  assert.deepEqual(r.value, { date: '2026-12-12', time: '20:00', guests: 12, name: 'Sai Kumar', note: 'Window seat' })
  assert.equal(validateRequest({ ...valid, name: 'శ్రీనివాస్', date: '2026-12-12', time: '20:00' }, now).ok, true)
  assert.equal(validateRequest({ ...valid, name: "Zoë O'Neil-Rao", date: '2026-12-12', time: '20:00' }, now).ok, true)
})

test('WhatsApp message and URL', () => {
  const text = requestMessage({ date: '2026-12-12', time: '20:00', guests: 4, name: 'Ravi & Co', note: 'Birthday #1' })
  assert.equal(
    text,
    'Table reservation request\n\nName: Ravi & Co\nDate: Saturday, 12 December 2026\nPreferred time: 8:00 PM\nGuests: 4\nNote: Birthday #1\n\nPlease confirm if a table is available.'
  )
  assert.ok(!/confirmed|booked|success/i.test(text.replace('Please confirm', '')))
  const url = whatsappUrl('+91 9010 111 454', text)
  assert.ok(url.startsWith('https://wa.me/919010111454?text='))
  assert.ok(url.includes('%0A') && url.includes('%26') && url.includes('%23'))
  assert.equal(decodeURIComponent(url.split('?text=')[1]), text)
  const noNote = requestMessage({ date: '2026-12-12', time: '11:00', guests: 1, name: 'A B', note: '' })
  assert.ok(!noNote.includes('Note:'))
  assert.ok(noNote.includes('Preferred time: 11:00 AM\nGuests: 1\n\nPlease confirm'))
})
