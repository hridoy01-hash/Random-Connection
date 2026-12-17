import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      "/api": "https://random-connection.onrender.com",
      "/socket.io": {
        target: "https://random-connection.onrender.com",
        ws: true
      }
    }
  }
});
