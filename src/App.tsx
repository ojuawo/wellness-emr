import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';

// Import Components
import Login from './components/Login';
import Layout from './components/Layout';
import GlobalDashboard from './components/GlobalDashboard';
import PatientIntake from './components/PatientIntake';
import PatientDashboard from './components/PatientDashboard';
import AdminBillingQueue from './components/AdminBillingQueue';
import DailySchedule from './components/DailySchedule';

// A strict security wrapper that kicks unauthenticated users back to the login screen
const ProtectedRoute = ({ children }: { children: React.ReactNode }) => {
  const { currentUser } = useAuth();
  
  if (!currentUser) {
    return <Navigate to="/login" replace />;
  }
  
  return <>{children}</>;
};

export default function App() {
  return (
    <AuthProvider>
      <Router>
        <Routes>
          {/* Public Route */}
          <Route path="/login" element={<Login />} />

          {/* Protected Clinical Routes */}
          <Route 
            path="/" 
            element={
              <ProtectedRoute>
                <Layout />
              </ProtectedRoute>
            }
          >
            <Route path="billing" element={<AdminBillingQueue />} />
            <Route path="schedule" element={<DailySchedule />} />
            {/* The index route ("/") loads the Global Dashboard by default */}
            <Route index element={<GlobalDashboard />} />
            
            {/* Intake Form for Front Desk / Doctors */}
            <Route path="intake" element={<PatientIntake />} />
            
            {/* The individual patient chart */}
            <Route path="patient/:patientId" element={<PatientDashboard />} />
          </Route>
          
          {/* Catch-all route to redirect any broken URLs back to the dashboard */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Router>
    </AuthProvider>
  );
}