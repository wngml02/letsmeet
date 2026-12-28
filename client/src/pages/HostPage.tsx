import { Navigate, useParams } from "react-router";
import { ApiError } from "../api/client";
import { openHostSession } from "../api/meetings";
import { LoadFailedScreen, LoadingScreen } from "../components/LoadScreens";
import { useLoad } from "../lib/useLoad";

/** 토큰은 주소의 # 뒤에 있습니다. # 뒤는 서버로 전송되지 않아 접속 기록에 남지 않습니다. */
async function load(id: string): Promise<true> {
  const token = window.location.hash.slice(1);
  if (!token) throw new ApiError(403, "FORBIDDEN", "관리 링크가 올바르지 않아요. 끝까지 복사했는지 확인해 주세요.");
  await openHostSession(id, token);
  return true;
}

/** /m/:id/host#토큰. 방장 쿠키를 받은 뒤 모두의 날짜로 보냅니다. replace라서 토큰이 방문 기록에도 남지 않습니다. */
export function HostPage() {
  const { id = "" } = useParams();
  const { state, reload } = useLoad(load, id);
  if (state.step === "loading") return <LoadingScreen />;
  if (state.step === "failed") return <LoadFailedScreen error={state.error} onRetry={reload} />;
  return <Navigate to={`/m/${id}/all`} replace />;
}
