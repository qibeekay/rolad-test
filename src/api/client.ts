import axios from "axios";
import { useAuthStore } from "../store/authStore";

export class ApiError extends Error {
  statusCode: number;
  error: string;
  messages: string[];
  path?: string;
  timestamp?: string;

  constructor(statusCode: number, error: string, messages: string[], path?: string, timestamp?: string) {
    // Standard Error constructor accepts string message
    super(messages[0] || error);
    this.name = "ApiError";
    this.statusCode = statusCode;
    this.error = error;
    this.messages = messages;
    this.path = path;
    this.timestamp = timestamp;
  }
}

const client = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "https://rolad-api.vercel.app/api/v1",
});

// Request Interceptor: Attach JWT Bearer Access Token & X-Service-Key Header
client.interceptors.request.use(
  (config) => {
    const token = useAuthStore.getState().accessToken;
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    const serviceKey = import.meta.env.VITE_X_SERVICE_KEY;
    if (serviceKey && !config.url?.endsWith("/health") && config.url !== "/") {
      config.headers["X-Service-Key"] = serviceKey;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response Interceptor: Unwrap Axios data envelope and handle error contracts
client.interceptors.response.use(
  (response) => {
    // If the response wraps data directly, return it
    return response.data;
  },
  (error) => {
    if (error.response) {
      const { data, status } = error.response;
      const statusCode = data?.statusCode || status || 500;
      const errName = data?.error || "UnknownError";
      const rawMessage = data?.message || error.message || "An unexpected error occurred";
      
      // Normalize message to always be string[] per §3 contract
      const messages = Array.isArray(rawMessage) ? rawMessage : [rawMessage];
      const path = data?.path;
      const timestamp = data?.timestamp;

      // Handle 401: Clear credentials session and redirect
      if (statusCode === 401) {
        useAuthStore.getState().logout();
        // Redirect to login only if not already there to prevent reload loops
        if (!window.location.pathname.endsWith("/login")) {
          window.location.href = "/login";
        }
      }

      // Handle 429: Lock flood notice
      if (statusCode === 429) {
        console.warn("Rate limit triggered: Too many attempts.");
      }

      const apiError = new ApiError(statusCode, errName, messages, path, timestamp);
      return Promise.reject(apiError);
    }

    // Network connection errors
    const networkError = new ApiError(
      0,
      "NetworkError",
      [error.message || "Network connection failed. Verify internet connection."],
      "",
      new Date().toISOString()
    );
    return Promise.reject(networkError);
  }
);

export default client;
