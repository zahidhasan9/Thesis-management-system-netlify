// import axios from "axios";

// const axiosInstance = axios.create({
//   // baseURL: "http://localhost:5000/api",
//   baseURL: "https://thesis-management-system-render.onrender.com/api",
//   withCredentials: true,
// });

// export default axiosInstance;

import axios from "axios";

// const API_BASE_URL =
//   import.meta.env.VITE_API_URL || "http://localhost:5000/api";

const axiosInstance = axios.create({
  // baseURL: API_BASE_URL,
  baseURL: "https://thesis-management-system-render.onrender.com/api",

  /*
   * JWT cookie backend-এ পাঠানোর জন্য প্রয়োজন।
   */
  withCredentials: true,

  headers: {
    "Content-Type": "application/json",
  },

  timeout: 30000,
});

axiosInstance.interceptors.response.use(
  (response) => response,

  (error) => {
    if (error.code === "ECONNABORTED") {
      console.error("API request timed out");
    }

    if (!error.response) {
      console.error("Backend connection failed:", error.message);
    }

    return Promise.reject(error);
  },
);

export default axiosInstance;
