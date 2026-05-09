import axios from 'axios';

const API_BASE_URL = 'http://localhost:5000/api';

// Token aus localStorage laden
const getToken = () => localStorage.getItem('token');

// Axios Instance mit Token-Interceptor
const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request Interceptor - Fügt Token zu jeder Anfrage hinzu
api.interceptors.request.use(
  (config) => {
    const token = getToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response Interceptor - Behandelt 401 Fehler (nicht eingeloggt)
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Token ungültig oder abgelaufen
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// Products
export const fetchProducts = (categoryId = null) => {
  const url = categoryId ? `/products?category_id=${categoryId}` : '/products';
  return api.get(url);
};

export const createProduct = (product) => api.post('/products', product);
export const updateProduct = (id, product) => api.put(`/products/${id}`, product);
export const deleteProduct = (id) => api.delete(`/products/${id}`);
export const updateStock = (id, change, reason) => 
  api.patch(`/products/${id}/stock`, { quantity_change: change, reason });

// Move products
export const moveProductUp = (id) => api.patch(`/products/${id}/move-up`);
export const moveProductDown = (id) => api.patch(`/products/${id}/move-down`);

// Reorder products
export const reorderProducts = (products, categoryId) => 
  api.post('/products/reorder', { products, category_id: categoryId });

// Categories
export const fetchCategories = () => api.get('/categories');
export const createCategory = (category) => api.post('/categories', category);
export const deleteCategory = (id) => api.delete(`/categories/${id}`);

// Auth
export const login = async (email, password) => {
  const response = await axios.post(`${API_BASE_URL}/auth/login`, { email, password });
  if (response.data.token) {
    localStorage.setItem('token', response.data.token);
    localStorage.setItem('user', JSON.stringify(response.data.user));
  }
  return response.data;
};

export const register = async (userData) => {
  const response = await axios.post(`${API_BASE_URL}/auth/register`, userData);
  if (response.data.token) {
    localStorage.setItem('token', response.data.token);
    localStorage.setItem('user', JSON.stringify(response.data.user));
  }
  return response.data;
};

export const logout = () => {
  localStorage.removeItem('token');
  localStorage.removeItem('user');
  window.location.href = '/login';
};

export const getCurrentUser = () => {
  const user = localStorage.getItem('user');
  return user ? JSON.parse(user) : null;
};

export const isAuthenticated = () => {
  return !!localStorage.getItem('token');
};

export default api;