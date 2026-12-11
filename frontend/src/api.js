const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "/api";

export function apiFetch(path, options = {}) {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  return fetch(`${API_BASE_URL}${normalizedPath}`, {
    credentials: "include",
    ...options,
  });
}
