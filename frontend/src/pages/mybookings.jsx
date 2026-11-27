import { useEffect, useState } from "react";

import {
  CalendarDays,
  Clock3,
  MapPin,
  Ticket,
  QrCode,
} from "lucide-react";

import api from "../api/axios";

function MyBookings() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadBookings = async () => {
    try {
      const response = await api.get("/bookings");
      setBookings(response.data?.bookings || []);
    } catch (error) {
      console.error("Failed to load bookings:", error);
      setBookings([]);
      setError("Unable to load bookings. Check that the backend is running and try again.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    api.get("/bookings")
      .then((response) => {
        if (active) {
          setBookings(response.data?.bookings || []);
        }
      })
      .catch((error) => {
        console.error("Failed to load bookings:", error);
        if (active) {
          setBookings([]);
          setError("Unable to load bookings. Check that the backend is running and try again.");
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  const handleCancel = async (bookingId) => {
    try {
      await api.delete(`/bookings/${bookingId}`);
      await loadBookings();
    } catch (error) {
      console.error("Failed to cancel booking:", error);
    }
  };

  return (
    <div className="p-4 md:p-8">
      <div className="mb-8">
        <p className="text-blue-600 text-sm font-semibold">YOUR BOOKINGS</p>
        <h1 className="text-3xl md:text-4xl font-bold mt-2">My Bookings</h1>
        <p className="text-slate-500 mt-2">Manage your upcoming and previous parking bookings.</p>
      </div>

      <div className="flex gap-2 mb-6 overflow-x-auto">
        {[
          "All",
          "Upcoming",
          "Active",
          "Completed",
          "Cancelled",
        ].map((tab, index) => (
          <button
            key={tab}
            className={`px-5 py-2.5 rounded-xl text-sm font-medium whitespace-nowrap ${
              index === 0 ? "bg-blue-600 text-white" : "bg-white border border-slate-200 text-slate-600"
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-slate-500">
          Loading bookings...
        </div>
      ) : error ? (
        <div role="alert" className="bg-red-50 border border-red-200 rounded-2xl p-8 text-center text-red-700">
          {error}
        </div>
      ) : bookings.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center text-slate-500">
          No bookings yet. Make your first reservation to see it here.
        </div>
      ) : (
        <div className="space-y-5">
          {bookings.map((booking) => (
            <div key={booking.id} className="bg-white border border-slate-200 rounded-2xl p-5 md:p-6">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                <div className="flex gap-4">
                  <div className="w-12 h-12 rounded-xl bg-blue-100 text-blue-600 flex items-center justify-center shrink-0">
                    <Ticket size={22} />
                  </div>

                  <div>
                    <div className="flex flex-wrap items-center gap-3">
                      <h2 className="font-bold text-lg">{booking.parking_name || "Parking"}</h2>
                      <span
                        className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                          booking.status === "Cancelled" ? "bg-red-100 text-red-600" : "bg-blue-100 text-blue-600"
                        }`}
                      >
                        {booking.status}
                      </span>
                    </div>
                    <p className="text-sm text-slate-500 mt-1">Booking ID: {booking.id}</p>
                  </div>
                </div>

                <div className="grid sm:grid-cols-3 gap-5 text-sm">
                  <div className="flex items-center gap-3">
                    <CalendarDays size={18} className="text-slate-400" />
                    <div>
                      <p className="text-xs text-slate-400">Date</p>
                      <p className="font-medium">{booking.booking_date}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <Clock3 size={18} className="text-slate-400" />
                    <div>
                      <p className="text-xs text-slate-400">Time</p>
                      <p className="font-medium">{booking.start_time}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <MapPin size={18} className="text-slate-400" />
                    <div>
                      <p className="text-xs text-slate-400">Slot</p>
                      <p className="font-medium">{booking.slot_number}</p>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <button className="p-3 rounded-xl border border-slate-200 hover:bg-slate-50">
                    <QrCode size={19} />
                  </button>

                  {booking.status !== "Cancelled" && (
                    <button
                      onClick={() => handleCancel(booking.id)}
                      className="px-5 py-3 rounded-xl bg-red-600 text-white font-semibold text-sm hover:bg-red-700"
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default MyBookings;