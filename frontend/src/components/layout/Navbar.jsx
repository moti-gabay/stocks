import { Link, NavLink } from "react-router-dom";
import { LineChart, Star, LayoutDashboard, Briefcase, Menu, X } from "lucide-react";
import { useState } from "react";
import SearchBar from "../search/SearchBar";
import ThemeToggle from "../theme/ThemeToggle";

const navItems = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard, end: true, testid: "nav-dashboard" },
  { to: "/watchlist", label: "Watchlist", icon: Star, testid: "nav-watchlist" },
  { to: "/portfolio", label: "Portfolio", icon: Briefcase, testid: "nav-portfolio" },
];

export default function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const linkBase =
    "inline-flex items-center gap-2 px-3 py-1.5 rounded-md text-sm font-medium transition-colors";
  const linkInactive = "text-muted-foreground hover:text-foreground hover:bg-accent";
  const linkActive = "bg-accent text-foreground";

  return (
    <header className="nav-blur" data-testid="navbar">
      <div className="mx-auto max-w-7xl px-4 md:px-6 lg:px-8 h-16 flex items-center gap-3 md:gap-4">
        <Link
          to="/"
          className="flex items-center gap-2 shrink-0 group"
          data-testid="navbar-logo"
        >
          <div className="h-9 w-9 rounded-lg bg-primary/10 border border-primary/30 flex items-center justify-center group-hover:scale-[1.06] transition-transform">
            <LineChart className="h-4 w-4 text-primary" />
          </div>
          <span className="font-bold tracking-tight text-lg hidden sm:inline">
            StockWise
          </span>
        </Link>

        <nav className="hidden md:flex items-center gap-1 ml-2">
          {navItems.map(({ to, label, icon: Icon, end, testid }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `${linkBase} ${isActive ? linkActive : linkInactive}`
              }
              data-testid={testid}
            >
              <Icon className="h-4 w-4" /> {label}
            </NavLink>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-2 flex-1 justify-end">
          <div className="flex-1 max-w-md">
            <SearchBar />
          </div>
          <ThemeToggle />
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="Menu"
            data-testid="mobile-menu-toggle"
            className="md:hidden h-9 w-9 rounded-md border border-border bg-background hover:bg-accent flex items-center justify-center"
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div
          className="md:hidden border-t border-border bg-background/95 backdrop-blur-xl animate-in slide-in-from-top-2 duration-200"
          data-testid="mobile-menu"
        >
          <nav className="flex flex-col p-2">
            {navItems.map(({ to, label, icon: Icon, end, testid }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `${linkBase} ${isActive ? linkActive : linkInactive} justify-start py-3`
                }
                data-testid={`mobile-${testid}`}
              >
                <Icon className="h-4 w-4" /> {label}
              </NavLink>
            ))}
          </nav>
        </div>
      )}
    </header>
  );
}
