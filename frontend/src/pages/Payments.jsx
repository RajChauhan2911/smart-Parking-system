import {
  CreditCard,
  CheckCircle2,
  Receipt,
} from "lucide-react";

function Payments() {

  const payments = [
    {
      id: "TXN-82931",
      location: "Phoenix Marketcity",
      date: "12 Sep 2026",
      amount: 100,
      status: "Paid",
    },
    {
      id: "TXN-82314",
      location: "R City Mall",
      date: "05 Sep 2026",
      amount: 80,
      status: "Paid",
    },
    {
      id: "TXN-81892",
      location: "Somaiya Campus",
      date: "29 Aug 2026",
      amount: 90,
      status: "Paid",
    },
  ];

  return (
    <div className="p-4 md:p-8">

      <div className="mb-8">

        <p className="text-blue-600 text-sm font-semibold">
          PAYMENTS
        </p>

        <h1 className="text-3xl md:text-4xl font-bold mt-2">
          Payments
        </h1>

        <p className="text-slate-500 mt-2">
          Manage your parking payment history.
        </p>

      </div>


      {/* Summary */}

      <div className="grid sm:grid-cols-3 gap-5 mb-8">

        <div className="bg-white border border-slate-200 rounded-2xl p-6">

          <p className="text-sm text-slate-500">
            Total Spent
          </p>

          <h2 className="text-3xl font-bold mt-2">
            ₹270
          </h2>

        </div>


        <div className="bg-white border border-slate-200 rounded-2xl p-6">

          <p className="text-sm text-slate-500">
            Successful Payments
          </p>

          <h2 className="text-3xl font-bold mt-2">
            08
          </h2>

        </div>


        <div className="bg-white border border-slate-200 rounded-2xl p-6">

          <p className="text-sm text-slate-500">
            Payment Method
          </p>

          <h2 className="text-lg font-bold mt-3">
            Online Payment
          </h2>

        </div>

      </div>


      {/* Transactions */}

      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">

        <div className="px-6 py-5 border-b border-slate-200 flex items-center gap-3">

          <div className="w-10 h-10 rounded-xl bg-blue-100 text-blue-600 flex items-center justify-center">
            <Receipt size={20} />
          </div>

          <div>
            <h2 className="font-bold">
              Transaction History
            </h2>

            <p className="text-xs text-slate-500">
              Your recent payments
            </p>
          </div>

        </div>


        {payments.map((payment) => (

          <div
            key={payment.id}
            className="px-6 py-5 border-b last:border-b-0 border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
          >

            <div className="flex items-center gap-4">

              <div className="w-10 h-10 rounded-xl bg-green-100 text-green-600 flex items-center justify-center">
                <CreditCard size={19} />
              </div>

              <div>

                <p className="font-semibold">
                  {payment.location}
                </p>

                <p className="text-xs text-slate-500 mt-1">
                  {payment.id} • {payment.date}
                </p>

              </div>

            </div>


            <div className="flex items-center gap-5">

              <span className="font-bold">
                ₹{payment.amount}
              </span>

              <span className="flex items-center gap-1 text-green-600 text-sm font-medium">
                <CheckCircle2 size={16} />
                {payment.status}
              </span>

            </div>

          </div>

        ))}

      </div>

    </div>
  );
}

export default Payments;