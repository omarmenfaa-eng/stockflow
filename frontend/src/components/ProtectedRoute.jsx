import React from 'react';
import { Navigate } from 'react-router-dom';

function ProtectedRoute({ children, allowedRoles = [] }) {
  const token = localStorage.getItem('token');
  const user = JSON.parse(localStorage.getItem('user') || '{}');
  
  // Nicht eingeloggt -> zur Login-Seite
  if (!token) {
    return <Navigate to="/login" replace />;
  }
  
  // Rolle prüfen (falls erforderlich)
  if (allowedRoles.length > 0 && !allowedRoles.includes(user.role)) {
    return <Navigate to="/" replace />;
  }
  
  return children;
}

export default ProtectedRoute;