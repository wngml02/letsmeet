// Vercel 함수 진입점. 앱 조립은 server/src/app.ts가 맡고, 여기서는 export만 합니다.
import { createApp } from "../server/src/app.js";

export default createApp();
