import { useState, useRef } from 'react';
import { Plus, Loader2, Activity, DollarSign } from 'lucide-react';
import AnatomicalCanvas from './AnatomicalCanvas';
import type { CanvasHandle } from './AnatomicalCanvas';
import bodyChartImage from '../assets/body-chart.svg';

interface Props {
  patientId: string;
  doctorId: string;
  onSuccess: () => void;
}

export default function ClinicalEntryForm({ patientId, doctorId, onSuccess }: Props) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [recordType, setRecordType] = useState<'treatment' | 'xray' | 'exam' | 'chart'>('treatment');
  const [newRecord, setNewRecord] = useState({ codes: '', subluxations: '', notes: '', charge: '', paid: '' });
  const [file, setFile] = useState<File | null>(null);
  const canvasRef = useRef<CanvasHandle>(null);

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
          alert("Image upload failed: " + (uploadData.error || 'Unknown error'));
          setIsSubmitting(false);
          return; 
        }
      }

      const payload = {
        patientId, doctorId, type: recordType,
        treatmentCodes: newRecord.codes.split(',').map(c => c.trim()).filter(c => c),
        subluxations: newRecord.subluxations, notes: newRecord.notes,
        charge: Number(newRecord.charge) || 0, paid: Number(newRecord.paid) || 0,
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
        onSuccess(); // Refresh dashboard data
      } else {
        alert("Failed to save clinical record.");
      }
    } catch (error) {
      console.error("Failed to save record:", error);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 mb-8">
      <div className="flex items-center gap-2 mb-4 border-b pb-2">
        <Activity className="h-5 w-5 text-clinical-blue" />
        <h3 className="text-lg font-semibold">New Clinical Entry</h3>
      </div>
      
      <form onSubmit={handleSubmit} className="space-y-4">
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
              <AnatomicalCanvas ref={canvasRef} backgroundImageUrl={bodyChartImage} />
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
  );
}