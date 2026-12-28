import { ApiError, errorMessage } from "../api/client";
import { NotFoundPage } from "../pages/NotFoundPage";
import { Button } from "./Button";
import { PageHeader } from "./PageHeader";

export function LoadingScreen() {
  return (
    <main className="min-h-dvh bg-white" aria-busy="true">
      <PageHeader eyebrow="letsmeet" title="잠깐만," description="약속을 불러오고 있어요." />
    </main>
  );
}

/** 없는 약속이면 404 화면, 그 밖의 오류면 다시 불러오기 버튼을 보여 줍니다. */
export function LoadFailedScreen({ error, onRetry }: { error: unknown; onRetry: () => void }) {
  if (error instanceof ApiError && error.status === 404) return <NotFoundPage />;
  return (
    <main className="min-h-dvh bg-white">
      <PageHeader eyebrow="letsmeet" title="불러오지 못했어" description={errorMessage(error)} />
      <div className="mx-auto max-w-[430px] px-6 pt-9">
        <Button variant="berry" onClick={onRetry}>
          다시 불러오기
        </Button>
      </div>
    </main>
  );
}
