import {
  CheckCircle2,
  CalendarDays,
  MapPin,
  Clock3,
} from "lucide-react";

function History() {

  const history = [
    {
      location: "R City Mall",
      slot: "B07",
      date: "05 Sep 2026",
      duration: "2 hours",
      amount: 80,
    },
    {
      location: "K J Somaiya Campus",
      slot: "A12",
      date: "29 Aug 2026",
      duration: "3 hours",
      amount: 90,
    },
    {
      location: "Phoenix Marketcity",
      slot: "C04",
      date: "18 Aug 2026",
      duration: "1 hour",
      amount: 50,
    },
  ];

  return (
    <div className="p-4 md:p-8">

      <div className="mb-8">

        <p className="text-blue-600 text-sm font-semibold">
          PARKING HISTORY
        </p>

        <h1 className="text-3xl md:text-4xl font-bold mt-2">
          Parking History
        </h1>

        <p className="text-slate-500 mt-2">
          View your completed parking sessions.
        </p>

      </div>


      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">

        <div className="hidden md:grid grid-cols-5 gap-4 px-6 py-4 bg-slate-50 border-b border-slate-200 text-xs font-semibold uppercase tracking-wide text-slate-500">
          <span>Location</span>
          <span>Slot</span>
          <span>Date</span>
          <span>Duration</span>
          <span>Amount</span>
        </div>


        {history.map((item, index) => (

          <div
            key={index}
            className="grid md:grid-cols-5 gap-4 px-6 py-5 border-b last:border-b-0 border-slate-100"
          >

            <div className="flex items-center gap-3">

              <div className="w-9 h-9 rounded-lg bg-green-100 text-green-600 flex items-center justify-center">
                <MapPin size={17} />
              </div>

              <span className="font-semibold">
                {item.location}
              </span>

            </div>


            <div className="flex items-center gap-2 text-slate-600">
              <span className="md:hidden font-semibold">
                Slot:
              </span>
              {item.slot}
            </div>


            <div className="flex items-center gap-2 text-slate-600">
              <CalendarDays size={16} />
              {item.date}
            </div>


            <div className="flex items-center gap-2 text-slate-600">
              <Clock3 size={16} />
              {item.duration}
            </div>


            <div className="flex items-center gap-2">

              <span className="font-bold">
                ₹{item.amount}
              </span>

              <CheckCircle2
                size={17}
                className="text-green-500"
              />

            </div>

          </div>

        ))}

      </div>

    </div>
  );
}

export default History;