import {
  Bell,
  CheckCircle2,
  Clock3,
  MapPin,
  Ticket,
} from "lucide-react";

function Notifications() {

  const notifications = [
    {
      title: "Booking confirmed",
      message: "Your parking slot A14 at Phoenix Marketcity has been confirmed.",
      time: "10 minutes ago",
      icon: Ticket,
      type: "blue",
    },
    {
      title: "Parking reminder",
      message: "Your parking booking starts today at 10:00 AM.",
      time: "1 hour ago",
      icon: Clock3,
      type: "orange",
    },
    {
      title: "Parking available",
      message: "More parking spaces are now available at R City Mall.",
      time: "3 hours ago",
      icon: MapPin,
      type: "green",
    },
    {
      title: "Payment successful",
      message: "Your payment of ₹100 was completed successfully.",
      time: "Yesterday",
      icon: CheckCircle2,
      type: "green",
    },
  ];

  return (
    <div className="p-4 md:p-8">

      {/* Header */}

      <div className="mb-8">

        <p className="text-blue-600 text-sm font-semibold">
          ALERTS
        </p>

        <h1 className="text-3xl md:text-4xl font-bold mt-2">
          Notifications
        </h1>

        <p className="text-slate-500 mt-2">
          Stay updated with your bookings and parking activity.
        </p>

      </div>


      {/* Notification panel */}

      <div className="max-w-4xl bg-white border border-slate-200 rounded-2xl overflow-hidden">

        {/* Panel header */}

        <div className="p-6 border-b border-slate-200 flex items-center justify-between">

          <div className="flex items-center gap-3">

            <div className="w-11 h-11 rounded-xl bg-blue-100 text-blue-600 flex items-center justify-center">
              <Bell size={21} />
            </div>

            <div>

              <h2 className="font-bold">
                Recent Notifications
              </h2>

              <p className="text-xs text-slate-500 mt-1">
                You have 4 recent notifications
              </p>

            </div>

          </div>

          <button className="text-sm text-blue-600 font-semibold hover:text-blue-700">
            Mark all as read
          </button>

        </div>


        {/* Notifications */}

        {notifications.map((notification, index) => {

          const Icon = notification.icon;

          return (
            <div
              key={index}
              className="p-5 md:p-6 border-b last:border-b-0 border-slate-100 hover:bg-slate-50 transition"
            >

              <div className="flex gap-4">

                <div
                  className={`
                    w-11 h-11 rounded-xl flex items-center justify-center shrink-0
                    ${
                      notification.type === "blue"
                        ? "bg-blue-100 text-blue-600"
                        : notification.type === "orange"
                          ? "bg-orange-100 text-orange-600"
                          : "bg-green-100 text-green-600"
                    }
                  `}
                >
                  <Icon size={20} />
                </div>


                <div className="flex-1">

                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1">

                    <h3 className="font-semibold">
                      {notification.title}
                    </h3>

                    <span className="text-xs text-slate-400">
                      {notification.time}
                    </span>

                  </div>

                  <p className="text-sm text-slate-500 mt-1 leading-relaxed">
                    {notification.message}
                  </p>

                </div>

              </div>

            </div>
          );

        })}

      </div>

    </div>
  );
}

export default Notifications;