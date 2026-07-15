const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

const getHeaders = () => {
  const token = localStorage.getItem('token');
  const headers = {
    'Content-Type': 'application/json',
  };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  return headers;
};

export const apiCall = async (endpoint, options = {}) => {
  const url = `${API_BASE_URL}${endpoint}`;
  const config = {
    ...options,
    headers: {
      ...getHeaders(),
      ...options.headers,
    },
  };

  if (config.body && typeof config.body === 'object') {
    config.body = JSON.stringify(config.body);
  }

  try {
    const response = await fetch(url, config);
    const contentType = response.headers.get('content-type') || '';
    const data = contentType.includes('application/json') ? await response.json() : {};

    if (!response.ok) {
      throw new Error(data.message || 'Something went wrong');
    }

    return data;
  } catch (error) {
    console.error(`API Call Error [${endpoint}]:`, error.message);
    throw error;
  }
};

export const uploadImages = async (files) => {
  const token = localStorage.getItem('token');
  const formData = new FormData();
  Array.from(files).forEach((file) => formData.append('images', file));

  const response = await fetch(`${API_BASE_URL}/upload`, {
    method: 'POST',
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    body: formData,
  });
  const contentType = response.headers.get('content-type') || '';
  const data = contentType.includes('application/json') ? await response.json() : {};

  if (!response.ok) {
    throw new Error(data.message || 'Image upload failed');
  }

  return data;
};

export const authApi = {
  login: (credentials) => apiCall('/auth/login', { method: 'POST', body: credentials }),
  register: (userData) => apiCall('/auth/register', { method: 'POST', body: userData }),
  getProfile: () => apiCall('/auth/profile', { method: 'GET' }),
  updateProfile: (profileData) => apiCall('/auth/profile', { method: 'PUT', body: profileData }),
};

export const itemsApi = {
  getAll: (filters = {}) => {
    const params = new URLSearchParams();
    Object.keys(filters).forEach((key) => {
      if (filters[key]) params.append(key, filters[key]);
    });
    const queryString = params.toString();
    return apiCall(`/items${queryString ? `?${queryString}` : ''}`, { method: 'GET' });
  },
  getMy: () => apiCall('/items/my', { method: 'GET' }),
  getRecovered: () => apiCall('/items/recovered/history', { method: 'GET' }),
  getById: (id) => apiCall(`/items/${id}`, { method: 'GET' }),
  create: (itemData) => apiCall('/items', { method: 'POST', body: itemData }),
  update: (id, itemData) => apiCall(`/items/${id}`, { method: 'PUT', body: itemData }),
  delete: (id) => apiCall(`/items/${id}`, { method: 'DELETE' }),
  submitClaim: (id, verificationAnswer) =>
    apiCall(`/items/${id}/claim`, { method: 'POST', body: { verificationAnswer } }),
  processClaim: (id, claimId, status) =>
    apiCall(`/items/${id}/claim/${claimId}`, { method: 'PUT', body: { status } }),
  resolve: (id) => apiCall(`/items/${id}/resolve`, { method: 'PUT' }),
};

export const matchesApi = {
  refreshMatches: (itemId) => apiCall(`/matches/${itemId}/refresh`, { method: 'GET' }),
};

export const messagesApi = {
  getConversations: () => apiCall('/messages/conversations', { method: 'GET' }),
  getThread: (itemId, otherUserId) => apiCall(`/messages/thread/${itemId}/${otherUserId}`, { method: 'GET' }),
  sendMessage: (messageData) => apiCall('/messages', { method: 'POST', body: messageData }),
};

export const notificationsApi = {
  getAll: () => apiCall('/notifications', { method: 'GET' }),
  markRead: (id) => apiCall(`/notifications/${id}/read`, { method: 'PUT' }),
  markAllRead: () => apiCall('/notifications/read-all', { method: 'PUT' }),
};

export const savedSearchesApi = {
  getAll: () => apiCall('/saved-searches', { method: 'GET' }),
  create: (payload) => apiCall('/saved-searches', { method: 'POST', body: payload }),
  delete: (id) => apiCall(`/saved-searches/${id}`, { method: 'DELETE' }),
};

export const analyticsApi = {
  getMine: () => apiCall('/analytics/me', { method: 'GET' }),
  getAdmin: () => apiCall('/admin/analytics', { method: 'GET' }),
  getReports: () => apiCall('/admin/reports', { method: 'GET' }),
};
