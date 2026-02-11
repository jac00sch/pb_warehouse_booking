const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = process.env.PORT || 3001;

// JSON file storage
const dataDir = process.env.DATA_DIR || path.join(__dirname, 'data');
const dbFile = path.join(dataDir, 'bookings.json');

if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

function readBookings() {
  if (!fs.existsSync(dbFile)) return [];
  const raw = fs.readFileSync(dbFile, 'utf-8');
  try {
    return JSON.parse(raw);
  } catch {
    return [];
  }
}

function writeBookings(bookings) {
  fs.writeFileSync(dbFile, JSON.stringify(bookings, null, 2), 'utf-8');
}

function timeToMinutes(time) {
  const [h, m] = time.split(':').map(Number);
  return h * 60 + m;
}

// Middleware
app.use(cors());
app.use(express.json());

// Serve static frontend in production
const clientDist = path.join(__dirname, '..', 'client', 'dist');
app.use(express.static(clientDist));

// API Routes

// GET /api/bookings
app.get('/api/bookings', (req, res) => {
  const bookings = readBookings().sort((a, b) =>
    a.date.localeCompare(b.date) || a.startTime.localeCompare(b.startTime)
  );
  res.json(bookings);
});

// GET /api/bookings/:date
app.get('/api/bookings/:date', (req, res) => {
  const bookings = readBookings()
    .filter((b) => b.date === req.params.date)
    .sort((a, b) => a.startTime.localeCompare(b.startTime));
  res.json(bookings);
});

// POST /api/bookings
app.post('/api/bookings', (req, res) => {
  const { id, date, startTime, duration, supplier, numberOfBoxes } = req.body;

  if (!id || !date || !startTime || !duration || !supplier || !numberOfBoxes) {
    return res.status(400).json({ error: 'All fields are required' });
  }

  const bookings = readBookings();

  // Validate no overlap
  const sameDateBookings = bookings.filter((b) => b.date === date);
  const newStart = timeToMinutes(startTime);
  const newEnd = newStart + parseInt(duration);

  for (const booking of sameDateBookings) {
    const existStart = timeToMinutes(booking.startTime);
    const existEnd = existStart + booking.duration;
    if (newStart < existEnd && newEnd > existStart) {
      return res.status(409).json({ error: 'Time slot overlaps with an existing booking' });
    }
  }

  const createdAt = new Date().toISOString();
  const newBooking = {
    id,
    date,
    startTime,
    duration: parseInt(duration),
    supplier: supplier.trim(),
    numberOfBoxes: parseInt(numberOfBoxes),
    createdAt,
  };

  bookings.push(newBooking);
  writeBookings(bookings);

  res.status(201).json(newBooking);
});

// DELETE /api/bookings/:id
app.delete('/api/bookings/:id', (req, res) => {
  const bookings = readBookings();
  const idx = bookings.findIndex((b) => b.id === req.params.id);
  if (idx === -1) {
    return res.status(404).json({ error: 'Booking not found' });
  }
  bookings.splice(idx, 1);
  writeBookings(bookings);
  res.json({ success: true });
});

// SPA fallback
app.get('*', (req, res) => {
  res.sendFile(path.join(clientDist, 'index.html'));
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Server running on port ${PORT}`);
});
