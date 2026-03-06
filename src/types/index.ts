export interface User {
  id: string;
  email: string;
  role?: 'admin' | 'doctor' | 'receptionist';
}

export interface Patient {
  id: string;
  name: string;
  preferredName?: string;
  dob: string;
  gender: 'Male' | 'Female' | 'Other';
  cellPhone?: string;
  majorComplaint?: string;
  conditions?: string[];
  painAreas?: string[];
  created_at?: string; // MySQL timestamp string
}

export interface ClinicalRecord {
  id: string;
  patient_id: string;
  doctor_id: string; 
  type: 'treatment' | 'xray' | 'exam';
  treatmentCodes?: string[]; 
  subluxations?: string; 
  notes?: string; 
  charge?: number;
  paid?: number;
  content_url?: string; 
  created_at?: string; // MySQL timestamp string
}