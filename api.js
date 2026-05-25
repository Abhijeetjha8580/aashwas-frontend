// api.js
// Central file for all backend API calls
// Every function that talks to the backend lives here

const API_URL = 'https://aashwas-backend.onrender.com';

// ─── TOKEN MANAGEMENT ─────────────────────────────────────────────
// Store and retrieve the JWT token from localStorage

const getToken = () => localStorage.getItem('aashwas_token');
const setToken = (token) => localStorage.setItem('aashwas_token', token);
const removeToken = () => localStorage.removeItem('aashwas_token');

const getUser = () => {
  const user = localStorage.getItem('aashwas_user');
  return user ? JSON.parse(user) : null;
};
const setUser = (user) => localStorage.setItem('aashwas_user', JSON.stringify(user));
const removeUser = () => localStorage.removeItem('aashwas_user');

// ─── BASE REQUEST HELPER ───────────────────────────────────────────
// All API calls go through this function
// Automatically adds the auth token to every request

const apiRequest = async (endpoint, method = 'GET', body = null) => {
  const headers = { 'Content-Type': 'application/json' };
  const token = getToken();
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const config = { method, headers };
  if (body) config.body = JSON.stringify(body);

  try {
    const response = await fetch(`${API_URL}${endpoint}`, config);
    const data = await response.json();

    if (!response.ok) {
      throw { status: response.status, message: data.error, code: data.code };
    }

    return data;
  } catch (error) {
    if (error.status) throw error;
    throw { status: 0, message: 'Network error. Please check your connection.' };
  }
};

// ─── AUTH API ──────────────────────────────────────────────────────

const authAPI = {

  signup: async (fullName, email, password, whatsappNumber) => {
    const data = await apiRequest('/api/auth/signup', 'POST', {
      full_name: fullName,
      email,
      password,
      whatsapp_number: whatsappNumber
    });
    setToken(data.token);
    setUser(data.user);
    return data;
  },

  login: async (email, password) => {
    const data = await apiRequest('/api/auth/login', 'POST', { email, password });
    setToken(data.token);
    setUser(data.user);
    return data;
  },

  logout: () => {
    removeToken();
    removeUser();
    showPage('home');
  },

  isLoggedIn: () => !!getToken(),

  getCurrentUser: () => getUser()
};

// ─── PARENTS API ───────────────────────────────────────────────────

const parentsAPI = {

  getAll: async () => {
    const data = await apiRequest('/api/parents');
    return data.parents;
  },

  add: async (parentData) => {
    const data = await apiRequest('/api/parents', 'POST', parentData);
    return data.parent;
  },

  update: async (id, updates) => {
    const data = await apiRequest(`/api/parents/${id}`, 'PUT', updates);
    return data.parent;
  },

  delete: async (id) => {
    return await apiRequest(`/api/parents/${id}`, 'DELETE');
  }
};

// ─── ALERTS API ────────────────────────────────────────────────────

const alertsAPI = {

  getAll: async (resolved = false) => {
    const data = await apiRequest(`/api/alerts?resolved=${resolved}`);
    return data.alerts;
  },

  resolve: async (id) => {
    return await apiRequest(`/api/alerts/${id}/resolve`, 'PATCH');
  },

  snooze: async (id, hours = 24) => {
    return await apiRequest(`/api/alerts/${id}/snooze`, 'PATCH', { hours });
  }
};

// ─── SUMMARIES API ─────────────────────────────────────────────────

const summariesAPI = {

  getByParent: async (parentId, days = 30) => {
    const data = await apiRequest(`/api/summaries/${parentId}?days=${days}`);
    return data;
  },

  getLatest: async (parentId) => {
    const data = await apiRequest(`/api/summaries/${parentId}/latest`);
    return data.summary;
  }
};

// ─── MEMORIES API ──────────────────────────────────────────────────

const memoriesAPI = {

  getByParent: async (parentId) => {
    const data = await apiRequest(`/api/memories/${parentId}`);
    return data.memories;
  },

  delete: async (id) => {
    return await apiRequest(`/api/memories/${id}`, 'DELETE');
  }
};

// ─── AUTH GUARD ────────────────────────────────────────────────────
// Call this on page load to protect the dashboard

const requireAuth = () => {
  if (!authAPI.isLoggedIn()) {
    showPage('login');
    return false;
  }
  return true;
};

// ─── HANDLE API ERRORS ─────────────────────────────────────────────

const handleAPIError = (error) => {
  if (error.code === 'TRIAL_EXPIRED') {
    showToast('Your free trial has ended. Please subscribe to continue.');
    return;
  }
  if (error.status === 401) {
    authAPI.logout();
    showToast('Session expired. Please login again.');
    return;
  }
  showToast(error.message || 'Something went wrong. Please try again.');
};