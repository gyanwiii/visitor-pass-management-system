import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';

import Layout from './pages/Layout';
import LoginPage from './pages/LoginPage';
import Dashboard from './pages/Dashboard';
import Visitors from './pages/Visitors';
import Appointments from './pages/Appointments';
import Passes from './pages/Passes';
import Logs from './pages/Logs';
import Reports from './pages/Reports';
import MyPasses from './pages/MyPasses';

function getUser() {
  try { return JSON.parse(localStorage.getItem('user') || 'null'); } catch { return null; }
}

function PrivateRoute({ children, roles }) {
  const token = localStorage.getItem('token');
  if (!token) return <Navigate to="/login" replace />;
  const user = getUser();
  if (roles && user && !roles.includes(user.role)) return <Navigate to="/dashboard" replace />;
  return children;
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<LoginPage />} />

        <Route path="/" element={<PrivateRoute><Layout /></PrivateRoute>}>
          <Route index element={<Navigate to="/dashboard" replace />} />

          <Route path="dashboard" element={<PrivateRoute><Dashboard /></PrivateRoute>} />

          <Route path="visitors" element={
            <PrivateRoute roles={['admin','security','employee']}>
              <Visitors />
            </PrivateRoute>
          } />

          <Route path="appointments" element={
            <PrivateRoute roles={['admin','security','employee']}>
              <Appointments />
            </PrivateRoute>
          } />

          <Route path="passes" element={
            <PrivateRoute roles={['admin','security']}>
              <Passes />
            </PrivateRoute>
          } />

          <Route path="my-passes" element={
            <PrivateRoute roles={['visitor']}>
              <MyPasses />
            </PrivateRoute>
          } />

          <Route path="logs" element={
            <PrivateRoute roles={['admin','security']}>
              <Logs />
            </PrivateRoute>
          } />

          <Route path="reports" element={
            <PrivateRoute roles={['admin','security']}>
              <Reports />
            </PrivateRoute>
          } />
        </Route>

        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
