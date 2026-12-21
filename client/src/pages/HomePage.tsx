import { useEffect, useState } from "react";

type ApiState = "checking" | "ok" | "error";

/** 2단계 배포 확인용 임시 화면. 3단계에서 시안의 홈 화면으로 바뀝니다. */
export function HomePage() {
  const [api, setApi] = useState<ApiState>("checking");

  useEffect(() => {
    fetch("/api/health")
      .then((res) => setApi(res.ok ? "ok" : "error"))
      .catch(() => setApi("error"));
  }, []);

  return (
    <main className="min-h-dvh bg-night px-7 pt-8 text-white">
      <p className="text-[16px] font-medium text-gold">letsmeet</p>
      <h1 className="mt-10 text-[32px] leading-[1.35] font-semibold">
        올해 가기 전에
        <br />
        얼굴 보자
      </h1>
      <p className="mt-5 text-[13px] text-white/60">API {api === "checking" ? "확인 중…" : api}</p>
    </main>
  );
}
