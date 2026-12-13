import { clearAuthToken, getAuthToken } from "../lib/adminAuth";

const configuredApiUrl = import.meta.env.VITE_API_URL || import.meta.env.VITE_API_BASE_URL;

// `apiRequest` always receives paths without `/api`; normalize both host-only and /api env values.
export const API_BASE_URL = configuredApiUrl
  ? `${configuredApiUrl.replace(/\/$/, '').replace(/\/api$/, '')}/api`
  : import.meta.env.DEV
    ? 'http://localhost:5000/api'
    : '';

export async function apiRequest(path, options = {}) {
  const { auth = false, ...fetchOptions } = options;

  if (!API_BASE_URL) {
    throw new Error('VITE_API_URL is missing. Set it to your deployed backend URL.');
  }

  const token = auth ? getAuthToken() : null;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);

  try {
    const response = await fetch(`${API_BASE_URL}${path}`, {
      ...fetchOptions,
      signal: controller.signal,
      headers: {
        ...(fetchOptions.body
          ? { "Content-Type": "application/json" }
          : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(fetchOptions.headers ?? {}),
      },
    });

    clearTimeout(timeout);

    const contentType = response.headers.get("content-type") ?? "";

    const payload = contentType.includes("application/json")
      ? await response.json()
      : null;

    if (!response.ok) {
      if (response.status === 401 && auth) {
        clearAuthToken();
        window.dispatchEvent(new Event("himshakti:auth-invalid"));
      }

      throw new Error(
        payload?.error?.message ||
          `Request failed (${response.status}).`
      );
    }

    if (response.status === 204) {
      return null;
    }

    if (!payload || typeof payload !== "object") {
      throw new Error(
        "Invalid API response. Check backend deployment."
      );
    }

    return payload;
  } catch (err) {
    clearTimeout(timeout);

    if (err.name === "AbortError") {
      throw new Error(
        "Request timed out. Please try again."
      );
    }

    if (err.message === "Failed to fetch") {
      throw new Error(
        "Unable to connect to the backend server."
      );
    }

    throw err;
  }
}

/* ----------------------- AUTH ----------------------- */

export const registerUser = (body) =>
  apiRequest("/auth/register", {
    method: "POST",
    body: JSON.stringify(body),
  });

export const loginUser = (body) =>
  apiRequest("/auth/login", {
    method: "POST",
    body: JSON.stringify(body),
  });

export const verifyUser = () =>
  apiRequest("/auth/verify", {
    auth: true,
  });

/* --------------------- PRODUCTS --------------------- */

// Public Home Page
export const getProducts = () =>
  apiRequest("/public/products");

export const getPublicContact = () => apiRequest('/public/contact');

// Admin / Logged-in Products
export const getProtectedProducts = () =>
  apiRequest("/products", {
    auth: true,
  });

export const createProduct = (body) =>
  apiRequest("/products", {
    method: "POST",
    auth: true,
    body: JSON.stringify(body),
  });

export const updateProduct = (id, body) =>
  apiRequest(`/products/${id}`, {
    method: "PUT",
    auth: true,
    body: JSON.stringify(body),
  });

export const deleteProduct = (id) =>
  apiRequest(`/products/${id}`, {
    method: "DELETE",
    auth: true,
  });

/* -------------------- DASHBOARD --------------------- */

export const getDashboard = () =>
  apiRequest("/dashboard", {
    auth: true,
  });

/* -------------------- INVENTORY --------------------- */

export const getInventory = () =>
  apiRequest("/inventory", {
    auth: true,
  });

export const getRawMaterials = () =>
  apiRequest("/inventory/raw-materials", {
    auth: true,
  });

export const getFinishedGoods = () =>
  apiRequest("/inventory/finished-goods", {
    auth: true,
  });

/* -------------------- PACKAGING --------------------- */

export const getPackaging = () =>
  apiRequest("/packaging", {
    auth: true,
  });

export const createPackagingBrief = (body) =>
  apiRequest('/packaging', { method: 'POST', auth: true, body: JSON.stringify(body) });

export const updatePackagingBrief = (id, body) =>
  apiRequest(`/packaging/${id}`, { method: 'PUT', auth: true, body: JSON.stringify(body) });

export const deletePackagingBrief = (id) =>
  apiRequest(`/packaging/${id}`, { method: 'DELETE', auth: true });

/* ---------------- AI FEATURE ---------------- */

export const getAiSamples = () =>
  apiRequest("/ai-samples", {
    auth: true,
  });

export const generateDescription = (body) =>
  apiRequest("/ai/product-description", {
    method: "POST",
    auth: true,
    body: JSON.stringify(body),
  });

export const chatWithAI = (body) =>
  apiRequest("/ai/chat", {
    method: "POST",
    auth: true,
    body: JSON.stringify(body),
  });
