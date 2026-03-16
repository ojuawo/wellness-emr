import type { ClinicalRecord } from '../types';
import Zoom from 'react-medium-image-zoom';
import 'react-medium-image-zoom/dist/styles.css';
import { FileText } from 'lucide-react';

interface Props {
  records: ClinicalRecord[];
  isClinicalStaff: boolean;
}

export default function TreatmentLedger({ records, isClinicalStaff }: Props) {
  const formatCurrency = (amount: number) => amount < 0 ? `-₦${Math.abs(amount).toLocaleString()}` : `₦${amount.toLocaleString()}`;

  return (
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
              <tr><td colSpan={7} className="p-8 text-center text-gray-500">No records found.</td></tr>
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
                      {isClinicalStaff ? (rec.subluxations || '-') : '***'}
                    </td>
                    <td className="p-3">
                      {isClinicalStaff ? (
                        <>
                          <p className="text-gray-700 whitespace-pre-wrap">{rec.notes}</p>
                          {(rec.type === 'xray' || rec.type === 'chart') && (rec.content_url || rec.content) && (
                            <div className="mt-2 inline-block">
                              <Zoom>
                                <img src={rec.content_url || rec.content} alt="Clinical Image" className="h-16 w-16 object-cover rounded border border-gray-200 cursor-pointer bg-gray-100" />
                              </Zoom>
                            </div>
                          )}
                        </>
                      ) : (
                        <span className="text-gray-400 italic">Clinical notes hidden for privacy</span>
                      )}
                    </td>
                    <td className="p-3 text-right text-gray-600">₦{charge.toLocaleString()}</td>
                    <td className="p-3 text-right text-gray-600">₦{paid.toLocaleString()}</td>
                    <td className={`p-3 text-right font-medium ${bal > 0 ? 'text-red-600' : 'text-green-600'}`}>
                      {formatCurrency(bal)}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}