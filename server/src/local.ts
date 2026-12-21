import "dotenv/config";
import { createApp } from "./app.js";
import { getEnv } from "./config/env.js";

getEnv(); // 시작할 때 환경 변수를 검증합니다.

const port = Number(process.env.PORT ?? 3000);
createApp().listen(port, () => {
  console.log(`API: http://localhost:${port}/api/health`);
});
