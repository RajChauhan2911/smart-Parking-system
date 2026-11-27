import { Suspense, lazy } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

import Layout from "./components/Layout";
import ProtectedRoute from "./components/ProtectedRoute";

import Dashboard from "./pages/Dashboard";
import FindParking from "./pages/FindParking";
import ParkingLayout from "./pages/ParkingLayout";
import Booking from "./pages/Booking";
import MyBookings from "./pages/MyBookings";
import History from "./pages/History";
import Payments from "./pages/Payments";
import Notifications from "./pages/Notifications";

import Login from "./pages/login";
import Register from "./pages/Register";

const Profile = lazy(() => import("./pages/profile"));

export default function App() {
  return (
    <BrowserRouter>
      <Routes>

        {/* Public */}
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />

        {/* Protected */}
        <Route element={<ProtectedRoute />}>
          <Route element={<Layout />}>

            <Route path="/" element={<Dashboard />} />

            <Route path="/parking" element={<FindParking />} />

            <Route
              path="/parking/:locationId"
              element={<ParkingLayout />}
            />

            <Route path="/booking" element={<Booking />} />

            <Route path="/bookings" element={<MyBookings />} />

            <Route path="/history" element={<History />} />

            <Route path="/payments" element={<Payments />} />

            <Route
              path="/profile"
              element={
                <Suspense fallback={<div className="p-8 text-slate-500">Loading profile...</div>}>
                  <Profile />
                </Suspense>
              }
            />

            <Route
              path="/notifications"
              element={<Notifications />}
            />

          </Route>
        </Route>

        <Route
          path="*"
          element={<Navigate to="/" replace />}
        />

      </Routes>
    </BrowserRouter>
  );
}