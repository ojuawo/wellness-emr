import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { Clock, UserCheck, Loader2, Calendar, CheckCircle, Plus } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import type { Patient } from '../types';

interface Appointment {
  schedule_id: number;
  patient_id: string;
  patient_name: string;
  appointment_time: string;
  status: 'scheduled' | 'checked_in' | 'cancelled';
}

export default function DailySchedule() {
  const { currentUser } = useAuth();
  const navigate = useNavigate();
  const [schedule, setSchedule] = useState<Appointment[]>([]);
  const [allPatients, setAllPatients] = useState<Patient[]>([]);
  const [loading, setLoading] = useState(true);
  const [processingId, setProcessingId] = useState<number | null>(null);

  // New Appointment State
  const [isAdding, setIsAdding] = useState(false);
  const [newAppt, setNewAppt] = useState({ patientId: '', time: '09:00' });

  useEffect(() => {
    fetchScheduleAndPatients();
  }, []);

  const fetchScheduleAndPatients = async () => {
    try {
      const [schedRes, patRes] = await Promise.all([
        fetch(`${import.meta.env.VITE_API_URL}/schedule.php`),
        fetch(`${import.meta.env.VITE_API_URL}/patients.php`)
      ]);
      
      const schedData = await schedRes.json();
      const patData = await patRes.json();

      if (schedData.success) setSchedule(schedData.schedule);
      if (Array.isArray(patData)) setAllPatients(patData);
    } catch (err) {
      console.error("Failed to fetch data", err);
    } finally {
      setLoading(false);
    }
  };

  const handleAddAppointment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAppt.patientId) return alert("Please select a patient.");
    setIsAdding(true);

    // Combine today's date with the selected time for MySQL DATETIME
    const today = new Date().toISOString().split('T')[0];
    const appointmentTime = `${today} ${newAppt.time}:00`;

    try {
      const res = await fetch(`${import.meta.env.VITE_API_URL}/schedule.php`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'create',
          patient_id: newAppt.patientId,
          appointment_time: appointmentTime
        })
      });
      if (res.ok) {
        setNewAppt({ patientId: '', time: '09:00' });
        fetchScheduleAndPatients(); // Refresh the list
      }
    } catch (err) {
      console.error("Failed to add appointment", err);
    } finally {
      setIsAdding(false);
    }
  };

  const handleCheckIn = async (appointment: Appointment) => {
    setProcessingId(appointment.schedule_id);
    try {
      const sessionRes = await fetch(`${import.meta.env.VITE_API_URL}/sessions.php`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ patient_id: appointment.patient_id, doctor_id: currentUser?.id })
      });
      const sessionData = await sessionRes.json();

      if (sessionData.success) {
        await fetch(`${import.meta.env.VITE_API_URL}/schedule.php`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'update_status', schedule_id: appointment.schedule_id, status: 'checked_in' })
        });
        navigate(`/patient/${appointment.patient_id}`);
      }
    } catch (err) {
      console.error("Check-in failed", err);
    } finally {
      setProcessingId(null);
    }
  };

  if (loading) return <div className="p-8 flex justify-center"><Loader2 className="animate-spin text-clinical-blue h-8 w-8" /></div>;

  return (
    <div className="p-8 max-w-5xl mx-auto pb-24">
      <div className="flex justify-between items-center mb-8 border-b pb-6">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-blue-100 text-clinical-blue rounded-lg">
            <Calendar className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-3xl font-bold text-gray-900 tracking-tight">Daily Schedule</h1>
            <p className="text-gray-500 mt-1">Manage today's appointments and check-ins.</p>
          </div>
        </div>
      </div>

      {/* NEW: ADD APPOINTMENT FORM */}
      <div className="bg-white p-5 rounded-xl shadow-sm border border-gray-200 mb-8">
        <h3 className="text-sm font-bold text-gray-700 mb-3 flex items-center gap-2"><Plus className="h-4 w-4 text-clinical-blue" /> Add Patient to Today's Queue</h3>
        <form onSubmit={handleAddAppointment} className="flex flex-col md:flex-row gap-4 items-end">
          <div className="flex-1 w-full">
            <label className="block text-xs font-medium text-gray-500 uppercase mb-1">Select Patient</label>
            <select 
              required
              className="w-full p-2.5 border border-gray-300 rounded-lg text-sm outline-none focus:ring-2 focus:ring-clinical-blue"
              value={newAppt.patientId}
              onChange={(e) => setNewAppt({...newAppt, patientId: e.target.value})}
            >
              <option value="">-- Choose a Patient --</option>
              {allPatients.map(p => (
                <option key={p.id} value={p.id}>{p.name} (DOB: {p.dob ? new Date(p.dob).toLocaleDateString() : 'N/A'})</option>
              ))}
            </select>
          </div>
          <div className="w-full md:w-48">
            <label className="block text-xs font-medium text-gray-500 uppercase mb-1">Time</label>
            <input 
              type="time" 
              required
              className="w-full p-2.5 border border-gray-300 rounded-lg text-sm outline-none focus:ring-2 focus:ring-clinical-blue"
              value={newAppt.time}
              onChange={(e) => setNewAppt({...newAppt, time: e.target.value})}
            />
          </div>
          <button 
            type="submit" 
            disabled={isAdding}
            className="w-full md:w-auto bg-clinical-dark text-white px-6 py-2.5 rounded-lg font-bold text-sm hover:bg-black transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
          >
            {isAdding ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Add to Schedule'}
          </button>
        </form>
      </div>

      {/* SCHEDULE LIST */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="p-5 border-b bg-gray-50 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Clock className="text-gray-500" size={20} />
            <h2 className="text-lg font-bold text-gray-800">Today's Appointments</h2>
          </div>
        </div>

        <div className="divide-y divide-gray-100">
          {schedule.length === 0 ? (
            <div className="p-12 text-center text-gray-500">
              <Calendar className="h-12 w-12 text-gray-300 mx-auto mb-3" />
              <p>No patients are scheduled for today.</p>
            </div>
          ) : (
            schedule.map(appt => {
              const apptTime = new Date(appt.appointment_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
              return (
                <div key={appt.schedule_id} className="p-5 flex justify-between items-center hover:bg-gray-50 transition-colors">
                  <div className="flex items-center gap-4">
                    <div className="w-20 text-right">
                      <span className="text-lg font-bold text-gray-800">{apptTime}</span>
                    </div>
                    <div className="h-10 w-px bg-gray-200 hidden md:block"></div>
                    <div>
                      <p className="text-lg font-bold text-clinical-dark">{appt.patient_name}</p>
                      <p className="text-xs text-gray-500 font-mono mt-1">ID: {appt.patient_id.slice(0, 8).toUpperCase()}</p>
                    </div>
                  </div>
                  <div>
                    {appt.status === 'checked_in' ? (
                      <span className="flex items-center gap-2 text-green-600 font-bold bg-green-50 px-4 py-2 rounded-lg border border-green-100">
                        <CheckCircle size={18} /> Checked In
                      </span>
                    ) : (
                      <button onClick={() => handleCheckIn(appt)} disabled={processingId === appt.schedule_id} className="flex items-center gap-2 bg-clinical-blue text-white px-6 py-2.5 rounded-lg text-sm font-bold hover:bg-blue-800 transition-all shadow-sm disabled:opacity-50">
                        {processingId === appt.schedule_id ? <Loader2 className="h-4 w-4 animate-spin" /> : <UserCheck size={18} />} Check In
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}