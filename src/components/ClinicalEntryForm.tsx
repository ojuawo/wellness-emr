import { useState, useRef, useEffect } from 'react';
import { Plus, Loader2, Activity, DollarSign, PlayCircle, CheckCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import AnatomicalCanvas from './AnatomicalCanvas';
import type { CanvasHandle } from './AnatomicalCanvas';
import GymRehabForm from './GymRehabForm';
import bodyChartImage from '../assets/body-chart.png';

interface Props {
  patientId: string;
  doctorId: string;
  onSuccess: () => void;
}

export default function ClinicalEntryForm({ patientId, doctorId, onSuccess }: Props) {
  const { currentUser } = useAuth();
  const isDoctor = currentUser?.role === 'doctor';

  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [isCheckingSession, setIsCheckingSession] = useState(true);
  
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [recordType, setRecordType] = useState<'treatment' | 'xray' | 'exam' | 'chart' | 'rehab'>('treatment');
  const [newRecord, setNewRecord] = useState({ codes: '', subluxations: '', notes: '', charge: '', paid: '' });
  const [file, setFile] = useState<File | null>(null);
  const canvasRef = useRef<CanvasHandle>(null);

  // Check for an active session when the component loads
  useEffect(() => {
    const checkActiveSession = async () => {
      try {
        const res = await fetch(`${import.meta.env.VITE_API_URL}/sessions.php?patient_id=${patientId}`);
        const data = await res.json();
        if (data && data.id) {
          setActiveSessionId(data.id);
        }
      } catch (err) {
        console.error("Failed to check session", err);
      } finally {
        setIsCheckingSession(false);
      }
    };
    checkActiveSession();
  }, [patientId]);

  const startNewSession = async () => {
    setIsCheckingSession(true);
    try {
      const res = await fetch(`${import.meta.env.VITE_API_URL}/sessions.php`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ patient_id: patientId, doctor_id: doctorId })
      });
      const data = await res.json();
      if (data.success) setActiveSessionId(data.session_id);
    } catch (err) {
      console.error("Failed to start session", err);
    } finally {
      setIsCheckingSession(false);
    }
  };

  const endSessionForBilling = async () => {
    if (!activeSessionId) return;
    try {
      await fetch(`${import.meta.env.VITE_API_URL}/sessions.php`, {
        method: 'POST', // Changed from PATCH
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'update', id: activeSessionId, status: 'pending_billing' }) // Added action
      });
      setActiveSessionId(null);
      onSuccess();
    } catch (err) {
      console.error("Failed to end session", err);
    }
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      let contentUrl = '';
      
      if ((recordType === 'xray' && file) || (recordType === 'chart' && canvasRef.current)) {
        const formData = new FormData();
        formData.append('patient_id', patientId);
        formData.append('record_type', recordType);

        if (recordType === 'xray' && file) {
          formData.append('clinical_file', file);
        } else if (recordType === 'chart' && canvasRef.current) {
          const chartBlob = await canvasRef.current.getBlob();
          if (chartBlob) formData.append('clinical_file', chartBlob, `chart_${Date.now()}.png`);
        }

        const uploadRes = await fetch(`${import.meta.env.VITE_API_URL}/upload.php`, { method: 'POST', body: formData });
        const uploadData = await uploadRes.json();
        
        if (uploadData.success) {
          contentUrl = uploadData.url;
        } else {
          alert("Image upload failed.");
          setIsSubmitting(false);
          return; 
        }
      }

      const payload = {
        patientId, doctorId, sessionId: activeSessionId, type: recordType,
        treatmentCodes: newRecord.codes.split(',').map(c => c.trim()).filter(c => c),
        subluxations: newRecord.subluxations, notes: newRecord.notes,
        charge: isDoctor ? 0 : (Number(newRecord.charge) || 0), // Doctors cannot add charge
        paid: isDoctor ? 0 : (Number(newRecord.paid) || 0),     // Doctors cannot add paid
        content: contentUrl
      };

      const res = await fetch(`${import.meta.env.VITE_API_URL}/records.php`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (res.ok) {
        setNewRecord({ codes: '', subluxations: '', notes: '', charge: '', paid: '' });
        setFile(null);
        setRecordType('treatment');
        if (canvasRef.current) canvasRef.current.clear();
        onSuccess(); 
      } else {
        alert("Failed to save clinical record.");
      }
    } catch (error) {
      console.error("Failed to save record:", error);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isCheckingSession) {
    return <div className="p-6 flex justify-center"><Loader2 className="animate-spin text-clinical-blue h-6 w-6" /></div>;
  }

  // If there is no active session, force the user to start one
  if (!activeSessionId) {
    return (
      <div className="bg-white p-8 rounded-xl shadow-sm border border-gray-200 mb-8 text-center">
        <Activity className="h-12 w-12 text-gray-300 mx-auto mb-4" />
        <h3 className="text-xl font-bold text-gray-800 mb-2">No Active Clinical Session</h3>
        <p className="text-gray-500 mb-6 text-sm">A patient session must be started before adding clinical entries or gym rehab data.</p>
        <button onClick={startNewSession} className="bg-clinical-blue text-white px-6 py-3 rounded-lg font-bold flex items-center justify-center gap-2 mx-auto hover:bg-blue-800 transition-colors">
          <PlayCircle className="h-5 w-5" /> Start New Session
        </button>
      </div>
    );
  }

  return (
    <div className="bg-white p-6 rounded-xl shadow-sm border border-green-200 shadow-green-50/50 mb-8 relative">
      <div className="absolute top-0 right-0 bg-green-100 text-green-800 text-xs font-bold px-3 py-1 rounded-bl-lg rounded-tr-xl flex items-center gap-1">
        <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></span>
        SESSION ACTIVE
      </div>

      <div className="flex justify-between items-center mb-4 border-b pb-2 mt-2">
        <div className="flex items-center gap-2">
          <Activity className="h-5 w-5 text-clinical-blue" />
          <h3 className="text-lg font-semibold">New Clinical Entry</h3>
        </div>
      </div>
      
      <div className="mb-4">
        <label className="block text-xs font-bold text-gray-700 uppercase mb-1">Record Type</label>
        <select className="w-full md:w-1/3 p-2 text-sm border rounded-lg focus:ring-2 focus:ring-clinical-blue outline-none bg-gray-50 font-semibold"
          value={recordType} onChange={e => setRecordType(e.target.value as any)}>
          <option value="treatment">Standard Treatment</option>
          <option value="exam">Examination</option>
          <option value="xray">X-Ray Upload</option>
          <option value="chart">Anatomical Chart</option>
          <option value="rehab">Gym Rehabilitation Form</option>
        </select>
      </div>

      {recordType === 'rehab' ? (
        <GymRehabForm patientId={patientId} doctorId={doctorId} sessionId={activeSessionId} onSuccess={onSuccess} />
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Billing / Treatment Codes</label>
              <input type="text" placeholder="e.g. 98943 E, 97140 MAN" className="w-full p-2 text-sm border rounded focus:ring-2 focus:ring-clinical-blue outline-none"
                value={newRecord.codes} onChange={e => setNewRecord({...newRecord, codes: e.target.value})} />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Subluxations</label>
              <input type="text" placeholder="e.g. C1, T4, L5" className="w-full p-2 text-sm border rounded focus:ring-2 focus:ring-clinical-blue outline-none"
                value={newRecord.subluxations} onChange={e => setNewRecord({...newRecord, subluxations: e.target.value})} />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className={isDoctor ? "md:col-span-4" : "md:col-span-2"}>
              <label className="block text-xs font-medium text-gray-700 mb-1">Clinical Notes</label>
              <textarea rows={2} required className="w-full p-2 text-sm border rounded focus:ring-2 focus:ring-clinical-blue outline-none resize-none" placeholder="Progress notes..."
                value={newRecord.notes} onChange={e => setNewRecord({...newRecord, notes: e.target.value})} />
            </div>
            
            {/* HIDE FINANCIALS FROM DOCTOR */}
            {!isDoctor && (
              <>
                <div className="md:col-span-1">
                  <label className="block text-xs font-medium text-gray-700 mb-1 flex items-center gap-1"><DollarSign className="h-3 w-3"/> Charge (₦)</label>
                  <input type="number" min="0" className="w-full p-2 text-sm border rounded focus:ring-2 focus:ring-clinical-blue outline-none"
                    value={newRecord.charge} onChange={e => setNewRecord({...newRecord, charge: e.target.value})} />
                </div>
                <div className="md:col-span-1">
                  <label className="block text-xs font-medium text-gray-700 mb-1 flex items-center gap-1"><DollarSign className="h-3 w-3"/> Paid (₦)</label>
                  <input type="number" min="0" className="w-full p-2 text-sm border rounded focus:ring-2 focus:ring-clinical-blue outline-none"
                    value={newRecord.paid} onChange={e => setNewRecord({...newRecord, paid: e.target.value})} />
                </div>
              </>
            )}
          </div>

          <div className="w-full pt-4">
            {recordType === 'chart' && (
              <div className="mb-4">
                <AnatomicalCanvas ref={canvasRef} backgroundImageUrl={bodyChartImage} />
              </div>
            )}
            
            <div className="flex justify-between items-center">
              {recordType === 'xray' ? (
                <input type="file" accept="image/*" onChange={(e) => setFile(e.target.files?.[0] || null)} className="text-sm" />
              ) : <div />}
              
              <button type="submit" disabled={isSubmitting} className="flex items-center gap-2 bg-clinical-dark text-white px-6 py-2 rounded-lg hover:bg-black disabled:opacity-50 transition-colors text-sm font-medium">
                {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
                Save Entry to Session
              </button>
            </div>
          </div>
        </form>
      )}

      {/* DOCTOR ACTION: Finish Session */}
      <div className="mt-8 pt-4 border-t border-gray-200 flex justify-end">
        <button onClick={endSessionForBilling} className="text-sm font-bold text-gray-600 flex items-center gap-2 hover:text-green-600 transition-colors px-4 py-2 border border-gray-300 hover:border-green-600 rounded-lg">
          <CheckCircle className="h-4 w-4" /> Finish Session & Send to Billing
        </button>
      </div>
    </div>
  );
}