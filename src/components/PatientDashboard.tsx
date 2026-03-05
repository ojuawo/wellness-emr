import { useState, useEffect, useRef } from 'react';
import { useParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import type { Patient, ClinicalRecord } from '../types';
import Zoom from 'react-medium-image-zoom';
import 'react-medium-image-zoom/dist/styles.css';
import { Plus, Loader2, Activity, DollarSign, FileText } from 'lucide-react';
import AnatomicalCanvas from './AnatomicalCanvas';
import type { CanvasHandle } from './AnatomicalCanvas';
import bodyChartImage from '../assets/body-chart.png';

export default function PatientDashboard() {
  const { patientId } = useParams<{ patientId: string }>();
  const { currentUser } = useAuth();
  
  const [patient, setPatient] = useState<Patient | null>(null);
  const [records, setRecords] = useState<ClinicalRecord[]>([]);
  const [loading, setLoading] = useState(true);
  
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [recordType, setRecordType] = useState<'treatment' | 'xray' | 'exam' | 'chart'>('treatment');
  const [newRecord, setNewRecord] = useState({
    codes: '', subluxations: '', notes: '', charge: '', paid: ''
  });
  
  const [file, setFile] = useState<File | null>(null);
  const canvasRef = useRef<CanvasHandle>(null);

  const fetchData = async () => {
    if (!patientId) return;
    try {
      const pRes = await fetch(`${import.meta.env.VITE_API_URL}/patients.php?id=${patientId}`);
      if (pRes.ok) setPatient(await pRes.json());

      const rRes = await fetch(`${import.meta.env.VITE_API_URL}/records.php?patient_id=${patientId}`);
      if (rRes.ok) setRecords(await rRes.json());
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

  const handleAddRecord = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!patientId || !currentUser) return;
    setIsSubmitting(true);

    try {
      let contentUrl = '';
      
      if ((recordType === 'xray' && file) || (recordType === 'chart' && canvasRef.current)) {
        const formData = new FormData();
        
        // Append routing metadata for the PHP script
        formData.append('patient_id', patientId);
        formData.append('record_type', recordType);

        if (recordType === 'xray' && file) {
          formData.append('clinical_file', file);
        } else if (recordType === 'chart' && canvasRef.current) {
          const chartBlob = await canvasRef.current.getBlob();
          if (chartBlob) {
            formData.append('clinical_file', chartBlob, `chart_${Date.now()}.png`);
          }
        }

        const uploadRes = await fetch(`${import.meta.env.VITE_API_URL}/upload.php`, {
          method: 'POST',
          body: formData
        });
        
        const uploadData = await uploadRes.json();
        if (uploadData.success) {
          contentUrl = uploadData.url;
        } else {
          alert("Image upload failed: " + (uploadData.error || 'Unknown error'));
          setIsSubmitting(false);
          return; 
        }
      }

      // 3. Save the ledger entry to MySQL
      const treatmentCodes = newRecord.codes.split(',').map(c => c.trim()).filter(c => c);

      const payload = {
        patientId,
        doctorId: currentUser.id,
        type: recordType,
        treatmentCodes,
        subluxations: newRecord.subluxations,
        notes: newRecord.notes,
        charge: Number(newRecord.charge) || 0,
        paid: Number(newRecord.paid) || 0,
        content: contentUrl
      };

      const res = await fetch(`${import.meta.env.VITE_API_URL}/records.php`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (res.ok) {
        setNewRecord({ codes: '', subluxations: '', notes: '', charge: '', paid: '' });
        setFile(null);
        setRecordType('treatment');
        if (canvasRef.current) canvasRef.current.clear();
        fetchData();
      } else {
        alert("Failed to save clinical record.");
      }
    } catch (error) {
      console.error("Failed to save record:", error);
      alert("Network error while saving.");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (loading) return <div className="p-8 flex justify-center"><Loader2 className="animate-spin text-clinical-blue h-8 w-8" /></div>;
  if (!patient) return <div className="p-8 text-red-500">Patient not found.</div>;

  return (
    <div className="p-8 max-w-7xl mx-auto pb-24">
      {/* PATIENT SUMMARY */}
      <div className="mb-8">
        <div className="flex justify-between items-start mb-4 border-b pb-4">
          <div>
            <h2 className="text-3xl font-bold text-clinical-dark flex items-center gap-3">
              {patient.name} <span className="text-sm font-normal text-gray-400 bg-gray-100 px-2 py-1 rounded-md">ID: {patient.id?.slice(0,6)}</span>
            </h2>
            <p className="text-gray-600 mt-1">
              {patient.gender} • DOB: {patient.dob ? new Date(patient.dob).toLocaleDateString() : 'N/A'} • {patient.cellPhone}
            </p>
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

      {/* NEW LEDGER ENTRY FORM */}
      <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 mb-8">
        <div className="flex items-center gap-2 mb-4 border-b pb-2">
          <Activity className="h-5 w-5 text-clinical-blue" />
          <h3 className="text-lg font-semibold">New Clinical Entry</h3>
        </div>
        
        <form onSubmit={handleAddRecord} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
            <div className="md:col-span-1">
              <label className="block text-xs font-medium text-gray-700 mb-1">Type</label>
              <select className="w-full p-2 text-sm border rounded focus:ring-2 focus:ring-clinical-blue outline-none bg-white"
                value={recordType} onChange={e => setRecordType(e.target.value as any)}>
                <option value="treatment">Treatment</option>
                <option value="exam">Exam</option>
                <option value="xray">X-Ray</option>
                <option value="chart">Anatomical Chart</option>
              </select>
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-medium text-gray-700 mb-1">Billing / Treatment Codes</label>
              <input type="text" placeholder="e.g. 98943 E, 97140 MAN" className="w-full p-2 text-sm border rounded focus:ring-2 focus:ring-clinical-blue outline-none"
                value={newRecord.codes} onChange={e => setNewRecord({...newRecord, codes: e.target.value})} />
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-medium text-gray-700 mb-1">Subluxations</label>
              <input type="text" placeholder="e.g. C1, T4, L5" className="w-full p-2 text-sm border rounded focus:ring-2 focus:ring-clinical-blue outline-none"
                value={newRecord.subluxations} onChange={e => setNewRecord({...newRecord, subluxations: e.target.value})} />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="md:col-span-2">
              <label className="block text-xs font-medium text-gray-700 mb-1">Clinical Notes</label>
              <textarea rows={2} required className="w-full p-2 text-sm border rounded focus:ring-2 focus:ring-clinical-blue outline-none resize-none" placeholder="Progress notes..."
                value={newRecord.notes} onChange={e => setNewRecord({...newRecord, notes: e.target.value})} />
            </div>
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
          </div>

          <div className="w-full pt-4">
            {recordType === 'chart' && (
              <div className="mb-4">
                <AnatomicalCanvas 
                  ref={canvasRef} 
                  backgroundImageUrl={bodyChartImage} 
                />
              </div>
            )}
            
            <div className="flex justify-between items-center">
              {recordType === 'xray' ? (
                <input type="file" accept="image/*" onChange={(e) => setFile(e.target.files?.[0] || null)} className="text-sm" />
              ) : <div />}
              
              <button type="submit" disabled={isSubmitting} className="flex items-center gap-2 bg-clinical-dark text-white px-6 py-2 rounded-lg hover:bg-black disabled:opacity-50 transition-colors text-sm font-medium">
                {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
                Save Entry
              </button>
            </div>
          </div>
        </form>
      </div>

      {/* CLINICAL LEDGER TABLE */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="flex items-center gap-2 p-4 border-b bg-gray-50">
          <FileText className="h-5 w-5 text-gray-500" />
          <h3 className="text-lg font-semibold text-gray-800">Treatment Ledger</h3>
        </div>
        
        <div className="overflow-x-auto w-full">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-gray-100 text-xs uppercase text-gray-600 border-b border-gray-200">
                <th className="p-3 font-semibold">Date</th>
                <th className="p-3 font-semibold">Codes</th>
                <th className="p-3 font-semibold">Subluxations</th>
                <th className="p-3 font-semibold w-1/3">Notes / Imaging</th>
                <th className="p-3 font-semibold text-right">Charge</th>
                <th className="p-3 font-semibold text-right">Paid</th>
                <th className="p-3 font-semibold text-right">Balance</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {records.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-8 text-center text-gray-500">No records found.</td>
                </tr>
              ) : (
                records.map((rec: ClinicalRecord) => {
                  const charge = Number(rec.charge) || 0;
                  const paid = Number(rec.paid) || 0;
                  const bal = charge - paid;
                  
                  return (
                    <tr key={rec.id} className="hover:bg-gray-50 transition-colors text-sm align-top">
                      <td className="p-3 whitespace-nowrap text-gray-600">
                        {rec.created_at ? new Date(rec.created_at).toLocaleDateString() : 'N/A'}<br/>
                        <span className="text-xs text-gray-400">
                          {rec.created_at ? new Date(rec.created_at).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}) : ''}
                        </span>
                      </td>
                      <td className="p-3 font-mono text-xs text-clinical-blue">
                        {rec.treatmentCodes?.join(', ') || '-'}
                      </td>
                      <td className="p-3 font-medium text-gray-800">
                        {rec.subluxations || '-'}
                      </td>
                      <td className="p-3">
                        <p className="text-gray-700 whitespace-pre-wrap">{rec.notes}</p>
                        
                        {/* 1. Catch BOTH content_url (MySQL) and content (Legacy Firebase) */}
                        {(rec.type === 'xray' || rec.type === 'chart') && (rec.content_url || rec.content) && (
                          <div className="mt-2 inline-block">
                            <Zoom>
                              <img 
                                src={rec.content_url || rec.content} 
                                alt="Clinical Image" 
                                className="h-16 w-16 object-cover rounded border border-gray-200 cursor-pointer bg-gray-100"
                                // 2. If the URL is broken, log the bad URL and show an error placeholder
                                onError={(e) => {
                                  console.error("Image failed to load. The database returned this bad URL:", e.currentTarget.src);
                                  e.currentTarget.src = 'https://placehold.co/64x64/ef4444/ffffff?text=X';
                                }}
                              />
                            </Zoom>
                          </div>
                        )}
                        
                        {/* Developer Debug: Print the path directly to the screen temporarily */}
                        {(rec.type === 'xray' || rec.type === 'chart') && (
                          <div className="text-[10px] text-gray-400 break-all mt-1">
                            URL: {rec.content_url || rec.content || 'NULL'}
                          </div>
                        )}
                      </td>
                      <td className="p-3 text-right text-gray-600">₦{charge}</td>
                      <td className="p-3 text-right text-gray-600">₦{paid}</td>
                      <td className={`p-3 text-right font-medium ${bal > 0 ? 'text-red-600' : 'text-green-600'}`}>
                        {bal > 0 ? `₦${bal}` : '₦0'}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}