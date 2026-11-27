import { useEffect, useState } from "react";

import {
  CalendarDays,
  Clock3,
  MapPin,
  CarFront,
  CreditCard,
} from "lucide-react";

import { useNavigate, useSearchParams } from "react-router-dom";

import api from "../api/axios";

const normalizeLocation = (item) => ({
  id: item.id,
  name: item.name,
  area: item.area,
  address: item.address,
  price: Number(item.price_per_hour || 0),
  totalSlots: Number(item.total_slots || 0),
  availableSlots: Number(item.available_slots || 0),
});

function Booking() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const locationParam = searchParams.get("location");

  const [locations, setLocations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const [form, setForm] = useState({
    locationId: Number(locationParam) || "",
    slot: searchParams.get("slot") || "",
    date: "",
    startTime: "",
    durationHours: "2",
    vehicleType: "Car",
    agree: false,
  });

  useEffect(() => {
    const loadLocations = async () => {
      try {
        const response = await api.get("/parking");
        const data = (response.data?.parking || []).map(normalizeLocation);
        setLocations(data);

        if (!locationParam && data.length) {
          setForm((prev) => ({ ...prev, locationId: data[0].id }));
        }
      } catch (err) {
        console.error("Failed to load parking locations:", err);
      } finally {
        setLoading(false);
      }
    };

    loadLocations();
  }, [locationParam]);

  const location = locations.find((item) => Number(item.id) === Number(form.locationId)) || locations[0];
  const selectedSlot = form.slot || "Not selected";
  const totalAmount = location ? Number(location.price) * Number(form.durationHours || 1) : 0;

  const handleChange = (event) => {
    const { name, value, type, checked } = event.target;
    setForm((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!form.locationId || !form.date || !form.startTime || !form.slot || !form.agree) {
      setError("Please complete all booking details and accept the terms.");
      return;
    }

    setSubmitting(true);
    setError("");

    try {
      await api.post("/bookings", {
        parking_id: Number(form.locationId),
        slot_number: form.slot,
        booking_date: form.date,
        start_time: form.startTime,
        duration_hours: Number(form.durationHours),
        vehicle_type: form.vehicleType,
      });

      navigate("/bookings");
    } catch (err) {
      setError(err.response?.data?.message || "Booking failed. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <div className="p-8 text-slate-500">Loading booking form...</div>;
  }

  return (
    <div className="p-4 md:p-8">
      <div className="mb-8">
        <p className="text-blue-600 text-sm font-semibold">RESERVE YOUR SPACE</p>
        <h1 className="text-3xl md:text-4xl font-bold mt-2">Book Parking</h1>
        <p className="text-slate-500 mt-2">Select your parking date, time and duration.</p>
      </div>

      {error && (
        <div className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="grid xl:grid-cols-[1fr_380px] gap-6">
        <div className="bg-white border border-slate-200 rounded-2xl p-6 md:p-8">
          <h2 className="text-xl font-bold mb-6">Booking Details</h2>

          <div className="grid md:grid-cols-2 gap-5">
            <div className="md:col-span-2">
              <label className="block text-sm font-medium mb-2">Parking Location</label>
              <select
                name="locationId"
                value={form.locationId}
                onChange={handleChange}
                className="w-full border border-slate-200 rounded-xl px-4 py-3 bg-white outline-none focus:ring-2 focus:ring-blue-500"
              >
                {locations.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name} — {item.area}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">Date</label>
              <div className="relative">
                <CalendarDays size={18} className="absolute left-4 top-3.5 text-slate-400" />
                <input
                  type="date"
                  name="date"
                  value={form.date}
                  onChange={handleChange}
                  className="w-full border border-slate-200 rounded-xl pl-11 pr-4 py-3 outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">Arrival Time</label>
              <div className="relative">
                <Clock3 size={18} className="absolute left-4 top-3.5 text-slate-400" />
                <input
                  type="time"
                  name="startTime"
                  value={form.startTime}
                  onChange={handleChange}
                  className="w-full border border-slate-200 rounded-xl pl-11 pr-4 py-3 outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">Duration</label>
              <select
                name="durationHours"
                value={form.durationHours}
                onChange={handleChange}
                className="w-full border border-slate-200 rounded-xl px-4 py-3 bg-white outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="1">1 Hour</option>
                <option value="2">2 Hours</option>
                <option value="3">3 Hours</option>
                <option value="4">4 Hours</option>
                <option value="5">5 Hours</option>
                <option value="6">6 Hours</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">Vehicle Type</label>
              <select
                name="vehicleType"
                value={form.vehicleType}
                onChange={handleChange}
                className="w-full border border-slate-200 rounded-xl px-4 py-3 bg-white outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="Car">Car</option>
                <option value="Motorcycle">Motorcycle</option>
                <option value="SUV">SUV</option>
              </select>
            </div>

            <div className="md:col-span-2">
              <label className="block text-sm font-medium mb-2">Slot Number</label>
              <input
                type="text"
                name="slot"
                value={form.slot}
                onChange={handleChange}
                placeholder="Example: A1"
                className="w-full border border-slate-200 rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          <div className="mt-8 pt-6 border-t border-slate-100">
            <label className="flex items-center gap-3">
              <input type="checkbox" name="agree" checked={form.agree} onChange={handleChange} className="w-4 h-4" />
              <span className="text-sm text-slate-600">I agree to the parking terms and conditions.</span>
            </label>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-6 h-fit">
          <h2 className="text-xl font-bold">Booking Summary</h2>

          <div className="mt-6 bg-slate-50 rounded-2xl p-5">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 bg-blue-100 text-blue-600 rounded-xl flex items-center justify-center">
                <MapPin size={20} />
              </div>
              <div>
                <p className="font-semibold">{location?.name || "Parking"}</p>
                <p className="text-xs text-slate-500">{location?.area || "Location"}</p>
              </div>
            </div>

            <div className="mt-5 pt-5 border-t border-slate-200">
              <p className="text-xs text-slate-500">Selected Slot</p>
              <div className="flex items-center gap-2 mt-1">
                <CarFront size={18} />
                <p className="font-bold text-lg">{selectedSlot}</p>
              </div>
            </div>
          </div>

          <div className="space-y-4 mt-6 text-sm">
            <div className="flex justify-between">
              <span className="text-slate-500">Parking rate</span>
              <span>₹{location?.price || 0}/hr</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Duration</span>
              <span>{form.durationHours} Hours</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Vehicle</span>
              <span>{form.vehicleType}</span>
            </div>
          </div>

          <div className="border-t border-slate-100 mt-6 pt-5">
            <div className="flex justify-between items-center text-lg font-bold">
              <span>Total</span>
              <span>₹{totalAmount}</span>
            </div>
          </div>

          <div className="mt-6 flex items-center gap-3 rounded-xl bg-blue-50 text-blue-700 p-3 text-sm">
            <CreditCard size={18} />
            Secure payment on booking confirmation
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full mt-6 bg-blue-600 text-white py-3.5 rounded-xl font-semibold hover:bg-blue-700 disabled:opacity-60"
          >
            {submitting ? "Booking..." : "Confirm Booking"}
          </button>
        </div>
      </form>
    </div>
  );
}

export default Booking;
