import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { User, Activity, AlertCircle, CheckSquare } from 'lucide-react';

export default function PatientIntake() {
  const navigate = useNavigate();
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  const [formData, setFormData] = useState({
    name: '', preferredName: '', dob: '', gender: 'Male',
    cellPhone: '', majorComplaint: '', conditions: [] as string[], painAreas: [] as string[]
  });

  const handleCheckboxChange = (category: 'conditions' | 'painAreas', value: string) => {
    setFormData(prev => {
      const currentList = prev[category];
      if (currentList.includes(value)) {
        return { ...prev, [category]: currentList.filter(item => item !== value) };
      } else {
        return { ...prev, [category]: [...currentList, value] };
      }
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL}/patients.php`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });
      
      const data = await response.json();
      
      if (response.ok && data.success) {
        navigate(`/patient/${data.id}`);
      } else {
        alert("Failed to save patient: " + (data.error || 'Unknown error'));
        setIsSubmitting(false);
      }
    } catch (error) {
      console.error("Error saving patient:", error);
      alert("Network error while saving patient record.");
      setIsSubmitting(false);
    }
  };

  return (
    <div className="p-8 max-w-4xl mx-auto pb-24">
      <div className="mb-8 border-b pb-4">
        <h2 className="text-3xl font-bold text-clinical-dark">New Patient Intake</h2>
        <p className="text-gray-500 mt-2">Comprehensive demographic and medical history registration.</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-8">
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
          <div className="flex items-center gap-2 mb-4 border-b pb-2">
            <User className="h-5 w-5 text-clinical-blue" />
            <h3 className="text-lg font-semibold">Personal Information</h3>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Full Legal Name *</label>
              <input type="text" required className="w-full p-2 border rounded focus:ring-2 focus:ring-clinical-blue outline-none" 
                value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Preferred Name</label>
              <input type="text" className="w-full p-2 border rounded focus:ring-2 focus:ring-clinical-blue outline-none" 
                value={formData.preferredName} onChange={e => setFormData({...formData, preferredName: e.target.value})} />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Date of Birth *</label>
              <input type="date" required className="w-full p-2 border rounded focus:ring-2 focus:ring-clinical-blue outline-none" 
                value={formData.dob} onChange={e => setFormData({...formData, dob: e.target.value})} />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Gender</label>
              <select className="w-full p-2 border rounded focus:ring-2 focus:ring-clinical-blue outline-none bg-white"
                value={formData.gender} onChange={e => setFormData({...formData, gender: e.target.value})}>
                <option value="Male">Male</option>
                <option value="Female">Female</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Cell Phone</label>
              <input type="tel" className="w-full p-2 border rounded focus:ring-2 focus:ring-clinical-blue outline-none" 
                value={formData.cellPhone} onChange={e => setFormData({...formData, cellPhone: e.target.value})} />
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
          <div className="flex items-center gap-2 mb-4 border-b pb-2">
            <Activity className="h-5 w-5 text-clinical-blue" />
            <h3 className="text-lg font-semibold">Chief Complaint</h3>
          </div>
          <div>
            <textarea required rows={2} className="w-full p-2 border rounded focus:ring-2 focus:ring-clinical-blue outline-none" placeholder="Reason for visit..."
              value={formData.majorComplaint} onChange={e => setFormData({...formData, majorComplaint: e.target.value})} />
          </div>
        </div>

        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
          <div className="flex items-center gap-2 mb-4 border-b pb-2">
            <AlertCircle className="h-5 w-5 text-clinical-blue" />
            <h3 className="text-lg font-semibold">Conditions & Pain Areas</h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div>
              <label className="block text-sm font-medium text-gray-900 mb-3">Patient History / Lifestyle</label>
              <div className="space-y-2">
                {['Stroke', 'Heart Problem', 'High Blood Pressure', 'Diabetes'].map(condition => (
                  <label key={condition} className="flex items-center gap-2 text-sm text-gray-700 cursor-pointer">
                    <input type="checkbox" className="rounded text-clinical-blue focus:ring-clinical-blue"
                      checked={formData.conditions.includes(condition)}
                      onChange={() => handleCheckboxChange('conditions', condition)} />
                    {condition}
                  </label>
                ))}
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-900 mb-3">Primary Areas of Discomfort</label>
              <div className="space-y-2">
                {['Cervical (Neck)', 'Thoracic (Mid Back)', 'Lumbar (Low Back)', 'Pelvis / Sacrum', 'Left Extremity', 'Right Extremity'].map(area => (
                  <label key={area} className="flex items-center gap-2 text-sm text-gray-700 cursor-pointer">
                    <input type="checkbox" className="rounded text-clinical-blue focus:ring-clinical-blue"
                      checked={formData.painAreas.includes(area)}
                      onChange={() => handleCheckboxChange('painAreas', area)} />
                    {area}
                  </label>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-4 pt-4 border-t">
          <button type="button" onClick={() => navigate('/')} className="px-6 py-2 border rounded-lg text-gray-600 hover:bg-gray-50 font-medium transition-colors">
            Cancel
          </button>
          <button type="submit" disabled={isSubmitting} className="flex items-center gap-2 px-8 py-2 bg-clinical-blue text-white rounded-lg hover:bg-blue-700 font-medium transition-colors disabled:opacity-50">
            <CheckSquare className="h-5 w-5" />
            {isSubmitting ? 'Saving Record...' : 'Complete Intake'}
          </button>
        </div>
      </form>
    </div>
  );
}