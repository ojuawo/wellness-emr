import { useState } from 'react';
import { Dumbbell, Save, Loader2 } from 'lucide-react';

interface Props {
  patientId: string;
  doctorId: string;
  sessionId: string | null;
  onSuccess: () => void;
}

export default function GymRehabForm({ patientId, doctorId, sessionId, onSuccess }: Props) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    gymCost: '', duration: '',
    onsetCondition: '', dateOfOnset: '', mechanism: '',
    painScale: 5, mobility: 5, strength: 5, functionalLimitations: '',
    goals: '', medicalClearanceDoc: '', clearanceDate: '',
    communicationFreq: 'Weekly', communicationMethod: 'Phone'
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    const payload = {
      patientId, doctorId, sessionId,
      type: 'rehab',
      notes: `Gym Rehab Assessment - Pain: ${formData.painScale}/10, Mobility: ${formData.mobility}/10. Goals: ${formData.goals}`,
      form_data: formData,
      charge: 0, // Admin handles billing for sessions now
      paid: 0
    };

    try {
      const res = await fetch(`${import.meta.env.VITE_API_URL}/records.php`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (res.ok) onSuccess();
    } catch (error) {
      console.error(error);
      alert("Failed to save Rehab Form.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="bg-blue-50/30 p-6 rounded-xl border border-blue-100 mt-4">
      <div className="flex items-center gap-2 mb-6 text-blue-800 border-b border-blue-100 pb-3">
        <Dumbbell className="h-5 w-5" />
        <h3 className="text-lg font-bold uppercase tracking-tight">Gym Rehabilitation Form</h3>
      </div>
      
      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Primary Complaints & Symptoms */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-4">
            <h4 className="text-sm font-bold text-gray-700">Primary Complaints</h4>
            <input type="text" placeholder="Onset Condition" className="w-full p-2 border rounded text-sm" onChange={e => setFormData({...formData, onsetCondition: e.target.value})} />
            <input type="text" placeholder="Mechanism of Condition" className="w-full p-2 border rounded text-sm" onChange={e => setFormData({...formData, mechanism: e.target.value})} />
            <textarea placeholder="Functional Limitations" rows={2} className="w-full p-2 border rounded text-sm" onChange={e => setFormData({...formData, functionalLimitations: e.target.value})} />
          </div>

          <div className="space-y-4 bg-white p-4 rounded-lg border border-gray-200 shadow-sm">
            <h4 className="text-sm font-bold text-gray-700">Current Symptoms (1-10)</h4>
            {['painScale', 'mobility', 'strength'].map(metric => (
              <div key={metric}>
                <div className="flex justify-between text-xs font-bold text-gray-500 uppercase mb-1">
                  <span>{metric.replace('Scale', '')}</span>
                  <span className="text-blue-600">{formData[metric as keyof typeof formData]}</span>
                </div>
                <input type="range" min="1" max="10" className="w-full h-2 bg-blue-200 rounded-lg appearance-none cursor-pointer" value={formData[metric as keyof typeof formData]} onChange={e => setFormData({...formData, [metric]: e.target.value})} />
              </div>
            ))}
          </div>
        </div>

        {/* Goals & Clearance */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Treatment Goals</label>
            <textarea placeholder="e.g. pain relief, return to sport..." rows={3} className="w-full p-2 border rounded text-sm" onChange={e => setFormData({...formData, goals: e.target.value})} />
          </div>
          <div className="space-y-3">
            <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Medical Clearance</label>
            <input type="text" placeholder="Doctor's Name" className="w-full p-2 border rounded text-sm" onChange={e => setFormData({...formData, medicalClearanceDoc: e.target.value})} />
            <input type="date" className="w-full p-2 border rounded text-sm text-gray-600" onChange={e => setFormData({...formData, clearanceDate: e.target.value})} />
          </div>
        </div>

        <button type="submit" disabled={isSubmitting} className="w-full bg-blue-800 text-white py-3 rounded-lg font-bold flex items-center justify-center gap-2 hover:bg-blue-900 transition-colors">
          {isSubmitting ? <Loader2 className="h-5 w-5 animate-spin" /> : <Save className="h-5 w-5" />}
          Save Rehabilitation Record
        </button>
      </form>
    </div>
  );
}