import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

function backendOrigin() {
  const value = process.env.PLACEMATE_BACKEND_URL?.trim() || "http://127.0.0.1:8080";
  let url;
  try {
    url = new URL(value);
  } catch {
    throw new Error("PLACEMATE_BACKEND_URL must be an HTTP or HTTPS origin.");
  }
  if (!["http:", "https:"].includes(url.protocol) || url.username || url.password
    || url.pathname !== "/" || url.search || url.hash) {
    throw new Error("PLACEMATE_BACKEND_URL must be an HTTP or HTTPS origin without credentials or a path.");
  }
  return url.origin;
}

const demoApi = {
  name: "placemate-demo-api",
  async configureServer(server) {
    const { createApi } = await import("../backend/src/demo/api.cjs");
    const serveApi = await createApi();
    server.middlewares.use((request, response, next) => {
      const path = request.url.split("?")[0];
      if (path === "/api" || path.startsWith("/api/")) {
        return serveApi(request, response);
      }
      next();
    });
  },
};

export default defineConfig(({ mode }) => {
  const useDemo = mode === "demo";
  const proxy = useDemo ? undefined : {
    "^/api(?:[/?]|$)": { target: backendOrigin(), changeOrigin: true },
  };
  return {
    plugins: useDemo ? [react(), demoApi] : [react()],
    server: {
      host: "127.0.0.1",
      port: Number(process.env.PORT || 8001),
      strictPort: true,
      proxy,
    },
    preview: {
      host: "127.0.0.1",
      port: Number(process.env.PORT || 8000),
      strictPort: true,
      proxy,
    },
  };
});
