import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      "/api": {
        target: "http://localhost:5104", // port z launchSettings.json backendu
        changeOrigin: true,
        secure: false, // certyfikat deweloperski jest samopodpisany
      },
    },
  },
});