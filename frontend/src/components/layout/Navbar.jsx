import { Link, NavLink } from "react-router-dom";
import { LineChart, Star, LayoutDashboard } from "lucide-react";
import SearchBar from "../search/SearchBar";
import ThemeToggle from "../theme/ThemeToggle";

export default function Navbar() {
  const linkBase =
    "inline-flex items-center gap-2 px-3 py-1.5 rounded-md text-sm font-medium transition-colors";
  const linkInactive = "text-muted-foreground hover:text-foreground hover:bg-accent";
  const linkActive = "bg-accent text-foreground";
  return (
    <header className="nav-blur" data-testid="navbar">
      <div className="mx-auto max-w-7xl px-4 md:px-6 lg:px-8 h-16 flex items-center gap-4">
        <Link
          to="/"
          className="flex items-center gap-2 shrink-0"
          data-testid="navbar-logo"
        >
          <div className="h-8 w-8 rounded-md bg-primary/10 border border-primary/30 flex items-center justify-center">
            <LineChart className="h-4 w-4 text-primary" />
          </div>
          <span className="font-bold tracking-tight text-lg hidden sm:inline">
            StockWise
          </span>
        </Link>

        <nav className="hidden md:flex items-center gap-1 ml-2">
          <NavLink
            to="/"
            end
            className={({ isActive }) =>
              `${linkBase} ${isActive ? linkActive : linkInactive}`
            }
            data-testid="nav-dashboard"
          >
            <LayoutDashboard className="h-4 w-4" /> Dashboard
          </NavLink>
          <NavLink
            to="/watchlist"
            className={({ isActive }) =>
              `${linkBase} ${isActive ? linkActive : linkInactive}`
            }
            data-testid="nav-watchlist"
          >
            <Star className="h-4 w-4" /> Watchlist
          </NavLink>
        </nav>

        <div className="ml-auto flex items-center gap-2 flex-1 justify-end">
          <div className="flex-1 max-w-md">
            <SearchBar />
          </div>
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
