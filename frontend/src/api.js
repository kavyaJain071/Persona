const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "/api";

// A 401 from these is part of signing in, not an expired session.
const AUTH_PATHS = ["/login", "/register", "/me", "/logout"];

export async function apiFetch(path, options = {}) {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const response = await fetch(`${API_BASE_URL}${normalizedPath}`, {
    credentials: "include",
    ...options,
  });
  if (response.status === 401 && !AUTH_PATHS.includes(normalizedPath)) {
    window.location.assign("/login");
  }
  return response;
}
