import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react'
import { CalendarDays, Minus, Phone, Plus } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { reservationContact, reservationPolicy } from '@/data/reservation'
import {
  NAME_MAX,
  NOTE_MAX,
  dayOfMonth,
  firstOpenDate,
  guestLimit,
  lastOpenDate,
  monthShort,
  quickDates,
  requestMessage,
  restaurantNow,
  shortDate,
  slotsFor,
  timeLabel,
  validateRequest,
  weekdayShort,
  whatsappUrl,
} from '@/lib/reservation'

const policy = reservationPolicy
const telHref = `tel:${reservationContact.phone.replace(/\s/g, '')}`
const FIELDS = ['date', 'time', 'guests', 'name', 'note']

/**
 * The restaurant's current day and minute. Checked every 30 seconds while
 * the form is on screen, and again whenever the page is shown or regains
 * focus, so times that pass while the form is open are withdrawn.
 */
function useRestaurantClock(ref) {
  const [now, setNow] = useState(() => restaurantNow())
  const tick = useCallback(() => {
    const next = restaurantNow()
    setNow((prev) => (prev.date === next.date && prev.minutes === next.minutes ? prev : next))
  }, [])
  useEffect(() => {
    let timer = 0
    const start = () => {
      if (!timer) timer = window.setInterval(tick, 30000)
    }
    const stop = () => {
      window.clearInterval(timer)
      timer = 0
    }
    const io = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) {
        tick()
        start()
      } else stop()
    })
    if (ref.current) io.observe(ref.current)
    const wake = () => {
      if (document.visibilityState === 'visible') tick()
    }
    document.addEventListener('visibilitychange', wake)
    window.addEventListener('focus', tick)
    window.addEventListener('pageshow', tick)
    return () => {
      stop()
      io.disconnect()
      document.removeEventListener('visibilitychange', wake)
      window.removeEventListener('focus', tick)
      window.removeEventListener('pageshow', tick)
    }
  }, [ref, tick])
  return [now, tick]
}

