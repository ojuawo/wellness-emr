import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import type{ Patient, ClinicalRecord } from '../types';
import { Loader2, Printer } from 'lucide-react';

// Import our modular components
import InvoicePrintView from './InvoicePrintView';
import TreatmentLedger from './TreatmentLedger';
import ClinicalEntryForm from './ClinicalEntryForm';

export default function PatientDashboard() {
  const { patientId } = useParams<{ patientId: string }>();
  const { currentUser } = useAuth();
  
  const [patient, setPatient] = useState<Patient | null>(null);
  const [records, setRecords] = useState<ClinicalRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [showInvoice, setShowInvoice] = useState(false);
  const [sessions, setSessions] = useState<any[]>([]);

 const fetchData = async () => {
    if (!patientId) return;
    try {
      // Fetch Patient Data
      const pRes = await fetch(`${import.meta.env.VITE_API_URL}/patients.php?id=${patientId}`);
      if (pRes.ok) setPatient(await pRes.json());

      // Fetch Clinical Records
      const rRes = await fetch(`${import.meta.env.VITE_API_URL}/records.php?patient_id=${patientId}`);
      if (rRes.ok) setRecords(await rRes.json());

      // NEW: Fetch Billed Sessions for accurate financial math
      const sRes = await fetch(`${import.meta.env.VITE_API_URL}/patient_invoices.php?patient_id=${patientId}`);
      if (sRes.ok) {
        const sData = await sRes.json();
        if (sData.success) setSessions(sData.sessions);
      }
    } catch (err) {
      console.error("Fetch error", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setLoading(true);
    fetchData();
  }, [patientId]);

  // NEW MATH: Calculate balance from completed/billed sessions, not individual records
  const totalCharge = sessions.reduce((sum, s) => sum + (Number(s.total_charge) || 0), 0);
  const totalPaid = sessions.reduce((sum, s) => sum + (Number(s.total_paid) || 0), 0);
  const totalBalance = totalCharge - totalPaid;
  
  const isClinicalStaff = currentUser?.role === 'doctor' || currentUser?.role === 'admin';

  if (loading) return <div className="p-8 flex justify-center"><Loader2 className="animate-spin text-clinical-blue h-8 w-8" /></div>;
  if (!patient) return <div className="p-8 text-red-500">Patient not found.</div>;

  // ==========================================
  // UPDATED INVOICE RENDER: Notice how clean this is now!
  // ==========================================
  if (showInvoice) {
    return (
      <InvoicePrintView 
        patient={patient} 
        onClose={() => setShowInvoice(false)} 
      />
    );
  }

  // ==========================================
  // STANDARD DASHBOARD VIEW
  // ==========================================
  return (
    <div className="p-8 max-w-7xl mx-auto pb-24">
      <div className="mb-8">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 border-b pb-6 gap-4">
          <div>
            <h2 className="text-3xl font-bold text-clinical-dark flex items-center gap-3">
              {patient.name} <span className="text-sm font-normal text-gray-400 bg-gray-100 px-2 py-1 rounded-md">ID: {patient.id?.slice(0,6)}</span>
            </h2>
            <p className="text-gray-600 mt-1">
              {patient.gender} • DOB: {patient.dob ? new Date(patient.dob).toLocaleDateString() : 'N/A'} • {patient.cellPhone}
            </p>
          </div>
          
          <div className="flex flex-col items-end gap-3 bg-gray-50 p-4 rounded-xl border border-gray-200">
            <div className="text-right">
              <span className="text-xs font-bold text-gray-400 uppercase tracking-wider block mb-1">Total Outstanding</span>
              <span className={`text-3xl font-bold tracking-tight ${totalBalance > 0 ? 'text-red-600' : 'text-green-600'}`}>
                {totalBalance < 0 ? `-₦${Math.abs(totalBalance).toLocaleString()}` : `₦${totalBalance.toLocaleString()}`}
              </span>
            </div>
            <button 
              onClick={() => setShowInvoice(true)}
              className="flex items-center gap-2 px-4 py-2 bg-white border border-gray-300 text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-50 hover:text-clinical-blue transition-colors shadow-sm"
            >
              <Printer className="h-4 w-4" /> View / Print Invoice
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 border-t-4 border-t-red-400">
            <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-1">Chief Complaint</p>
            <p className="text-sm text-gray-800">{patient.majorComplaint || 'Not specified'}</p>
          </div>
          <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 border-t-4 border-t-orange-400">
            <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-1">Pain Areas</p>
            <div className="flex flex-wrap gap-1 mt-1">
              {patient.painAreas && patient.painAreas.length > 0 ? patient.painAreas.map((area: string) => (
                <span key={area} className="text-xs bg-orange-50 text-orange-700 px-2 py-1 rounded-full border border-orange-100">{area}</span>
              )) : <span className="text-sm text-gray-500">None marked</span>}
            </div>
          </div>
          <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 border-t-4 border-t-blue-400">
            <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-1">Medical Conditions</p>
            <div className="flex flex-wrap gap-1 mt-1">
              {patient.conditions && patient.conditions.length > 0 ? patient.conditions.map((cond: string) => (
                <span key={cond} className="text-xs bg-blue-50 text-clinical-blue px-2 py-1 rounded-full border border-blue-100">{cond}</span>
              )) : <span className="text-sm text-gray-500">None marked</span>}
            </div>
          </div>
        </div>
      </div>

      {isClinicalStaff && currentUser && (
        <ClinicalEntryForm 
          patientId={patient.id} 
          doctorId={currentUser.id} 
          onSuccess={fetchData} 
        />
      )}

      <TreatmentLedger records={records} isClinicalStaff={isClinicalStaff} />
    </div>
  );
}