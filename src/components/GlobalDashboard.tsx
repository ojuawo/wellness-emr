import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Users, TrendingUp, AlertCircle, Clock, Loader2, UserPlus } from 'lucide-react';

interface AnalyticsData {
  totalPatients: number;
  totalRevenue: number;
  totalOutstanding: number;
  recentPatients: { id: string; name: string; created_at: string }[];
}

export default function GlobalDashboard() {
  const { currentUser } = useAuth();
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAnalytics = async () => {
      try {
        const res = await fetch(`${import.meta.env.VITE_API_URL}/analytics.php`);
        if (res.ok) {
          const json = await res.json();
          if (json.success) setData(json);
        }
      } catch (err) {
        console.error("Failed to fetch analytics", err);
      } finally {
        setLoading(false);
      }
    };
    fetchAnalytics();
  }, []);

  const isClinicalStaff = currentUser?.role === 'doctor' || currentUser?.role === 'admin';

  if (loading) {
    return <div className="p-8 flex justify-center"><Loader2 className="animate-spin text-clinical-blue h-8 w-8" /></div>;
  }

  return (
    <div className="p-8 max-w-7xl mx-auto pb-24">
      <div className="flex justify-between items-center mb-8 border-b pb-6">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Clinic Overview</h1>
          <p className="text-gray-500 mt-1">Welcome back, {currentUser?.role}.</p>
        </div>
        <Link 
          to="/intake" 
          className="flex items-center gap-2 bg-clinical-blue text-white px-6 py-2.5 rounded-lg hover:bg-blue-800 transition-colors font-medium shadow-sm"
        >
          <UserPlus className="h-4 w-4" /> New Patient
        </Link>
      </div>

      {/* KPI CARDS */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 flex items-center gap-4">
          <div className="p-4 bg-blue-50 rounded-lg text-clinical-blue">
            <Users className="h-6 w-6" />
          </div>
          <div>
            <p className="text-sm font-semibold text-gray-400 uppercase tracking-wider">Total Patients</p>
            <p className="text-3xl font-bold text-gray-900">{data?.totalPatients || 0}</p>
          </div>
        </div>

        {isClinicalStaff && (
          <>
            <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 flex items-center gap-4">
              <div className="p-4 bg-green-50 rounded-lg text-green-600">
                <TrendingUp className="h-6 w-6" />
              </div>
              <div>
                <p className="text-sm font-semibold text-gray-400 uppercase tracking-wider">Total Revenue</p>
                <p className="text-3xl font-bold text-gray-900">₦{data?.totalRevenue.toLocaleString()}</p>
              </div>
            </div>

            <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 flex items-center gap-4">
              <div className="p-4 bg-red-50 rounded-lg text-red-600">
                <AlertCircle className="h-6 w-6" />
              </div>
              <div>
                <p className="text-sm font-semibold text-gray-400 uppercase tracking-wider">Outstanding A/R</p>
                <p className="text-3xl font-bold text-gray-900">₦{data?.totalOutstanding.toLocaleString()}</p>
              </div>
            </div>
          </>
        )}
      </div>

      {/* RECENT ACTIVITY */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="flex items-center gap-2 p-5 border-b bg-gray-50">
          <Clock className="h-5 w-5 text-gray-500" />
          <h3 className="text-lg font-semibold text-gray-800">Recently Added Patients</h3>
        </div>
        <div className="divide-y divide-gray-100">
          {data?.recentPatients && data.recentPatients.length > 0 ? (
            data.recentPatients.map(patient => (
              <div key={patient.id} className="p-5 flex justify-between items-center hover:bg-gray-50 transition-colors">
                <div>
                  <p className="font-semibold text-gray-900">{patient.name}</p>
                  <p className="text-xs text-gray-500 mt-1">
                    Registered: {new Date(patient.created_at).toLocaleDateString()}
                  </p>
                </div>
                <Link 
                  to={`/patient/${patient.id}`}
                  className="px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-white hover:text-clinical-blue transition-colors"
                >
                  View Chart
                </Link>
              </div>
            ))
          ) : (
            <div className="p-8 text-center text-gray-500">No recent activity found.</div>
          )}
        </div>
      </div>
    </div>
  );
}