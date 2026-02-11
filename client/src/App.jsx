import { useState, useEffect, useCallback } from 'react';
import { Calendar, Clock, Package, AlertCircle, CheckCircle, X, Loader2 } from 'lucide-react';
import {
  getDurationForBoxes,
  formatDuration,
  isValidBookingDate,
  isWeekend,
  isHoliday,
  getAvailableSlots,
  getTodayStr,
  formatDateLocale,
  formatTime12,
  minutesToTime,
  timeToMinutes,
} from './businessRules';
import { fetchBookings, createBooking, cancelBooking } from './api';

const PB_LOGO = '/pb-logo.png';

export default function App() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [successMsg, setSuccessMsg] = useState(false);
  const [error, setError] = useState('');

  // Form state
  const [supplier, setSupplier] = useState('');
  const [boxes, setBoxes] = useState('');
  const [date, setDate] = useState('');
  const [selectedSlot, setSelectedSlot] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const duration = getDurationForBoxes(boxes);

  // Load bookings
  const loadBookings = useCallback(async () => {
    try {
      const data = await fetchBookings();
      setBookings(data);
    } catch {
      setError('Failed to load bookings');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadBookings();
  }, [loadBookings]);

  // Reset slot when boxes change
  useEffect(() => {
    setSelectedSlot('');
  }, [boxes]);

  // Bookings for selected date
  const dateBookings = bookings.filter((b) => b.date === date).sort((a, b) => a.startTime.localeCompare(b.startTime));

  // Available slots
  const availableSlots = date && isValidBookingDate(date) && duration > 0 ? getAvailableSlots(duration, dateBookings) : [];

  // Upcoming bookings (date >= today, max 10)
  const today = getTodayStr();
  const upcoming = bookings
    .filter((b) => b.date >= today)
    .sort((a, b) => a.date.localeCompare(b.date) || a.startTime.localeCompare(b.startTime))
    .slice(0, 10);

  // Date validation message
  const dateMessage = (() => {
    if (!date) return '';
    if (isWeekend(date)) return 'No bookings on weekends';
    if (isHoliday(date)) return 'This date is a South African public holiday';
    const d = new Date(date + 'T00:00:00');
    const t = new Date();
    t.setHours(0, 0, 0, 0);
    if (d < t) return 'Cannot book dates in the past';
    return '';
  })();

  // Can submit?
  const canSubmit = supplier.trim() && parseInt(boxes) > 0 && isValidBookingDate(date) && selectedSlot && !submitting;

  async function handleSubmit(e) {
    e.preventDefault();
    if (!canSubmit) return;

    setSubmitting(true);
    setError('');

    try {
      const booking = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        date,
        startTime: selectedSlot,
        duration,
        supplier: supplier.trim(),
        numberOfBoxes: parseInt(boxes),
      };
      await createBooking(booking);
      setSuccessMsg(true);
      setTimeout(() => setSuccessMsg(false), 3000);

      // Reset form
      setSupplier('');
      setBoxes('');
      setDate('');
      setSelectedSlot('');

      await loadBookings();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleCancel(id) {
    if (!window.confirm('Are you sure you want to cancel this booking?')) return;
    try {
      await cancelBooking(id);
      await loadBookings();
    } catch {
      setError('Failed to cancel booking');
    }
  }

  function endTime(startTime, dur) {
    const end = timeToMinutes(startTime) + dur;
    return minutesToTime(end);
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
        <span className="ml-2 text-gray-600">Loading bookings...</span>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-6 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="text-center mb-8">
        <div className="flex items-center justify-center gap-3 mb-2">
          <img src={PB_LOGO} alt="Performance Brands" className="h-12" onError={(e) => (e.target.style.display = 'none')} />
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 flex items-center justify-center gap-2">
          <Package className="w-7 h-7 text-blue-600" />
          Warehouse Delivery Booking
        </h1>
        <p className="text-gray-500 mt-1">Book your delivery slot &mdash; Weekdays 9:00 AM - 4:00 PM</p>
      </div>

      {/* Success banner */}
      {successMsg && (
        <div className="mb-6 flex items-center gap-2 bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-lg">
          <CheckCircle className="w-5 h-5 flex-shrink-0" />
          Booking confirmed successfully!
        </div>
      )}

      {/* Error banner */}
      {error && (
        <div className="mb-6 flex items-center gap-2 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
          <AlertCircle className="w-5 h-5 flex-shrink-0" />
          {error}
          <button onClick={() => setError('')} className="ml-auto">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Main grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left column: Form + Schedule */}
        <div className="space-y-6">
          <form onSubmit={handleSubmit} className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 space-y-5">
            <h2 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
              <Calendar className="w-5 h-5 text-blue-600" />
              New Booking
            </h2>

            {/* Supplier */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Supplier Name</label>
              <input
                type="text"
                value={supplier}
                onChange={(e) => setSupplier(e.target.value)}
                placeholder="Enter supplier name"
                className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
              />
            </div>

            {/* Boxes */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Number of Boxes</label>
              <input
                type="number"
                min="1"
                value={boxes}
                onChange={(e) => setBoxes(e.target.value)}
                placeholder="Enter number of boxes"
                className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
              />
            </div>

            {/* Time allocation */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Time Allocation</label>
              <div className="flex items-center gap-2 bg-gray-50 border border-gray-200 rounded-lg px-3 py-2 text-gray-600">
                <Clock className="w-4 h-4 text-blue-600" />
                {duration > 0 ? formatDuration(duration) : 'Enter box count to calculate'}
              </div>
            </div>

            {/* Date */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Delivery Date</label>
              <input
                type="date"
                value={date}
                min={today}
                onChange={(e) => {
                  setDate(e.target.value);
                  setSelectedSlot('');
                }}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
              />
              {dateMessage && (
                <p className="mt-1 text-sm text-red-600 flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5" />
                  {dateMessage}
                </p>
              )}
            </div>

            {/* Time slots */}
            {date && isValidBookingDate(date) && duration > 0 && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Available Time Slots</label>
                {availableSlots.length === 0 ? (
                  <p className="text-sm text-gray-500">No available slots for this date and duration.</p>
                ) : (
                  <div className="grid grid-cols-3 gap-2">
                    {availableSlots.map((slot) => (
                      <button
                        key={slot}
                        type="button"
                        onClick={() => setSelectedSlot(slot)}
                        className={`text-sm py-2 px-1 rounded-lg border transition-colors ${
                          selectedSlot === slot
                            ? 'bg-blue-600 text-white border-blue-600'
                            : 'bg-white text-gray-700 border-gray-300 hover:border-blue-400 hover:bg-blue-50'
                        }`}
                      >
                        {formatTime12(slot)}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Submit */}
            <button
              type="submit"
              disabled={!canSubmit}
              className="w-full bg-blue-600 text-white font-medium py-2.5 rounded-lg hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors"
            >
              {submitting ? 'Booking...' : 'Confirm Booking'}
            </button>
          </form>

          {/* Selected date schedule */}
          {date && dateBookings.length > 0 && (
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
              <h3 className="text-md font-semibold text-gray-900 mb-3">
                Schedule for {formatDateLocale(date)}
              </h3>
              <div className="space-y-2">
                {dateBookings.map((b) => (
                  <div key={b.id} className="flex items-center justify-between bg-gray-50 rounded-lg px-4 py-2 text-sm">
                    <div>
                      <span className="font-medium text-gray-900">{b.supplier}</span>
                      <span className="text-gray-500 ml-2">
                        {formatTime12(b.startTime)} &ndash; {formatTime12(endTime(b.startTime, b.duration))}
                      </span>
                    </div>
                    <div className="text-gray-500 text-xs">
                      {formatDuration(b.duration)} &middot; {b.numberOfBoxes} boxes
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right column: Upcoming deliveries */}
        <div>
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
              <Clock className="w-5 h-5 text-blue-600" />
              Upcoming Deliveries
            </h2>
            {upcoming.length === 0 ? (
              <p className="text-gray-500 text-sm">No upcoming deliveries.</p>
            ) : (
              <div className="space-y-3">
                {upcoming.map((b) => (
                  <div key={b.id} className="border border-gray-200 rounded-lg p-4 relative group">
                    <button
                      onClick={() => handleCancel(b.id)}
                      className="absolute top-2 right-2 text-red-400 hover:text-red-600 opacity-0 group-hover:opacity-100 transition-opacity"
                      title="Cancel booking"
                    >
                      <X className="w-5 h-5" />
                    </button>
                    <p className="font-medium text-gray-900">{b.supplier}</p>
                    <p className="text-sm text-gray-500 mt-1">{formatDateLocale(b.date)}</p>
                    <p className="text-sm text-gray-600 mt-1">
                      {formatTime12(b.startTime)} &ndash; {formatTime12(endTime(b.startTime, b.duration))}
                      <span className="text-gray-400 ml-1">({formatDuration(b.duration)})</span>
                    </p>
                    <p className="text-sm text-gray-500 mt-1">
                      <Package className="w-3.5 h-3.5 inline mr-1" />
                      {b.numberOfBoxes} boxes
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Info box */}
      <div className="mt-8 bg-blue-50 border border-blue-200 rounded-xl p-6">
        <h3 className="text-md font-semibold text-blue-900 flex items-center gap-2 mb-3">
          <AlertCircle className="w-5 h-5" />
          Booking Guidelines
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm text-blue-800">
          <div>
            <p className="font-medium mb-1">Operating Hours</p>
            <p>Weekdays only: 9:00 AM &ndash; 4:00 PM</p>
            <p>Slots in 15-minute increments</p>
          </div>
          <div>
            <p className="font-medium mb-1">Break Times</p>
            <p>Tea break: 10:00 AM &ndash; 10:30 AM</p>
            <p>Lunch break: 1:00 PM &ndash; 1:45 PM</p>
          </div>
          <div>
            <p className="font-medium mb-1">Time Allocation</p>
            <p>0&ndash;500 boxes: 30 min</p>
            <p>501&ndash;1000 boxes: 1 hr</p>
            <p>1001&ndash;1500 boxes: 1.5 hrs</p>
            <p>1500+ boxes: 2 hrs</p>
          </div>
          <div>
            <p className="font-medium mb-1">Holiday Restrictions</p>
            <p>No bookings on weekends or SA public holidays (2026)</p>
          </div>
        </div>
      </div>
    </div>
  );
}
