import axios from 'axios';

const API_BASE_URL = 'http://localhost:5000/api';

// Token speichern
export const setAuthToken = (token) => {
  if (token) {
    axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
    localStorage.setItem('token', token);
  } else {
    delete axios.defaults.headers.common['Authorization'];
    localStorage.removeItem('token');
  }
};

// Token aus localStorage laden
export const loadToken = () => {
  const token = localStorage.getItem('token');
  if (token) {
    setAuthToken(token);
  }
  return token;
};

// Benutzer registrieren
export const register = async (userData) => {
  const response = await axios.post(`${API_BASE_URL}/auth/register`, userData);
  if (response.data.token) {
    setAuthToken(response.data.token);
  }
  return response.data;
};

// Benutzer einloggen
export const login = async (email, password) => {
  const response = await axios.post(`${API_BASE_URL}/auth/login`, { email, password });
  if (response.data.token) {
    setAuthToken(response.data.token);
  }
  return response.data;
};

// Benutzer ausloggen
export const logout = () => {
  setAuthToken(null);
};

// Benutzerprofil abrufen
export const getProfile = async () => {
  const response = await axios.get(`${API_BASE_URL}/auth/profile`);
  return response.data;
};