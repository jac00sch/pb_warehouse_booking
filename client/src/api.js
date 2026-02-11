const BASE = '/api';

export async function fetchBookings() {
  const res = await fetch(`${BASE}/bookings`);
  if (!res.ok) throw new Error('Failed to fetch bookings');
  return res.json();
}

export async function fetchBookingsByDate(date) {
  const res = await fetch(`${BASE}/bookings/${date}`);
  if (!res.ok) throw new Error('Failed to fetch bookings');
  return res.json();
}

export async function createBooking(booking) {
  const res = await fetch(`${BASE}/bookings`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(booking),
  });
  if (!res.ok) {
    const data = await res.json();
    throw new Error(data.error || 'Failed to create booking');
  }
  return res.json();
}

export async function cancelBooking(id) {
  const res = await fetch(`${BASE}/bookings/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error('Failed to cancel booking');
  return res.json();
}
