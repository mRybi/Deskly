import { Link, NavLink, Outlet } from "react-router";

export default function Layout() {
  return (
    <>
      <header className="app-header">
        <div className="container header-inner">
          <Link to="/" className="logo">DeskLy</Link>
          <nav className="header-nav" aria-label="Główna nawigacja">
            <NavLink to="/" end>Zasoby</NavLink>
            <NavLink to="/reservations">Rezerwacje</NavLink>
          </nav>
        </div>
      </header>
      <main className="container">
        <Outlet />
      </main>
    </>
  );
}