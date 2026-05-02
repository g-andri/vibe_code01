import ICAL from 'ical.js'

export interface ParsedCalendarEvent {
  uid:         string
  summary:     string
  description: string
  dtstart:     Date
  dtend:       Date
  rrule?:      string
  location?:   string
}

export async function downloadAndParseICal(url: string): Promise<ParsedCalendarEvent[]> {
  const response = await fetch(url)
  if (!response.ok) throw new Error(`Failed to fetch iCal: ${response.statusText}`)
  const text = await response.text()
  return parseICal(text)
}

export function parseICal(text: string): ParsedCalendarEvent[] {
  const jcal = ICAL.parse(text)
  const comp  = new ICAL.Component(jcal)
  const vevents = comp.getAllSubcomponents('vevent')

  return vevents.map((vevent): ParsedCalendarEvent => {
    const event  = new ICAL.Event(vevent)
    const rruleProp = vevent.getFirstProperty('rrule')
    return {
      uid:         event.uid,
      summary:     event.summary || 'Untitled event',
      description: event.description || '',
      dtstart:     event.startDate.toJSDate(),
      dtend:       event.endDate.toJSDate(),
      rrule:       rruleProp ? rruleProp.toICALString() : undefined,
      location:    event.location || undefined,
    }
  })
}
