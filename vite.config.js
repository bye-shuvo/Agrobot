import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { handleChatRequest } from "./api/chat.js";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");

  return {
    plugins: [
      react(),
      tailwindcss(),
      {
        name: "agrobot-chat-api",
        configureServer(server) {
          server.middlewares.use("/api/chat", (req, res) => {
            handleChatRequest(req, res, env);
          });
        },
      },
    ],
    server: {
      host: true,
    },
  };
});
