import { ButtonLink } from "../components/Button";
import { PageHeader } from "../components/PageHeader";

export function NotFoundPage() {
  return (
    <main className="min-h-dvh bg-white">
      <PageHeader eyebrow="letsmeet" title="여긴 아무것도 없네" description="링크가 맞는지 한 번 더 봐 주세요." />
      <div className="mx-auto max-w-[430px] px-6 pt-9">
        <ButtonLink to="/" variant="berry">
          처음으로
        </ButtonLink>
      </div>
    </main>
  );
}
