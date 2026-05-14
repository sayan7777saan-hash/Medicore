import { lazy } from 'solid-js';
import { Route } from '@solidjs/router';

const Landing = lazy(() => import('./pages/Landing'));
const PatientDashboard = lazy(() => import('./pages/PatientDashboard'));
const DoctorDashboard = lazy(() => import('./pages/DoctorDashboard'));
const AdminDashboard = lazy(() => import('./pages/AdminDashboard'));

function App() {
  return (
    <>
      <Route path="/" component={Landing} />
      <Route path="/patient" component={PatientDashboard} />
      <Route path="/doctor" component={DoctorDashboard} />
      <Route path="/admin" component={AdminDashboard} />
    </>
  );
}

export default App;
