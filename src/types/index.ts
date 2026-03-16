// src/types/index.ts

// Accommodating both User and DbUser depending on how your AuthContext named it
export interface DbUser {
  id: string;
  email: string;
  role?: 'admin' | 'doctor' | 'receptionist'; // Added RBAC roles
}

export interface User {
  id: string;
  email: string;
  role?: 'admin' | 'doctor' | 'receptionist'; // Added RBAC roles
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
  created_at?: string;
}

export interface ClinicalRecord {
  id: string;
  patient_id: string;
  doctor_id: string; 
  session_id?: string; // New
  type: 'treatment' | 'xray' | 'exam' | 'chart' | 'rehab'; // Updated
  treatmentCodes?: string[]; 
  subluxations?: string; 
  notes?: string; 
  charge?: number;
  paid?: number;
  content_url?: string; 
  content?: string; 
  form_data?: any; // New: Supports Gym Rehab JSON
  created_at?: string;
}