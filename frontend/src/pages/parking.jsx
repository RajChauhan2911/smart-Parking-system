import ParkingSlot from '../components/ParkingSlot'

function Parking() {

  const slots = [
    { number: 'A1', status: 'available' },
    { number: 'A2', status: 'occupied' },
    { number: 'A3', status: 'available' },
    { number: 'A4', status: 'available' },
    { number: 'A5', status: 'occupied' },
    { number: 'A6', status: 'available' },
    { number: 'B1', status: 'available' },
    { number: 'B2', status: 'occupied' },
    { number: 'B3', status: 'available' },
    { number: 'B4', status: 'occupied' },
    { number: 'B5', status: 'available' },
    { number: 'B6', status: 'available' },
  ]

  return (
    <div className="min-h-screen bg-slate-50 py-12">

      <div className="max-w-6xl mx-auto px-6">

        <h1 className="text-4xl font-bold mb-2">
          Find Parking
        </h1>

        <p className="text-slate-600 mb-10">
          Select an available parking slot.
        </p>


        {/* Parking Information */}
        <div className="bg-white rounded-xl shadow-sm p-6 mb-8">

          <h2 className="text-xl font-bold mb-2">
            City Mall Parking
          </h2>

          <p className="text-slate-600">
            Available parking spaces near the main entrance.
          </p>

        </div>


        {/* Legend */}
        <div className="flex gap-6 mb-8">

          <div className="flex items-center gap-2">
            <div className="w-4 h-4 bg-green-500 rounded"></div>
            <span>Available</span>
          </div>

          <div className="flex items-center gap-2">
            <div className="w-4 h-4 bg-red-500 rounded"></div>
            <span>Occupied</span>
          </div>

        </div>


        {/* Parking Layout */}
        <div className="bg-white rounded-xl shadow-sm p-8">

          <h2 className="text-xl font-bold mb-8">
            Parking Layout
          </h2>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-6">

            {slots.map((slot) => (
              <ParkingSlot
                key={slot.number}
                slotNumber={slot.number}
                status={slot.status}
              />
            ))}

          </div>

        </div>

      </div>

    </div>
  )
}

export default Parking