export function ReservationForm() {
  const formRef = useRef(null)
  const [now] = useRestaurantClock(formRef)
  const uid = useId()
  const id = (name) => `${uid}-${name}`

  const firstDate = firstOpenDate(now, policy)
  const [date, setDate] = useState(firstDate || '')
  const [time, setTime] = useState('')
  const [guests, setGuests] = useState(2)
  const [name, setName] = useState('')
  const [note, setNote] = useState('')
  const [errors, setErrors] = useState({})
  const [notice, setNotice] = useState('')
  const [ready, setReady] = useState(null)
  const [copied, setCopied] = useState(false)
  const lock = useRef(0)
  const otherRef = useRef(null)
  const groupRefs = useRef({})

  const dates = useMemo(() => quickDates(now, 7, policy), [now])
  const slots = useMemo(() => (date ? slotsFor(date, now, policy) : []), [date, now])
  const limit = guestLimit(policy)
  const lastDate = lastOpenDate(now, policy)

  // The clock moved on: withdraw a day or time that is no longer open.
  useEffect(() => {
    const check = validateRequest({ date, time: time || '00:00', guests: 1, name: 'ok' }, now, policy)
    if (date && check.errors.date) {
      const next = firstOpenDate(now, policy)
      setNotice(
        next
          ? `Times on ${shortDate(date)} are no longer available. Showing ${shortDate(next)}.`
          : 'No dates are open for requests right now. Please call the restaurant.'
      )
      setDate(next || '')
      setTime('')
      return
    }
    if (time && check.errors.time) {
      setNotice(`${timeLabel(time)} is no longer available. Choose another time.`)
      setTime('')
    }
  }, [now, date, time])

  const clearError = (field) => setErrors((e) => (e[field] ? { ...e, [field]: undefined } : e))

  const pickDate = (iso) => {
    setDate(iso)
    setNotice('')
    clearError('date')
    setReady(null)
    // A time that does not exist or has passed on the new day is dropped.
    if (time && !slotsFor(iso, now, policy).some((s) => s.time === time && s.available)) {
      setNotice(`${timeLabel(time)} is not available on ${shortDate(iso)}. Choose another time.`)
      setTime('')
    }
  }

  const pickTime = (t) => {
    setTime(t)
    setNotice('')
    clearError('time')
    setReady(null)
  }

  const changeGuests = (delta) => {
    setGuests((g) => Math.min(limit, Math.max(policy.minGuests, g + delta)))
    clearError('guests')
    setReady(null)
  }

  const openOtherDate = () => {
    const input = otherRef.current
    if (!input) return
    try {
      input.showPicker()
    } catch {
      input.focus()
    }
  }

  function onSubmit(event) {
    event.preventDefault()
    if (Date.now() - lock.current < 2000) return
    // The final check uses the time now, not the time the form was drawn.
    const result = validateRequest({ date, time, guests, name, note }, restaurantNow(), policy)
    if (!result.ok) {
      setErrors(result.errors)
      setReady(null)
      const first = FIELDS.find((f) => result.errors[f])
      const target =
        first === 'name' || first === 'note'
          ? document.getElementById(id(first))
          : groupRefs.current[first]
      target?.focus()
      return
    }
    lock.current = Date.now()
    setErrors({})
    const text = requestMessage(result.value)
    const url = whatsappUrl(reservationContact.whatsapp, text)
    setReady({ url, text })
    setCopied(false)
    window.open(url, '_blank', 'noopener,noreferrer')
  }

  async function copyRequest() {
    if (!ready) return
    try {
      await navigator.clipboard.writeText(ready.text)
      setCopied(true)
    } catch {
      const area = document.getElementById(id('copy'))
      area?.select()
      setCopied(false)
    }
  }

  // Only times that can still be requested are offered; passed times are
  // summarised in one line instead of a wall of struck-out buttons.
  const open = slots.filter((s) => s.available)
  const passedCount = slots.length - open.length
  const lunch = open.filter((s) => s.period === 'lunch')
  const dinner = open.filter((s) => s.period === 'dinner')
  const otherSelected = date && !dates.includes(date)
  const summary = [date ? shortDate(date) : null, time ? timeLabel(time) : null, `${guests} ${guests === 1 ? 'guest' : 'guests'}`]
    .filter(Boolean)
    .join(' · ')
  const describedBy = (field, extra) => [errors[field] ? id(`${field}-error`) : null, extra].filter(Boolean).join(' ') || undefined

  return (
    <form
      ref={formRef}
      id="reserve"
      noValidate
      onSubmit={onSubmit}
      aria-labelledby={id('title')}
      className="reserve glass-panel @container relative flex flex-col rounded-[2rem] p-5 sm:p-7 md:p-8"
    >
      <div className="eyebrow text-saffron">Reserve a table</div>
      <h3 id={id('title')} className="mt-3 text-2xl font-extrabold tracking-tight text-cream md:text-3xl">
        Request your table.
      </h3>
      <p className="mt-2 text-sm leading-relaxed text-cream/70">
        Pick a day and a preferred time. The restaurant confirms every request
        personally on WhatsApp.
      </p>

      <p role="status" aria-live="polite" className="reserve-notice mt-4 empty:hidden">
        {notice}
      </p>

      {/* Date */}
      <fieldset
        ref={(el) => (groupRefs.current.date = el)}
        tabIndex={-1}
        aria-describedby={describedBy('date')}
        className="mt-6 min-w-0 outline-none"
      >
        <legend className="reserve-label">Date</legend>
        {firstDate && firstDate !== now.date ? (
          <p className="mt-2 text-xs text-cream/60">No more times today. The earliest is {shortDate(firstDate)}.</p>
        ) : null}
        {dates.length ? (
          <div className="mt-3 grid grid-cols-3 gap-2 @min-[17rem]:grid-cols-4">
            {dates.map((iso) => (
              <label key={iso} className="reserve-choice">
                <input
                  type="radio"
                  name="date"
                  value={iso}
                  checked={date === iso}
                  onChange={() => pickDate(iso)}
                  className="peer sr-only"
                  aria-label={`${iso === now.date ? 'Today, ' : ''}${shortDate(iso)}`}
                />
                <span className="reserve-day">
                  <span className="text-[10px] font-semibold uppercase tracking-[0.14em] opacity-75">
                    {iso === now.date ? 'Today' : weekdayShort(iso)}
                  </span>
                  <span className="text-lg font-bold leading-none">{dayOfMonth(iso)}</span>
                  <span className="text-[10px] opacity-60">{monthShort(iso)}</span>
                </span>
              </label>
            ))}
            <label className="reserve-choice relative">
              <input
                ref={otherRef}
                id={id('other-date')}
                type="date"
                min={firstDate || undefined}
                max={lastDate || undefined}
                value={otherSelected ? date : ''}
                onChange={(e) => {
                  const iso = e.target.value
                  if (!iso) return
                  const ok = !validateRequest({ date: iso, time: '', guests: 1, name: 'ok' }, now, policy).errors.date
                  if (ok) pickDate(iso)
                  else {
                    setErrors((er) => ({ ...er, date: validateRequest({ date: iso }, now, policy).errors.date }))
                  }
                }}
                onClick={openOtherDate}
                aria-label="Choose another date"
                className="peer absolute inset-0 h-full w-full cursor-pointer opacity-0"
              />
              <span className={`reserve-day ${otherSelected ? 'is-on' : ''}`} aria-hidden>
                <CalendarDays size={16} className="text-saffron" />
                <span className="text-[11px] font-semibold leading-tight">
                  {otherSelected ? shortDate(date) : 'More dates'}
                </span>
              </span>
            </label>
          </div>
        ) : (
          <p className="mt-3 text-sm text-cream/75">
            No dates are open for requests right now. Please call{' '}
            <a className="text-saffron underline" href={telHref}>{reservationContact.phoneDisplay}</a>.
          </p>
        )}
        {errors.date ? <p id={id('date-error')} className="reserve-error">{errors.date}</p> : null}
      </fieldset>

      {/* Preferred time */}
      <fieldset
        ref={(el) => (groupRefs.current.time = el)}
        tabIndex={-1}
        aria-describedby={describedBy('time', id('time-hint'))}
        className="mt-6 min-w-0 outline-none"
      >
        <legend className="reserve-label">Preferred time</legend>
        <p id={id('time-hint')} className="mt-1 text-xs text-cream/55">
          Open every day, {timeLabel(policy.opens)} to {timeLabel(policy.closes)}.
        </p>
        {date ? (
          <>
            {passedCount ? (
              <p className="mt-2 text-xs text-cream/55">
                Times before {open[0]?.label} have passed for {date === now.date ? 'today' : shortDate(date)}.
              </p>
            ) : null}
            {[
              ['Lunch', lunch],
              ['Dinner', dinner],
            ].map(([label, group]) =>
              group.length ? (
                <div key={label} role="group" aria-label={label} className="mt-4">
                  <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-cream/50">{label}</div>
                  <div className="mt-2 grid grid-cols-2 gap-2 @min-[15rem]:grid-cols-3 @min-[22rem]:grid-cols-4">
                    {group.map((s) => (
                      <label key={s.time} className="reserve-choice">
                        <input
                          type="radio"
                          name="time"
                          value={s.time}
                          checked={time === s.time}
                          onChange={() => pickTime(s.time)}
                          className="peer sr-only"
                        />
                        <span className="reserve-slot">{s.label}</span>
                      </label>
                    ))}
                  </div>
                </div>
              ) : null
            )}
          </>
        ) : (
          <p className="mt-3 text-sm text-cream/60">Choose a date to see the times.</p>
        )}
        {errors.time ? <p id={id('time-error')} className="reserve-error">{errors.time}</p> : null}
      </fieldset>

      {/* Guests */}
      <div
        ref={(el) => (groupRefs.current.guests = el)}
        tabIndex={-1}
        role="group"
        aria-labelledby={id('guests-label')}
        aria-describedby={describedBy('guests')}
        className="mt-6 outline-none"
      >
        <div className="flex items-center justify-between gap-4">
          <span id={id('guests-label')} className="reserve-label">Guests</span>
          <div className="reserve-stepper">
            <button
              type="button"
              onClick={() => changeGuests(-1)}
              disabled={guests <= policy.minGuests}
              aria-label="Fewer guests"
            >
              <Minus size={16} />
            </button>
            <output aria-live="polite" aria-label={`${guests} ${guests === 1 ? 'guest' : 'guests'}`}>
              {guests}
            </output>
            <button
              type="button"
              onClick={() => changeGuests(1)}
              disabled={guests >= limit}
              aria-label="More guests"
            >
              <Plus size={16} />
            </button>
          </div>
        </div>
        {guests >= policy.largeGroupFrom ? (
          <p className="mt-2 text-xs leading-relaxed text-cream/65">
            {guests >= limit ? `For more than ${limit} guests` : `For ${policy.largeGroupFrom} or more guests`}, a call helps
            us plan your table:{' '}
            <a className="text-saffron underline underline-offset-2" href={telHref}>
              {reservationContact.phoneDisplay}
            </a>
          </p>
        ) : null}
        {errors.guests ? <p id={id('guests-error')} className="reserve-error">{errors.guests}</p> : null}
      </div>

      {/* Name and note */}
      <div className="mt-6 grid gap-4">
        <label htmlFor={id('name')} className="flex flex-col gap-2">
          <span className="reserve-label">Your name</span>
          <input
            id={id('name')}
            name="name"
            type="text"
            autoComplete="name"
            enterKeyHint="done"
            maxLength={NAME_MAX}
            value={name}
            onChange={(e) => {
              setName(e.target.value)
              clearError('name')
              setReady(null)
            }}
            aria-invalid={errors.name ? true : undefined}
            aria-describedby={describedBy('name')}
            className="reserve-input"
          />
          {errors.name ? <span id={id('name-error')} className="reserve-error">{errors.name}</span> : null}
        </label>
        <label htmlFor={id('note')} className="flex flex-col gap-2">
          <span className="reserve-label">
            Note <span className="normal-case tracking-normal text-cream/40">(optional)</span>
          </span>
          <textarea
            id={id('note')}
            name="note"
            rows={2}
            maxLength={NOTE_MAX}
            value={note}
            onChange={(e) => {
              setNote(e.target.value)
              clearError('note')
              setReady(null)
            }}
            placeholder="Birthday, high chair, seating preference…"
            aria-invalid={errors.note ? true : undefined}
            aria-describedby={describedBy('note')}
            className="reserve-input resize-none"
          />
          {errors.note ? <span id={id('note-error')} className="reserve-error">{errors.note}</span> : null}
        </label>
      </div>

      {/* Summary and action */}
      <div className="mt-7 border-t border-white/10 pt-5">
        <p className="text-sm font-semibold text-[#f0c060]" aria-live="polite">
          {summary}
        </p>
        {ready ? (
          <div role="status" className="mt-4 rounded-2xl border border-saffron/35 bg-saffron/10 p-4 text-sm text-cream">
            <p className="font-semibold">Send your request in WhatsApp.</p>
            <p className="mt-1 text-cream/75">
              Your message is written and waiting: tap send in WhatsApp. Your
              table is confirmed only when the restaurant replies. If WhatsApp
              did not open, use the button below.
            </p>
            <div className="mt-3 grid gap-2 min-[420px]:grid-cols-2">
              <Button asChild variant="gold" size="md">
                <a href={ready.url} target="_blank" rel="noopener noreferrer">Open WhatsApp</a>
              </Button>
              <Button type="button" variant="ghost" size="md" onClick={copyRequest}>
                {copied ? 'Copied' : 'Copy request'}
              </Button>
            </div>
            <textarea
              id={id('copy')}
              readOnly
              value={ready.text}
              aria-label="Your reservation request"
              rows={3}
              className="reserve-input mt-3 w-full resize-none text-xs"
            />
            <p className="mt-2 text-xs text-cream/60">
              No WhatsApp? Call{' '}
              <a className="text-saffron underline underline-offset-2" href={telHref}>
                {reservationContact.phoneDisplay}
              </a>{' '}
              with the details above.
            </p>
          </div>
        ) : (
          <>
            <Button type="submit" variant="gold" size="lg" className="mt-4 w-full">
              Request on WhatsApp
            </Button>
            <p className="mt-3 flex items-center justify-center gap-2 text-xs text-cream/55">
              <Phone size={12} aria-hidden /> Prefer to call?{' '}
              <a className="text-saffron underline underline-offset-2" href={telHref}>
                {reservationContact.phoneDisplay}
              </a>
            </p>
          </>
        )}
      </div>
    </form>
  )
}
