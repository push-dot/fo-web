import type { CalendarEvent } from '@push/api-client'

import { clockLabel } from '../../../shared/utils/format'
import { CALENDAR_EMPTY } from '../constants'
import { dayTitle, eventsOn, eventTone, isOwnEntry } from '../utils/calendar'
import CalendarEntryMenu from './calendar-entry-menu'

type Props = { day: Date; events: CalendarEvent[]; loaded: boolean; onEdit?: (event: CalendarEvent) => void; onRemove?: (event: CalendarEvent) => void }

const CalendarDayCard = ({ day, events, loaded, onEdit, onRemove }: Props) => {
  const onDay = eventsOn(events, day)
  return (
    <section className="card cal-day" aria-live="polite">
      <h2 className="b1 w7">{dayTitle(day)}</h2>
      {loaded && onDay.length === 0 ? <p className="b2 t3 cal-none">{CALENDAR_EMPTY}</p> : null}
      {onDay.map((event) => (
        <div key={event.id} className="cal-event">
          <i className={`cal-bar-tone ${eventTone(event.type)}`} />
          <span>
            <span className="b2 w7">{event.title}</span>
            <span className="c1 t3">{[clockLabel(event.startsAt), event.location].filter(Boolean).join(' · ')}</span>
          </span>
          {onEdit && onRemove && isOwnEntry(event) ? <CalendarEntryMenu title={event.title} onEdit={() => onEdit(event)} onRemove={() => onRemove(event)} /> : null}
        </div>
      ))}
    </section>
  )
}

export default CalendarDayCard
