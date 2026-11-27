import { useEffect, useState } from "react";

import { ArrowLeft, CarFront, MapPin } from "lucide-react";

import { Link, useParams } from "react-router-dom";

import api from "../api/axios";
import ParkingSlot from "../components/ParkingSlot";

const normalizeLocation = (item) => ({
  id: item.id,
  name: item.name,
  area: item.area,
  address: item.address,
  price: Number(item.price_per_hour || 0),
  totalSlots: Number(item.total_slots || 0),
  availableSlots: Number(item.available_slots || 0),
  slots: (item.slots || []).map((slot) => ({
    id: slot.slot_number,
    slot_number: slot.slot_number,
    status: String(slot.status || "available").toLowerCase() === "available"
      ? "available"
      : "occupied",
  })),
});

function ParkingLayout() {
  const { locationId } = useParams();
  const [location, setLocation] = useState(null);
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadLocation = async () => {
      try {
        const response = await api.get("/parking");
        const normalized = (response.data?.parking || []).map(normalizeLocation);
        const found = normalized.find((item) => item.id === Number(locationId));
        setLocation(found || null);
      } catch (error) {
        console.error("Failed to load parking location:", error);
        setLocation(null);
      } finally {
        setLoading(false);
      }
    };

    loadLocation();
  }, [locationId]);

  if (loading) {
    return <div className="p-8 text-slate-500">Loading parking layout...</div>;
  }

  if (!location) {
    return (
      <div className="p-8">
        <h1 className="text-2xl font-bold">Parking location not found</h1>
      </div>
    );
  }

  const parkingSlots = location.slots.length ? location.slots : [{ id: "A1", status: "available" }];
  const availableCount = parkingSlots.filter((slot) => slot.status === "available").length;
  const occupiedCount = parkingSlots.length - availableCount;

  const handleSlotSelect = (slot) => {
    if (slot.status !== "available") {
      return;
    }

    setSelectedSlot(slot.id);
  };

  return (
    <div className="p-4 md:p-8">
      <Link to="/parking" className="inline-flex items-center gap-2 text-blue-600 font-semibold text-sm mb-6">
        <ArrowLeft size={17} />
        Back to parking locations
      </Link>

      <div className="flex flex-col md:flex-row md:items-end justify-between gap-5 mb-8">
        <div>
          <p className="text-blue-600 text-sm font-semibold">PARKING LAYOUT</p>
          <h1 className="text-3xl md:text-4xl font-bold mt-2">{location.name}</h1>
          <p className="text-slate-500 flex items-center gap-2 mt-2">
            <MapPin size={16} />
            {location.address}
          </p>
        </div>

        <div className="flex items-center gap-2 text-green-600 text-sm font-semibold">
          <span className="w-2.5 h-2.5 bg-green-500 rounded-full animate-pulse" />
          Live availability
        </div>
      </div>

      <div className="grid grid-cols-3 max-w-2xl gap-3 mb-8">
        <div className="bg-green-50 border border-green-100 rounded-xl p-4">
          <p className="text-xs text-slate-500">Available</p>
          <p className="text-2xl font-bold text-green-600 mt-1">{availableCount}</p>
        </div>

        <div className="bg-red-50 border border-red-100 rounded-xl p-4">
          <p className="text-xs text-slate-500">Occupied</p>
          <p className="text-2xl font-bold text-red-600 mt-1">{occupiedCount}</p>
        </div>

        <div className="bg-blue-50 border border-blue-100 rounded-xl p-4">
          <p className="text-xs text-slate-500">Rate</p>
          <p className="text-2xl font-bold text-blue-600 mt-1">₹{location.price}</p>
        </div>
      </div>

      <div className="grid xl:grid-cols-[1fr_350px] gap-6">
        <div className="bg-white border border-slate-200 rounded-2xl p-6 md:p-10">
          <div className="flex justify-center mb-10">
            <div className="bg-slate-900 text-white px-12 py-3 rounded-xl text-sm font-bold tracking-wide">ENTRANCE</div>
          </div>

          <div className="max-w-3xl mx-auto">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 md:gap-5">
              {parkingSlots.map((slot) => (
                <ParkingSlot
                  key={slot.id}
                  slotNumber={slot.id}
                  status={slot.status}
                  selected={selectedSlot === slot.id}
                  onClick={() => handleSlotSelect(slot)}
                />
              ))}
            </div>
          </div>

          <div className="my-8 h-12 bg-slate-100 rounded-xl flex items-center justify-center text-xs font-semibold text-slate-400 tracking-widest">
            DRIVEWAY
          </div>

          <div className="flex flex-wrap justify-center gap-5 text-xs text-slate-600">
            <span className="flex items-center gap-2"><span className="w-3 h-3 rounded bg-green-500" />Available</span>
            <span className="flex items-center gap-2"><span className="w-3 h-3 rounded bg-red-500" />Occupied</span>
            <span className="flex items-center gap-2"><span className="w-3 h-3 rounded bg-blue-600" />Selected</span>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-6 h-fit xl:sticky xl:top-24">
          <h2 className="text-xl font-bold">Slot Details</h2>

          {!selectedSlot ? (
            <div className="text-center py-12">
              <div className="w-16 h-16 rounded-2xl bg-slate-100 mx-auto flex items-center justify-center">
                <CarFront size={30} className="text-slate-400" />
              </div>
              <h3 className="font-semibold mt-5">Select a parking slot</h3>
              <p className="text-sm text-slate-500 mt-2">Choose any green slot from the layout.</p>
            </div>
          ) : (
            <div className="mt-6">
              <div className="rounded-2xl bg-linear-to-br from-blue-600 to-cyan-500 text-white p-6">
                <p className="text-sm text-blue-100">Selected Slot</p>
                <h2 className="text-4xl font-bold mt-1">{selectedSlot}</h2>
                <p className="text-sm text-blue-100 mt-2">Available for booking</p>
              </div>

              <div className="mt-6 space-y-4 text-sm text-slate-600">
                <div className="flex justify-between">
                  <span>Location</span>
                  <span className="font-medium text-slate-800">{location.name}</span>
                </div>
                <div className="flex justify-between">
                  <span>Rate</span>
                  <span className="font-medium text-slate-800">₹{location.price}/hr</span>
                </div>
                <div className="flex justify-between">
                  <span>Status</span>
                  <span className="font-medium text-green-600">Available</span>
                </div>
              </div>

              <Link
                to={`/booking?location=${location.id}&slot=${selectedSlot}`}
                className="mt-6 w-full inline-flex items-center justify-center bg-blue-600 text-white rounded-xl py-3 font-semibold hover:bg-blue-700 transition"
              >
                Reserve this slot
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default ParkingLayout;
