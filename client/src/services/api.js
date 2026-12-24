export const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

export const getToken = () => {
  return (
    localStorage.getItem("authToken") ||
    sessionStorage.getItem("authToken")
  );
};

export const setAuth = (token, user, rememberMe = true) => {
  clearAuth();

  const storage = rememberMe ? localStorage : sessionStorage;

  storage.setItem("authToken", token);
  storage.setItem("authUser", JSON.stringify(user));
};

export const clearAuth = () => {
  localStorage.removeItem("authToken");
  localStorage.removeItem("authUser");

  sessionStorage.removeItem("authToken");
  sessionStorage.removeItem("authUser");
};

export const getAuthUser = () => {
  const user =
    localStorage.getItem("authUser") ||
    sessionStorage.getItem("authUser");

  return user ? JSON.parse(user) : null;
};

export const apiRequest = async (endpoint, options = {}) => {
  const token = getToken();

  const headers = {
    ...(options.body instanceof FormData
      ? {}
      : { "Content-Type": "application/json" }),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers
  };

  const response = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    headers
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    if (response.status === 401) {
      clearAuth();
    }

    throw new Error(data.message || "Something went wrong.");
  }

  return data;
};