import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    // 개발 중에도 화면과 API를 같은 주소(5173)로 묶어, 운영과 똑같이 CORS 없이 쿠키가 동작하게 합니다.
    // changeOrigin을 꺼야 서버가 원래 주소(5173)로 공유 링크를 만듭니다. 문자열로만 적으면 켜집니다.
    proxy: { "/api": { target: "http://localhost:3000", changeOrigin: false } },
  },
});
