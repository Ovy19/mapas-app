export function googleCalendarUrl({ title, date, description = '', duration = 60 }) {
  const start = new Date(date)
  // Si c'est une date sans heure (YYYY-MM-DD), on met 9h par défaut
  if (date.length === 10) start.setHours(9, 0, 0, 0)
  const end = new Date(start.getTime() + duration * 60000)

  const fmt = d => d.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z'

  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: title,
    dates: `${fmt(start)}/${fmt(end)}`,
    details: description,
  })

  return `https://calendar.google.com/calendar/render?${params}`
}

export function openCalendar(opts) {
  window.open(googleCalendarUrl(opts), '_blank')
}
