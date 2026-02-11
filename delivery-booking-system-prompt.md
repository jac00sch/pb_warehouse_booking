# Warehouse Delivery Booking System

## Overview
Build a React artifact for a **Warehouse Delivery Booking System** that allows suppliers to book delivery time slots at a warehouse. The system should use persistent storage (`window.storage`) to save and retrieve bookings across sessions.

## Branding
- Display the **Performance Brands** logo at the top of the page (use the existing base64-encoded PNG logo from the company)
- Use a clean, professional design with a blue (`blue-600`) accent color scheme
- Include a `Package` icon next to the title
- Subtitle: "Book your delivery slot - Weekdays 9:00 AM - 4:00 PM"

## Layout
Two-column layout on large screens (`lg:grid-cols-2`), single column on mobile:
- **Left column**: Booking form + selected date's schedule
- **Right column**: Upcoming deliveries list
- **Below both columns**: Info box with booking guidelines

## Booking Form Fields (in order)

1. **Supplier Name** — text input
2. **Number of Boxes** — numeric input (min 1)
3. **Time Allocation** — auto-calculated read-only field based on box count:
   - 0–500 boxes → 30 minutes
   - 501–1000 boxes → 1 hour
   - 1001–1500 boxes → 1.5 hours
   - 1500+ boxes → 2 hours
4. **Delivery Date** — date picker (minimum date = today)
5. **Available Time Slots** — grid of clickable buttons (3 columns), only shown when a valid date is selected. Highlight selected slot in blue.
6. **Confirm Booking** button — disabled until all fields are filled and date is valid

## Business Rules

### Operating Hours
- Weekdays only: **9:00 AM – 4:00 PM**
- Time slots in **15-minute increments**

### Blocked Periods
- **Tea break**: 10:00 AM – 10:30 AM (no slots available)
- **Lunch break**: 1:00 PM – 1:45 PM (no slots available)

### Date Restrictions
- No bookings on **weekends** (Saturday/Sunday)
- No bookings on **South African public holidays for 2026**:
  - Jan 1 (New Year's Day)
  - Mar 21 (Human Rights Day)
  - Apr 3 (Good Friday)
  - Apr 6 (Family Day)
  - Apr 27 (Freedom Day)
  - May 1 (Workers' Day)
  - Jun 16 (Youth Day)
  - Aug 9 (National Women's Day)
  - Sep 24 (Heritage Day)
  - Dec 16 (Day of Reconciliation)
  - Dec 25 (Christmas Day)
  - Dec 26 (Day of Goodwill)

### Slot Availability
- A slot is only shown if the full time allocation fits within operating hours without overlapping breaks or existing bookings
- When the number of boxes changes (and thus time allocation changes), reset the selected slot
- Overlap detection: a new booking's time range must not overlap with any existing booking on the same date

## Persistent Storage

Use `window.storage` API with key prefix `booking:`:
- **Load on mount**: `window.storage.list('booking:')` then `window.storage.get(key)` for each
- **Save booking**: `window.storage.set('booking:{id}', JSON.stringify(booking))`
- **Cancel booking**: `window.storage.delete('booking:{id}')`

### Booking Data Shape
```json
{
  "id": "timestamp-string",
  "date": "YYYY-MM-DD",
  "startTime": "HH:MM",
  "duration": "30|60|90|120",
  "supplier": "string",
  "numberOfBoxes": "string",
  "createdAt": "ISO-8601"
}
```

## UI Sections

### Success Message
Show a green banner with checkmark icon for 3 seconds after successful booking: "Booking confirmed successfully!"

### Selected Date's Schedule
Below the form, when a date is selected and has bookings, show a list of that day's bookings sorted by start time. Each entry shows: supplier name, time range, duration, and box count.

### Upcoming Deliveries (Right Panel)
- Show up to **10** upcoming bookings (date ≥ today), sorted by date then time
- Each card shows: supplier name, formatted date (e.g., "Mon, 10 Feb 2026" in `en-ZA` locale), time range with duration, and box count
- Include a red **X** button to cancel each booking (with `window.confirm` prompt)

### Info Box
Blue info banner at the bottom listing all booking guidelines including operating hours, break times, holiday restrictions, and the box-to-time-allocation mapping.

## Technical Notes
- Use **Tailwind CSS** utility classes for all styling
- Use **lucide-react** icons: `Calendar`, `Clock`, `Package`, `AlertCircle`, `CheckCircle`, `X`
- Show a loading state while bookings are being fetched from storage
- Date formatting should use `en-ZA` locale
- All validation should prevent invalid bookings (disabled button + inline error messages)
