import axios from "axios";
import { showToast } from "@/utils/toastBus";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:5000/api",
  headers: {
    "Content-Type": "application/json",
  },
});

const getDefaultSuccessMessage = (method) => {
  switch (method) {
    case "post":
      return "Saved successfully.";
    case "put":
    case "patch":
      return "Updated successfully.";
    case "delete":
      return "Deleted successfully.";
    default:
      return "Action completed.";
  }
};

// Automatically display success & error toasts across all API requests
api.interceptors.response.use(
  (response) => {
    const method = response.config?.method?.toLowerCase();
    const isMutation = ["post", "put", "patch", "delete"].includes(method);
    const shouldShow = response.config?.showSuccessToast !== false;

    if (isMutation && shouldShow) {
      const serverMessage =
        response.data?.message || getDefaultSuccessMessage(method);

      showToast({
        type: "success",
        title: "Success",
        message: serverMessage,
      });
    }

    return response;
  },
  (error) => {
    const status = error.response?.status;
    const serverMessage =
      error.response?.data?.message ||
      error.message ||
      "Something went wrong while communicating with the server.";

    showToast({
      type: "error",
      title: status ? `Request Failed (${status})` : "Network Error",
      message: serverMessage,
    });

    return Promise.reject(error);
  }
);

export default api;