import { Route, Routes } from "react-router";
import ResourcesPage from "./pages/ResourcesPage";
import ReservationPage from "./pages/ReservationPage";
import MyReservationsPage from "./pages/MyReservationsPage";
import Layout from "./components/Layout";

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<ResourcesPage />} />
        <Route path="/reserve/:resourceId" element={<ReservationPage />} />
        <Route path="/reservations" element={<MyReservationsPage />} />
        <Route path="*" element={<p>Nie znaleziono strony.</p>} />
      </Route>
    </Routes>
  );
}