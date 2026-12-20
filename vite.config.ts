import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig(({ mode }) => {
  const isAdmin = mode === "admin";

  return {
    publicDir: isAdmin ? "public-admin" : "public",
    plugins: [
      react(),
      {
        name: "dnyana-mode-html",
        transformIndexHtml(html) {
          if (!isAdmin) return html;

          const withoutPublicMeta = html
            .replace(/<meta\s+name=["']description["'][\s\S]*?\/>\s*/gi, "")
            .replace(/<meta\s+property=["']og:[^"']+["'][\s\S]*?\/>\s*/gi, "")
            .replace(/<meta\s+name=["']twitter:[^"']+["'][\s\S]*?\/>\s*/gi, "");

          return withoutPublicMeta.replace(
            /<title>[\s\S]*?<\/title>/i,
            '<title>Dnyana\'s Admin</title>\n    <meta name="robots" content="noindex,nofollow" />',
          );
        },
      },
    ],
  };
});
