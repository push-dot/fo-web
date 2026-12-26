import type { CalendarEvent } from '@push/api-client'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'

import { calendarUpdate } from '../api/hooks'
import { calendarCreate } from '../api/fetchers'
import Dialog from '@web/ui/dialog'
import Icon from '@web/ui/icon'
import { CALENDAR_COPY, EVENT_KINDS } from '../constants'
import { staleEntry } from '../utils/calendar-failure'
import { dateInput, dayChip, localStart, timeChip, timeInput } from '../utils/calendar'
import { useSingleFlight } from '@web/core/utils/use-single-flight'
import { unanswered } from '@web/core/utils/server-reason'

const HOUR_MS = 3_600_000

type Props = { day: Date; entry?: CalendarEvent; onClose: () => void; onSaved: (day: Date) => void; onFailed: (error: unknown) => void }

const CalendarAddDialog = ({ day, entry, onClose, onSaved, onFailed }: Props) => {
  const queryClient = useQueryClient()
  const [first] = useState(() => (entry ? { date: dateInput(new Date(entry.startsAt)), time: timeInput(new Date(entry.startsAt)), title: entry.title } : { date: dateInput(day), time: CALENDAR_COPY.defaultTime, title: '' }))
  const [date, setDate] = useState(first.date)
  const [time, setTime] = useState<string>(first.time)
  const [title, setTitle] = useState<string>(first.title)
  const [type, setType] = useState<CalendarEvent['type']>('INTERVIEW')
  const start = localStart(date, time)
  const create = () =>
    calendarCreate({
      type,
      title: title.trim(),
      startsAt: start.toISOString(),
      endsAt: new Date(start.getTime() + HOUR_MS).toISOString(),
      timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
    })
  const update = (current: CalendarEvent) => {
    const moved = date !== first.date || time !== first.time
    const length = Date.parse(current.endsAt) - Date.parse(current.startsAt)
    return calendarUpdate(current.id, {
      expectedRevision: current.revision,
      title: title.trim(),
      ...(moved ? { startsAt: start.toISOString(), endsAt: new Date(start.getTime() + length).toISOString() } : {}),
    })
  }
  const add = useMutation({
    mutationFn: () => (entry ? update(entry) : create()),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['calendar'] })
      onSaved(start)
    },
    onError: async (error) => {
      if (unanswered(error)) void queryClient.invalidateQueries({ queryKey: ['calendar'] })
      if (entry && staleEntry(error)) await queryClient.invalidateQueries({ queryKey: ['calendar'] })
      onFailed(error)
    },
  })
  const addOnce = useSingleFlight<void>(add.mutate)
  const ready = title.trim().length > 0 && date.length > 0 && time.length > 0 && !add.isPending
  const heading = entry ? CALENDAR_COPY.editTitle : CALENDAR_COPY.dialogTitle
  return (
    <Dialog label={heading} onClose={onClose} className="cal-add">
      <div className="cal-add-head">
        <h2 className="h2">{heading}</h2>
        <button type="button" className="hbtn cal-close" aria-label={CALENDAR_COPY.close} onClick={onClose}>
          <Icon name="close" size={20} />
        </button>
      </div>
      <form
        className="cal-add-form"
        onSubmit={(event) => {
          event.preventDefault()
          if (ready) addOnce()
        }}
      >
        <div className="cal-add-when">
          <label className="cal-field">
            <Icon name="calendar" size={20} className="t3" />
            <span className="num">{date ? dayChip(new Date(`${date}T00:00:00`)) : ''}</span>
            <input type="date" aria-label={CALENDAR_COPY.dateLabel} required value={date} onChange={(event) => setDate(event.target.value)} />
          </label>
          <label className="cal-field">
            <Icon name="clock" size={20} className="t3" />
            <span className="num">{time ? timeChip(time) : ''}</span>
            <input type="time" aria-label={CALENDAR_COPY.timeLabel} required value={time} onChange={(event) => setTime(event.target.value)} />
          </label>
        </div>
        <input
          aria-label={CALENDAR_COPY.titleLabel}
          placeholder={CALENDAR_COPY.titleLabel}
          maxLength={300}
          value={title}
          onChange={(event) => setTitle(event.target.value)}
        />
        {entry ? null : (
          <div className="cal-kinds" role="group" aria-label={CALENDAR_COPY.kindLabel}>
            {EVENT_KINDS.map((kind) => (
              <button key={kind.key} type="button" className="chip" aria-pressed={type === kind.key} onClick={() => setType(kind.key)}>
                <i className={`cal-dot ${kind.tone}`} />
                {kind.label}
              </button>
            ))}
          </div>
        )}
        <button type="submit" className="btn pri block" disabled={!ready}>
          {entry ? CALENDAR_COPY.save : CALENDAR_COPY.submit}
        </button>
      </form>
    </Dialog>
  )
}

export default CalendarAddDialog
