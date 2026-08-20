const API_BASE = import.meta.env.VITE_API_URL
  ? `${import.meta.env.VITE_API_URL}/api`
  : '/api';

export const api = {
  // Inventory
  getItems: async (params = {}) => {
    const query = new URLSearchParams(params).toString();
    const res = await fetch(`${API_BASE}/inventory/items?${query}`);
    return res.json();
  },

  getItem: async (id) => {
    const res = await fetch(`${API_BASE}/inventory/items/${id}`);
    return res.json();
  },

  createItem: async (item) => {
    const res = await fetch(`${API_BASE}/inventory/items`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(item),
    });
    return res.json();
  },

  updateItem: async (id, updates) => {
    const res = await fetch(`${API_BASE}/inventory/items/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updates),
    });
    return res.json();
  },

  deleteItem: async (id) => {
    const res = await fetch(`${API_BASE}/inventory/items/${id}`, {
      method: 'DELETE',
    });
    return res.json();
  },

  getStats: async () => {
    const res = await fetch(`${API_BASE}/inventory/items/stats/summary`);
    return res.json();
  },

  // Images
  analyzeImage: async (file) => {
    const formData = new FormData();
    formData.append('file', file);
    const res = await fetch(`${API_BASE}/images/analyze`, {
      method: 'POST',
      body: formData,
    });
    return res.json();
  },

  analyzeAndCreate: async (file) => {
    const formData = new FormData();
    formData.append('file', file);
    const res = await fetch(`${API_BASE}/images/analyze-and-create`, {
      method: 'POST',
      body: formData,
    });
    return res.json();
  },

  bulkAnalyze: async (files) => {
    const formData = new FormData();
    files.forEach(file => formData.append('files', file));
    const res = await fetch(`${API_BASE}/images/bulk-analyze`, {
      method: 'POST',
      body: formData,
    });
    return res.json();
  },

  // Lots
  getLots: async (params = {}) => {
    const query = new URLSearchParams(params).toString();
    const res = await fetch(`${API_BASE}/inventory/lots?${query}`);
    return res.json();
  },

  createLot: async (lot) => {
    const res = await fetch(`${API_BASE}/inventory/lots`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(lot),
    });
    return res.json();
  },

  optimizeLots: async () => {
    const res = await fetch(`${API_BASE}/inventory/lots/optimize`, {
      method: 'POST',
    });
    return res.json();
  },

  // Prices
  getPriceEstimate: async (itemId) => {
    const res = await fetch(`${API_BASE}/prices/estimate/${itemId}`);
    return res.json();
  },

  searchPrices: async (query, category = null) => {
    const params = new URLSearchParams({ query });
    if (category) params.append('category', category);
    const res = await fetch(`${API_BASE}/prices/search?${params}`);
    return res.json();
  },

  refreshAllPrices: async () => {
    const res = await fetch(`${API_BASE}/prices/refresh-all`, {
      method: 'POST',
    });
    return res.json();
  },
};
