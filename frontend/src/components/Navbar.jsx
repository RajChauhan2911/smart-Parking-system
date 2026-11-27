import { Link } from 'react-router-dom'

function Navbar() {
  return (
    <nav className="bg-slate-900 text-white">
      <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">

        <Link to="/" className="text-2xl font-bold">
          Smart Parking
        </Link>

        <div className="flex gap-6 items-center">

          <Link to="/" className="hover:text-blue-400">
            Home
          </Link>

          <Link to="/parking" className="hover:text-blue-400">
            Find Parking
          </Link>

          <Link to="/bookings" className="hover:text-blue-400">
            My Bookings
          </Link>

          <Link to="/profile" className="hover:text-blue-400">
            Profile
          </Link>

          <Link
            to="/login"
            className="bg-blue-600 px-4 py-2 rounded-lg hover:bg-blue-700"
          >
            Login
          </Link>

        </div>

      </div>
    </nav>
  )
}

export default Navbar