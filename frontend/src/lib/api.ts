const API_BASE = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:5500/api/v1';
const PLANNING_BASE = process.env.NEXT_PUBLIC_PLANNING_URL || 'http://localhost:8500/api/v1/planning';

export async function apiRequest(endpoint: string, options: RequestInit = {}, token?: string) {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> || {})
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const url = endpoint.startsWith('http') ? endpoint : `${API_BASE}${endpoint}`;
  const response = await fetch(url, { ...options, headers });
  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error?.message || data.detail || 'API request failed');
  }

  return data;
}

export async function planningRequest(endpoint: string, options: RequestInit = {}) {
  const url = endpoint.startsWith('http') ? endpoint : `${PLANNING_BASE}${endpoint}`;
  const response = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers as Record<string, string> || {})
    }
  });

  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.detail || 'Planning service request failed');
  }

  return data;
}
