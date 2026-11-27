function Home() {
  return (
    <div className="min-h-screen bg-slate-50">

      {/* Hero Section */}
      <section className="bg-slate-900 text-white">
        <div className="max-w-7xl mx-auto px-6 py-24">

          <div className="max-w-3xl">

            <p className="text-blue-400 font-semibold mb-4">
              SMART PARKING SYSTEM
            </p>

            <h1 className="text-5xl md:text-6xl font-bold leading-tight mb-6">
              Find Your Parking Space
              <span className="text-blue-500"> Easily.</span>
            </h1>

            <p className="text-slate-300 text-lg mb-8">
              Find available parking spaces, check real-time
              availability and book your parking slot in advance.
            </p>

            <a
              href="/parking"
              className="inline-block bg-blue-600 hover:bg-blue-700 px-6 py-3 rounded-lg font-semibold"
            >
              Find Parking
            </a>

          </div>

        </div>
      </section>


      {/* Features */}
      <section className="max-w-7xl mx-auto px-6 py-16">

        <h2 className="text-3xl font-bold text-center mb-12">
          Why Smart Parking?
        </h2>

        <div className="grid md:grid-cols-3 gap-8">

          <div className="bg-white p-8 rounded-xl shadow-sm">
            <div className="text-3xl mb-4">🅿️</div>

            <h3 className="text-xl font-bold mb-3">
              Real-Time Availability
            </h3>

            <p className="text-slate-600">
              Check which parking slots are available before
              reaching the parking area.
            </p>
          </div>


          <div className="bg-white p-8 rounded-xl shadow-sm">
            <div className="text-3xl mb-4">📅</div>

            <h3 className="text-xl font-bold mb-3">
              Advance Booking
            </h3>

            <p className="text-slate-600">
              Reserve your parking slot for a selected date,
              time and duration.
            </p>
          </div>


          <div className="bg-white p-8 rounded-xl shadow-sm">
            <div className="text-3xl mb-4">🤖</div>

            <h3 className="text-xl font-bold mb-3">
              AI Powered
            </h3>

            <p className="text-slate-600">
              AI-based vehicle detection helps automatically
              identify parking occupancy.
            </p>
          </div>

        </div>

      </section>

    </div>
  )
}

export default Home