import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:8000/api/v1",
  headers: {
    "Content-Type": "application/json",
  },
  timeout: 10000,
});

export async function checkApiHealth() {
  const response = await api.get("/health");
  return response.data;
}

export default api;
