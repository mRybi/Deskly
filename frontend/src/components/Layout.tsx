import { Link, Outlet } from "react-router";

export default function Layout() {
  return (
    <>
      <header className="app-header">
        <div className="container header-inner">
          <Link to="/" className="logo">
            DeskLy
          </Link>
        </div>
      </header>
      <main className="container">
        <Outlet />
      </main>
    </>
  );
}