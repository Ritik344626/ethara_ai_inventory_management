import { useState } from "react";
import { NavLink, Outlet } from "react-router-dom";

import Icon from "./Icon";

const navigation = [
  { label: "Dashboard", to: "/", icon: "dashboard" },
  { label: "Products", to: "/products", icon: "products" },
  { label: "Customers", to: "/customers", icon: "customers" },
  { label: "Orders", to: "/orders", icon: "orders" },
];

function AppLayout() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  const handleMenuToggle = () => {
    if (window.matchMedia("(max-width: 760px)").matches) {
      setMenuOpen((isOpen) => !isOpen);
      return;
    }

    setSidebarCollapsed((isCollapsed) => !isCollapsed);
  };

  return (
    <div className={`app-shell ${sidebarCollapsed ? "app-shell--collapsed" : ""}`}>
      <aside className={`sidebar ${menuOpen ? "sidebar--open" : ""}`}>
        <div className="sidebar__header">
          <div className="brand">
            <span className="brand__mark">S</span>
            <div className="brand__content">
              <strong>StockPilot</strong>
              <span>Inventory workspace</span>
            </div>
          </div>
        </div>

        <nav className="navigation" aria-label="Primary navigation">
          <span className="navigation__label">Workspace</span>
          {navigation.map((item) => (
            <NavLink
              className={({ isActive }) => `navigation__link ${isActive ? "active" : ""}`}
              end={item.to === "/"}
              key={item.to}
              onClick={() => setMenuOpen(false)}
              title={sidebarCollapsed ? item.label : undefined}
              to={item.to}
            >
              <Icon name={item.icon} />
              <span className="navigation__text">{item.label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="sidebar__profile">
          <span className="avatar">RM</span>
          <div className="sidebar__profile-content">
            <strong>Workspace Admin</strong>
            <span>Administrator</span>
          </div>
        </div>
      </aside>

      {menuOpen && (
        <button
          aria-label="Close navigation"
          className="sidebar-backdrop"
          onClick={() => setMenuOpen(false)}
          type="button"
        />
      )}

      <main className="main">
        <header className="topbar">
          <button
            aria-expanded={menuOpen || !sidebarCollapsed}
            aria-label={
              menuOpen || !sidebarCollapsed ? "Collapse navigation" : "Expand navigation"
            }
            className="icon-button menu-button"
            onClick={handleMenuToggle}
            type="button"
          >
            <Icon name={menuOpen ? "close" : "menu"} />
          </button>
          <div className="topbar__spacer" />
          <span className="environment-badge">Development</span>
        </header>
        <div className="page-container">
          <Outlet />
        </div>
      </main>
    </div>
  );
}

export default AppLayout;
