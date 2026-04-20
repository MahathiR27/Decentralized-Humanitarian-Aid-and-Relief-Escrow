import axios from "axios";

const axiosInstance = axios.create({
  baseURL: "/api", // Vite proxy forwards /api/* → http://localhost:5001/api/*
});

// Attach JWT from localStorage to every request automatically
axiosInstance.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

export default axiosInstance;