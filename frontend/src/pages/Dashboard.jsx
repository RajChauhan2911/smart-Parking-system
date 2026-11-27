import { useEffect, useState } from "react";

import {
  MapPin,
  CarFront,
  ArrowRight,
  ShieldCheck,
  Clock3,
} from "lucide-react";

import { Link } from "react-router-dom";

import api from "../api/axios";
import LocationCard from "../components/LocationCard";

const normalizeLocation = (item) => ({
  id: item.id,
  name: item.name,
  area: item.area,
  address: item.address,
  price: Number(item.price_per_hour || 0),
  totalSlots: Number(item.total_slots || 0),
  availableSlots: Number(item.available_slots || 0),
  rating: 4.5,
  distance: "Nearby",
  status: item.available_slots > 0 ? "Open" : "Full",
  imageType: "mall",
});

function Dashboard() {
  const [parkingLocations, setParkingLocations] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadLocations = async () => {
      try {
        const response = await api.get("/parking");
        const items = response.data?.parking || [];
        setParkingLocations(items.map(normalizeLocation));
      } catch (error) {
        console.error("Failed to load parking data:", error);
        setParkingLocations([]);
      } finally {
        setLoading(false);
      }
    };

    loadLocations();
  }, []);

  return (
    <div className="p-4 md:p-8 space-y-8">
      <section className="relative overflow-hidden rounded-3xl bg-linear-to-br from-slate-950 via-blue-950 to-blue-700 text-white">
        <div className="relative z-10 p-8 md:p-12 lg:p-14">
          <div className="max-w-3xl">
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold leading-tight">
              Find your parking spot
              <span className="text-cyan-400"> before you arrive.</span>
            </h1>

            <p className="text-slate-300 text-base md:text-lg mt-5 max-w-2xl leading-relaxed">
              Discover nearby parking spaces, check live availability and reserve your slot in advance.
            </p>

            <div className="flex flex-wrap gap-3 mt-8">
              <Link
                to="/parking"
                className="bg-white text-slate-950 px-6 py-3 rounded-xl font-semibold flex items-center gap-2 hover:bg-slate-100 transition"
              >
                <MapPin size={19} />
                Find Parking
              </Link>

              <Link
                to="/booking"
                className="px-6 py-3 rounded-xl font-semibold border border-white/20 hover:bg-white/10 transition"
              >
                Book a Slot
              </Link>
            </div>
          </div>
        </div>

        <div className="absolute -right-20 -bottom-40 w-96 h-96 rounded-full bg-cyan-400/20 blur-3xl" />
        <div className="absolute right-20 top-10 hidden lg:block opacity-10">
          <CarFront size={220} />
        </div>
      </section>

      <section>
        <div className="flex items-end justify-between mb-5">
          <div>
            <p className="text-blue-600 text-sm font-semibold">PARKING LOCATIONS</p>
            <h2 className="text-2xl md:text-3xl font-bold mt-1">Choose where you want to park</h2>
            <p className="text-slate-500 mt-2">Select a location to view available parking slots.</p>
          </div>

          <Link to="/parking" className="hidden sm:flex items-center gap-2 text-blue-600 font-semibold text-sm">
            View all
            <ArrowRight size={17} />
          </Link>
        </div>

        {loading ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-slate-500">Loading locations...</div>
        ) : (
          <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-5">
            {parkingLocations.slice(0, 6).map((location) => (
              <LocationCard key={location.id} location={location} />
            ))}
          </div>
        )}
      </section>

      <section className="grid md:grid-cols-2 gap-5">
        <div className="rounded-2xl bg-slate-900 text-white p-7">
          <ShieldCheck className="text-cyan-400" size={28} />


          <h2 className="text-xl font-bold mt-5">
            Smart & Secure Parking
          </h2>

          <p className="text-slate-400 mt-2 leading-relaxed">
            Parking availability is monitored using AI-based
            vehicle detection and updated through the parking
            management system.
          </p>

        </div>


        <div className="rounded-2xl bg-blue-50 border border-blue-100 p-7">

          <Clock3
            className="text-blue-600"
            size={28}
          />

          <h2 className="text-xl font-bold mt-5">
            Save Time
          </h2>

          <p className="text-slate-600 mt-2 leading-relaxed">
            Check availability before reaching the parking
            area and reserve your preferred slot in advance.
          </p>

        </div>

      </section>

    </div>
  );
}

export default Dashboard;