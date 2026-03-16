import { useState, useEffect } from "react";
import { Link, Outlet, useLocation } from "react-router-dom";
import {
  Users,
  Search,
  Activity,
  LogOut,
  User,
  Menu,
  X,
  DollarSign,
  Calendar,
  UserPlus,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import type { Patient } from "../types";

export default function Layout() {
  const { logout, currentUser } = useAuth();
  const [patients, setPatients] = useState<Patient[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const location = useLocation();

  const isFinancialStaff = currentUser?.role === "admin";

  useEffect(() => {
    const fetchSidebarPatients = async () => {
      try {
        const res = await fetch(`${import.meta.env.VITE_API_URL}/patients.php`);
        if (res.ok) {
          const data = await res.json();
          setPatients(data);
        }
      } catch (err) {
        console.error("Failed to fetch sidebar patients", err);
      }
    };
    fetchSidebarPatients();
  }, [location.pathname]);

  useEffect(() => {
    setIsSidebarOpen(false);
  }, [location.pathname]);

  const filteredPatients = patients.filter((p) =>
    p.name.toLowerCase().includes(searchTerm.toLowerCase()),
  );

  return (
    <div className="flex h-screen bg-clinical-gray font-sans text-clinical-dark overflow-hidden">
      {/* Mobile Header */}
      <div className="md:hidden fixed top-0 left-0 right-0 h-16 bg-white border-b border-gray-200 z-20 flex items-center justify-between px-4">
        <div className="flex items-center gap-2">
          <Activity className="text-clinical-blue h-6 w-6" />
          <h1 className="text-xl font-bold tracking-tight">Wellness EMR</h1>
        </div>
        <button
          onClick={() => setIsSidebarOpen(true)}
          className="p-2 text-gray-600 hover:bg-gray-100 rounded-md"
        >
          <Menu className="h-6 w-6" />
        </button>
      </div>

      {isSidebarOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-30 md:hidden transition-opacity"
          onClick={() => setIsSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`
        fixed md:static inset-y-0 left-0 z-40 w-72 bg-white border-r border-gray-200 flex flex-col shrink-0 
        transform transition-transform duration-300 ease-in-out
        ${isSidebarOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"}
      `}
      >
        <div className="p-4 border-b border-gray-200 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Activity className="text-clinical-blue h-6 w-6" />
            <h1 className="text-xl font-bold tracking-tight">Wellness EMR</h1>
          </div>
          <button
            onClick={() => setIsSidebarOpen(false)}
            className="md:hidden p-1 text-gray-500 hover:bg-gray-100 rounded-md"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-4 border-b border-gray-100">
          <div className="relative">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search patients..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-4 py-2 bg-gray-50 border border-gray-200 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-clinical-blue transition-shadow"
            />
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto p-3 space-y-1">
          {/* Main App Navigation */}
          <Link
            to="/"
            className={`flex items-center gap-3 px-3 py-2.5 rounded-md transition-colors ${location.pathname === "/" ? "bg-blue-50 text-clinical-blue font-medium" : "text-gray-600 hover:bg-gray-50"}`}
          >
            <Users className="h-5 w-5" /> <span>Dashboard</span>
          </Link>
          <Link
            to="/intake"
            className={`flex items-center gap-3 px-3 py-2.5 rounded-md transition-colors ${location.pathname === "/intake" ? "bg-blue-50 text-clinical-blue font-medium" : "text-gray-600 hover:bg-gray-50"}`}
          >
            <UserPlus className="h-5 w-5" /> <span>Patient Intake</span>
          </Link>
          <Link
            to="/schedule"
            className={`flex items-center gap-3 px-3 py-2.5 rounded-md transition-colors ${location.pathname === "/schedule" ? "bg-blue-50 text-clinical-blue font-medium" : "text-gray-600 hover:bg-gray-50"}`}
          >
            <Calendar className="h-5 w-5" /> <span>Daily Schedule</span>
          </Link>

          {/* Protected Financial Route */}
          {isFinancialStaff && (
            <Link
              to="/billing"
              className={`flex items-center gap-3 px-3 py-2.5 rounded-md transition-colors ${location.pathname === "/billing" ? "bg-green-50 text-green-700 font-medium" : "text-gray-600 hover:bg-gray-50"}`}
            >
              <DollarSign className="h-5 w-5" /> <span>Billing Queue</span>
            </Link>
          )}

          <div className="pt-4 pb-1">
            <p className="px-3 text-xs font-semibold text-gray-400 uppercase tracking-wider">
              Active Patients
            </p>
          </div>

          {filteredPatients.map((patient) => {
            const isActive = location.pathname === `/patient/${patient.id}`;
            return (
              <Link
                key={patient.id}
                to={`/patient/${patient.id}`}
                className={`flex items-center gap-3 px-3 py-2 rounded-md transition-colors text-sm ${isActive ? "bg-clinical-blue text-white shadow-sm" : "text-gray-700 hover:bg-gray-50"}`}
              >
                <User
                  className={`h-4 w-4 ${isActive ? "text-blue-200" : "text-gray-400"}`}
                />
                <span className="truncate">{patient.name}</span>
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-gray-200 bg-gray-50">
          <div className="flex items-center justify-between">
            <div className="flex flex-col">
              <span className="text-sm font-semibold text-gray-900 truncate max-w-[150px]">
                {currentUser?.email}
              </span>
              <span className="text-xs text-gray-500 capitalize">
                {currentUser?.role}
              </span>
            </div>
            <button
              onClick={logout}
              className="text-gray-400 hover:text-red-600 transition-colors p-1 rounded-md hover:bg-white"
            >
              <LogOut className="h-5 w-5" />
            </button>
          </div>
        </div>
      </aside>

      <main className="flex-1 overflow-y-auto relative pt-16 md:pt-0">
        <Outlet />
      </main>
    </div>
  );
}
