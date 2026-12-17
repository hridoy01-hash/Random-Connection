import axios from "axios";

export const api = axios.create({
  baseURL: "/api/v1",
  withCredentials: true,
  headers: { "Content-Type": "application/json" }
});

export function getErrorMessage(error) {
  return error.response?.data?.error?.message || error.message || "Something went wrong";
}
