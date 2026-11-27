import { useEffect, useState } from "react";

import {
  Search,
  MapPin,
  SlidersHorizontal,
} from "lucide-react";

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

function FindParking() {
  const [search, setSearch] = useState("");
  const [parkingLocations, setParkingLocations] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadLocations = async () => {
      try {
        const response = await api.get("/parking");
        const items = response.data?.parking || [];
        setParkingLocations(items.map(normalizeLocation));
      } catch (error) {
        console.error("Failed to load parking locations:", error);
        setParkingLocations([]);
      } finally {
        setLoading(false);
      }
    };

    loadLocations();
  }, []);

  const filteredLocations = parkingLocations.filter(
    (location) =>
      location.name.toLowerCase().includes(search.toLowerCase()) ||
      location.area.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="p-4 md:p-8">
      <div className="mb-8">
        <p className="text-blue-600 text-sm font-semibold">PARKING LOCATIONS</p>
        <h1 className="text-3xl md:text-4xl font-bold mt-2">Find Parking</h1>
        <p className="text-slate-500 mt-2">
          Choose a location and check its live parking availability.
        </p>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl p-4 md:p-5 mb-8">
        <div className="flex flex-col md:flex-row gap-3">
          <div className="flex-1 flex items-center gap-3 bg-slate-50 rounded-xl px-4">
            <Search size={20} className="text-slate-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              type="text"
              placeholder="Search by parking name or area..."
              className="bg-transparent outline-none py-3 w-full"
            />
          </div>

          <button className="px-5 py-3 rounded-xl border border-slate-200 flex items-center justify-center gap-2 hover:bg-slate-50">
            <SlidersHorizontal size={18} />
            Filters
          </button>

          <button className="bg-blue-600 text-white px-6 py-3 rounded-xl font-semibold flex items-center justify-center gap-2 hover:bg-blue-700">
            <MapPin size={18} />
            Nearby
          </button>
        </div>
      </div>

      <div className="flex items-center justify-between mb-5">
        <div>
          <h2 className="font-bold text-xl">Available Locations</h2>
          <p className="text-sm text-slate-500 mt-1">
            {filteredLocations.length} locations found
          </p>
        </div>
      </div>

      {loading ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center text-slate-500">
          Loading parking locations...
        </div>
      ) : filteredLocations.length > 0 ? (
        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-6">
          {filteredLocations.map((location) => (
            <LocationCard key={location.id} location={location} />
          ))}
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-2xl p-16 text-center">
          <Search size={40} className="mx-auto text-slate-300" />
          <h2 className="text-xl font-bold mt-5">No parking locations found</h2>
          <p className="text-slate-500 mt-2">Try searching for another location.</p>
        </div>
      )}
    </div>
  );
}

export default FindParking;