import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  server: {
    allowedHosts: ["2553-2001-ee0-4771-afc0-898c-3334-94ec-e5c9.ngrok-free.app"],
  },
  plugins: [react()],
});
