import { CarFront } from "lucide-react";

function ParkingSlot({
  slotNumber,
  status,
  selected,
  onClick,
}) {
  const occupied = status === "occupied";

  return (
    <button
      disabled={occupied}
      onClick={onClick}
      className={`
        relative
        w-full
        aspect-[1.15]
        rounded-2xl
        border-2
        flex flex-col
        items-center
        justify-center
        transition-all
        ${
          occupied
            ? "bg-red-50 border-red-200 text-red-500 cursor-not-allowed"
            : selected
              ? "bg-blue-600 border-blue-600 text-white scale-105 shadow-xl shadow-blue-500/30"
              : "bg-green-50 border-green-200 text-green-600 hover:bg-green-100 hover:border-green-400 hover:-translate-y-1"
        }
      `}
    >

      <CarFront size={23} />

      <span className="font-bold text-sm mt-2">
        {slotNumber}
      </span>

      <span className="text-[10px] mt-1 opacity-80">
        {occupied
          ? "Occupied"
          : selected
            ? "Selected"
            : "Available"}
      </span>

    </button>
  );
}

export default ParkingSlot;