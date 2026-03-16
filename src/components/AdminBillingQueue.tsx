import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { Loader2, DollarSign, FileText, CheckCircle, AlertCircle } from 'lucide-react';

interface PendingSession {
  id: string;
  patient_id: string;
  patient_name: string;
  created_at: string;
  records: any[];
}

export default function AdminBillingQueue() {
  const { currentUser } = useAuth();
  const [sessions, setSessions] = useState<PendingSession[]>([]);
  const [loading, setLoading] = useState(true);
  const [processingId, setProcessingId] = useState<string | null>(null);

  // State for the active billing inputs
  const [billingData, setBillingData] = useState<Record<string, { charge: string, paid: string }>>({});

  const fetchQueue = async () => {
    try {
      const res = await fetch(`${import.meta.env.VITE_API_URL}/billing_queue.php`);
      const data = await res.json();
      if (data.success) {
        setSessions(data.sessions);
        
        // Initialize billing input state for each session
        const initialBillingState: any = {};
        data.sessions.forEach((s: PendingSession) => {
          initialBillingState[s.id] = { charge: '', paid: '' };
        });
        setBillingData(initialBillingState);
      }
    } catch (err) {
      console.error("Failed to fetch billing queue", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchQueue();
  }, []);

  const handleFinalize = async (sessionId: string) => {
    const charge = Number(billingData[sessionId]?.charge) || 0;
    const paid = Number(billingData[sessionId]?.paid) || 0;
    
    if (charge === 0) {
      alert("Please enter a total charge for this session before finalizing.");
      return;
    }

    setProcessingId(sessionId);
    try {
      const res = await fetch(`${import.meta.env.VITE_API_URL}/sessions.php`, {
        method: 'POST', // Changed from PATCH
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'update', // Added action
          id: sessionId,
          status: 'completed',
          total_charge: charge,
          total_paid: paid
        })
      });

      if (res.ok) {
        // Remove the session from the queue
        setSessions(prev => prev.filter(s => s.id !== sessionId));
      }
    } catch (err) {
      console.error("Failed to finalize billing", err);
      alert("Network error.");
    } finally {
      setProcessingId(null);
    }
  };

  if (currentUser?.role !== 'admin' && currentUser?.role !== 'receptionist') {
    return <div className="p-8 text-red-500 font-bold">Unauthorized Access. Financial personnel only.</div>;
  }

  if (loading) return <div className="p-8 flex justify-center"><Loader2 className="animate-spin text-clinical-blue h-8 w-8" /></div>;

  return (
    <div className="p-8 max-w-7xl mx-auto pb-24">
      <div className="flex items-center gap-3 mb-8 border-b pb-6">
        <div className="p-3 bg-green-100 text-green-700 rounded-lg">
          <DollarSign className="h-6 w-6" />
        </div>
        <div>
          <h1 className="text-3xl font-bold text-gray-900 tracking-tight">Billing Queue</h1>
          <p className="text-gray-500 mt-1">Pending sessions awaiting financial review and invoicing.</p>
        </div>
      </div>

      {sessions.length === 0 ? (
        <div className="bg-white p-12 rounded-xl border border-gray-200 text-center shadow-sm">
          <CheckCircle className="h-12 w-12 text-green-500 mx-auto mb-4" />
          <h3 className="text-xl font-bold text-gray-800">Queue is Clear</h3>
          <p className="text-gray-500 mt-2">All clinical sessions have been billed.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6">
          {sessions.map(session => (
            <div key={session.id} className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden flex flex-col md:flex-row">
              
              {/* Left Side: Clinical Summary */}
              <div className="p-6 border-b md:border-b-0 md:border-r border-gray-200 flex-1 bg-gray-50">
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <h3 className="text-xl font-bold text-clinical-dark">{session.patient_name}</h3>
                    <p className="text-xs text-gray-500 font-mono mt-1">Session ID: {session.id}</p>
                    <p className="text-sm text-gray-600 mt-1">{new Date(session.created_at).toLocaleString()}</p>
                  </div>
                  <span className="bg-yellow-100 text-yellow-800 text-xs font-bold px-3 py-1 rounded-full flex items-center gap-1">
                    <AlertCircle className="h-3 w-3" /> Pending Billing
                  </span>
                </div>

                <div className="space-y-3 mt-4">
                  <h4 className="text-sm font-bold text-gray-700 flex items-center gap-2">
                    <FileText className="h-4 w-4" /> Services Rendered
                  </h4>
                  {session.records.length === 0 ? (
                    <p className="text-sm text-gray-500 italic">No clinical records attached to this session.</p>
                  ) : (
                    <ul className="space-y-2">
                      {session.records.map((rec, i) => (
                        <li key={i} className="bg-white p-3 rounded border text-sm flex flex-col">
                          <span className="font-bold text-gray-800 uppercase text-xs mb-1">{rec.type}</span>
                          <span className="text-gray-600">{rec.treatmentCodes?.join(', ') || 'Consultation'}</span>
                          {rec.type === 'rehab' && <span className="text-blue-600 text-xs font-bold mt-1">Gym Rehab Form Attached</span>}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>

              {/* Right Side: Financial Input */}
              <div className="p-6 w-full md:w-96 flex flex-col justify-center bg-white">
                <h4 className="text-sm font-bold text-gray-400 uppercase tracking-wider mb-4">Assign Ledger Values</h4>
                
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Total Session Charge (₦)</label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                        <span className="text-gray-500 sm:text-sm">₦</span>
                      </div>
                      <input 
                        type="number" min="0" 
                        className="block w-full pl-8 pr-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none transition-all"
                        value={billingData[session.id]?.charge || ''}
                        onChange={e => setBillingData({...billingData, [session.id]: { ...billingData[session.id], charge: e.target.value }})}
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Amount Paid Now (₦)</label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                        <span className="text-gray-500 sm:text-sm">₦</span>
                      </div>
                      <input 
                        type="number" min="0" 
                        className="block w-full pl-8 pr-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none transition-all"
                        value={billingData[session.id]?.paid || ''}
                        onChange={e => setBillingData({...billingData, [session.id]: { ...billingData[session.id], paid: e.target.value }})}
                      />
                    </div>
                  </div>

                  <button 
                    onClick={() => handleFinalize(session.id)}
                    disabled={processingId === session.id}
                    className="w-full mt-4 bg-green-600 text-white py-3 rounded-lg font-bold flex items-center justify-center gap-2 hover:bg-green-700 transition-colors disabled:opacity-50"
                  >
                    {processingId === session.id ? <Loader2 className="h-5 w-5 animate-spin" /> : <CheckCircle className="h-5 w-5" />}
                    Finalize & Post to Ledger
                  </button>
                </div>
              </div>

            </div>
          ))}
        </div>
      )}
    </div>
  );
}