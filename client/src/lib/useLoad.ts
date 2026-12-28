import { useEffect, useState } from "react";

export type LoadState<T> = { step: "loading" } | { step: "failed"; error: unknown } | { step: "ready"; data: T };

/**
 * 화면이 열릴 때 데이터를 불러오는 훅.
 * load는 컴포넌트 밖에 선언한 함수여야 합니다. 안에서 만들면 그릴 때마다 새 함수라 계속 다시 불러옵니다.
 */
export function useLoad<T>(load: (id: string) => Promise<T>, id: string) {
  const [state, setState] = useState<LoadState<T>>({ step: "loading" });
  const [attempt, setAttempt] = useState(0); // 숫자를 올리면 아래 effect가 다시 실행됩니다.

  useEffect(() => {
    let ignore = false; // 화면을 떠난 뒤 늦게 온 응답은 버립니다.
    load(id).then(
      (data) => !ignore && setState({ step: "ready", data }),
      (error: unknown) => !ignore && setState({ step: "failed", error }),
    );
    return () => {
      ignore = true;
    };
  }, [load, id, attempt]);

  function reload() {
    setState({ step: "loading" });
    setAttempt((n) => n + 1);
  }

  return { state, reload };
}
