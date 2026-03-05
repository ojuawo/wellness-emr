import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { UserPlus, ChevronRight, Activity, Loader2 } from 'lucide-react';
import type { Patient } from '../types';

export default function PatientDirectory() {
  const [patients, setPatients] = useState<Patient[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchPatients = async () => {
      try {
        const response = await fetch(`${import.meta.env.VITE_API_URL}/patients.php`);
        if (response.ok) {
          const data = await response.json();
          setPatients(data);
        } else {
          console.error("Failed to fetch patients");
        }
      } catch (error) {
        console.error("Network error:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchPatients();
  }, []);

  if (loading) {
    return (
      <div className="p-8 flex justify-center">
        <Loader2 className="animate-spin text-clinical-blue h-8 w-8" />
      </div>
    );
  }

  return (
    <div className="p-8 max-w-6xl mx-auto">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h2 className="text-2xl font-bold text-clinical-dark">Patient Directory</h2>
          <p className="text-gray-500 text-sm mt-1">Select a patient to view or update their clinical records.</p>
        </div>
        <Link 
          to="/intake"
          className="flex items-center gap-2 bg-clinical-blue text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors font-medium"
        >
          <UserPlus className="h-4 w-4" />
          New Patient
        </Link>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {patients.length === 0 ? (
          <div className="col-span-full py-12 text-center text-gray-500 bg-gray-50 rounded-xl border border-dashed border-gray-200">
            No patients registered yet. Click "New Patient" to begin.
          </div>
        ) : (
          patients.map(patient => (
            <Link 
              key={patient.id} 
              to={`/patient/${patient.id}`}
              className="bg-white p-5 rounded-xl shadow-sm border border-gray-100 hover:shadow-md hover:border-clinical-blue transition-all group flex flex-col justify-between"
            >
              <div>
                <div className="flex justify-between items-start mb-2">
                  <h3 className="font-semibold text-lg text-gray-900 group-hover:text-clinical-blue transition-colors">
                    {patient.name}
                  </h3>
                  <Activity className="h-5 w-5 text-gray-300 group-hover:text-clinical-blue transition-colors" />
                </div>
                <div className="space-y-1 text-sm text-gray-500">
                  {/* Handle null checks gracefully if data is missing from MySQL */}
                  <p>DOB: {patient.dob ? new Date(patient.dob).toLocaleDateString() : 'N/A'}</p>
                  <p>Gender: {patient.gender || 'N/A'}</p>
                  <p className="text-xs text-gray-400 mt-2 font-mono">ID: {patient.id.slice(0, 8)}</p>
                </div>
              </div>
              <div className="mt-4 pt-4 border-t border-gray-50 flex items-center justify-between text-sm font-medium text-clinical-blue opacity-0 group-hover:opacity-100 transition-opacity">
                View Clinical File <ChevronRight className="h-4 w-4" />
              </div>
            </Link>
          ))
        )}
      </div>
    </div>
  );
}