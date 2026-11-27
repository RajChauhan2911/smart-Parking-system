import {
  MapPin,
  Star,
  ArrowRight,
  CarFront,
} from "lucide-react";

import { Link } from "react-router-dom";

function LocationCard({ location }) {
  const availability =
    (location.availableSlots / location.totalSlots) * 100;

  return (
    <Link
      to={`/parking/${location.id}`}
      className="group bg-white border border-slate-200 rounded-2xl overflow-hidden hover:shadow-xl hover:-translate-y-1 transition-all"
    >

      {/* Image / Visual */}
      <div className="h-40 bg-gradient-to-br from-slate-950 via-blue-950 to-blue-600 relative overflow-hidden">

        <div className="absolute inset-0 opacity-30">
          <div className="absolute w-32 h-32 rounded-full bg-cyan-400 blur-3xl -top-10 -right-5" />
          <div className="absolute w-24 h-24 rounded-full bg-blue-400 blur-3xl bottom-0 left-10" />
        </div>

        <div className="relative h-full flex items-center justify-center">

          <div className="w-16 h-16 rounded-2xl bg-white/10 backdrop-blur-md border border-white/20 flex items-center justify-center">
            <CarFront
              size={32}
              className="text-white"
            />
          </div>

        </div>

        <span className="absolute top-4 left-4 px-3 py-1 rounded-full bg-green-500/90 text-white text-xs font-semibold">
          {location.status}
        </span>

        <span className="absolute top-4 right-4 px-3 py-1 rounded-full bg-black/30 backdrop-blur text-white text-xs">
          {location.distance}
        </span>

      </div>


      {/* Content */}
      <div className="p-5">

        <div className="flex justify-between gap-3">

          <div>
            <h3 className="font-bold text-lg group-hover:text-blue-600 transition">
              {location.name}
            </h3>

            <p className="text-sm text-slate-500 flex items-center gap-1 mt-1">
              <MapPin size={14} />
              {location.area}
            </p>
          </div>

          <div className="flex items-center gap-1 text-yellow-500 text-sm">
            <Star size={15} fill="currentColor" />
            {location.rating}
          </div>

        </div>


        <div className="mt-5">

          <div className="flex justify-between text-xs mb-2">

            <span className="text-slate-500">
              Parking availability
            </span>

            <span className="font-semibold text-green-600">
              {location.availableSlots} available
            </span>

          </div>

          <div className="h-2 bg-slate-100 rounded-full overflow-hidden">

            <div
              className="h-full bg-green-500 rounded-full"
              style={{ width: `${availability}%` }}
            />

          </div>

        </div>


        <div className="flex items-center justify-between mt-5 pt-5 border-t border-slate-100">

          <p>
            <span className="font-bold text-lg">
              ₹{location.price}
            </span>

            <span className="text-sm text-slate-500">
              /hour
            </span>
          </p>

          <span className="flex items-center gap-1 text-blue-600 font-semibold text-sm">
            View slots
            <ArrowRight
              size={16}
              className="group-hover:translate-x-1 transition"
            />
          </span>

        </div>

      </div>

    </Link>
  );
}

export default LocationCard;