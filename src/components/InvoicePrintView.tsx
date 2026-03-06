import { Patient, ClinicalRecord } from '../types';
import { Printer, ArrowLeft } from 'lucide-react';

interface Props {
  patient: Patient;
  records: ClinicalRecord[];
  totalCharge: number;
  totalPaid: number;
  totalBalance: number;
  onClose: () => void;
}

export default function InvoicePrintView({ patient, records, totalCharge, totalPaid, totalBalance, onClose }: Props) {
  const formatCurrency = (amount: number) => amount < 0 ? `-₦${Math.abs(amount).toLocaleString()}` : `₦${amount.toLocaleString()}`;

  return (
    <div className="fixed inset-0 bg-white z-[100] overflow-y-auto print:p-0 p-8 text-black">
      <style>{`
        @media print {
          .no-print { display: none !important; }
          body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
        }
      `}</style>
      
      <div className="no-print max-w-4xl mx-auto flex justify-between items-center mb-8 bg-gray-50 p-4 rounded-xl border border-gray-200">
        <button onClick={onClose} className="flex items-center gap-2 px-4 py-2 text-gray-600 hover:bg-gray-200 rounded-lg transition-colors font-medium">
          <ArrowLeft className="h-4 w-4" /> Back to Dashboard
        </button>
        <button onClick={() => window.print()} className="flex items-center gap-2 px-6 py-2 bg-clinical-blue text-white rounded-lg hover:bg-blue-800 transition-colors font-medium shadow-sm">
          <Printer className="h-4 w-4" /> Print / Save PDF
        </button>
      </div>

      <div className="max-w-4xl mx-auto bg-white print:w-full">
        <div className="flex justify-between items-start border-b-2 border-gray-800 pb-6 mb-6">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 tracking-tight">WELLNESS EMR CLINIC</h1>
            <p className="text-gray-600 mt-1">123 Health Avenue, Abuja, Nigeria</p>
            <p className="text-gray-600">Phone: +234 800 000 0000</p>
          </div>
          <div className="text-right">
            <h2 className="text-2xl font-bold text-gray-800 uppercase">Statement</h2>
            <p className="text-gray-600 mt-1">Date: {new Date().toLocaleDateString()}</p>
            <p className="text-gray-600 font-mono text-sm mt-1">Acct: {patient.id.slice(0,8).toUpperCase()}</p>
          </div>
        </div>

        <div className="mb-8">
          <h3 className="text-sm font-bold text-gray-400 uppercase tracking-wider mb-2">Patient Information</h3>
          <p className="text-lg font-bold text-gray-900">{patient.name}</p>
          <p className="text-gray-700">DOB: {patient.dob ? new Date(patient.dob).toLocaleDateString() : 'N/A'}</p>
          <p className="text-gray-700">Phone: {patient.cellPhone || 'N/A'}</p>
        </div>

        <table className="w-full text-left border-collapse mb-8">
          <thead>
            <tr className="bg-gray-100 border-y-2 border-gray-300 text-gray-800">
              <th className="p-3 font-bold">Date</th>
              <th className="p-3 font-bold">Services / Codes</th>
              <th className="p-3 font-bold text-right">Charge</th>
              <th className="p-3 font-bold text-right">Paid</th>
              <th className="p-3 font-bold text-right">Balance</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {records.map(rec => {
              const charge = Number(rec.charge) || 0;
              const paid = Number(rec.paid) || 0;
              return (
                <tr key={rec.id} className="text-gray-800">
                  <td className="p-3">{rec.created_at ? new Date(rec.created_at).toLocaleDateString() : 'N/A'}</td>
                  <td className="p-3 font-mono text-sm">{rec.treatmentCodes?.join(', ') || 'Consultation'}</td>
                  <td className="p-3 text-right">₦{charge.toLocaleString()}</td>
                  <td className="p-3 text-right">₦{paid.toLocaleString()}</td>
                  <td className="p-3 text-right text-gray-900 font-medium">{formatCurrency(charge - paid)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>

        <div className="flex justify-end">
          <div className="w-72 bg-gray-50 p-4 rounded-lg border border-gray-200">
            <div className="flex justify-between mb-2 text-gray-600">
              <span>Total Charges:</span>
              <span>₦{totalCharge.toLocaleString()}</span>
            </div>
            <div className="flex justify-between mb-4 text-gray-600 border-b border-gray-200 pb-2">
              <span>Total Paid:</span>
              <span>₦{totalPaid.toLocaleString()}</span>
            </div>
            <div className="flex justify-between text-lg font-bold">
              <span className="text-gray-800">Total Due:</span>
              <span className={totalBalance > 0 ? 'text-red-600' : 'text-green-600'}>
                {formatCurrency(totalBalance)}
              </span>
            </div>
          </div>
        </div>
        <div className="mt-16 pt-8 border-t border-gray-200 text-center text-sm text-gray-500">
          Thank you for trusting Wellness EMR Clinic with your care.
        </div>
      </div>
    </div>
  );
}