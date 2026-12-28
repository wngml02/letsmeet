import { useState } from "react";
import { Navigate, useLocation } from "react-router";
import type { CreatedMeeting } from "../api/meetings";
import { Button, ButtonLink } from "../components/Button";
import { PageHeader } from "../components/PageHeader";
import { copyLink, shareLink, type ShareResult } from "../lib/share";

export type CreatedState = CreatedMeeting & { name: string };

const MESSAGES: Record<ShareResult, string> = {
  shared: "",
  cancelled: "",
  copied: "링크를 복사했어요.",
  failed: "복사하지 못했어요. 링크를 길게 눌러 복사해 주세요.",
};

/** 링크는 라우터 state로 받습니다. 새로고침해도 남지만, 주소만 열면 없으므로 만들기 화면으로 보냅니다. */
export function CreatedPage() {
  const created = useLocation().state as CreatedState | null;
  const [message, setMessage] = useState("");

  if (!created) return <Navigate to="/new" replace />;
  const { publicId, name, shareUrl, hostUrl } = created;

  return (
    <main className="min-h-dvh bg-white">
      <PageHeader
        eyebrow={name}
        title={
          <>
            다 됐어,
            <br />
            이제 불러 모으자
          </>
        }
        description="링크를 보내면 바로 고를 수 있어요."
      />
      <div className="mx-auto max-w-[430px] px-6 pt-9 pb-8">
        <h2 className="text-[16px] font-semibold">친구들에게 보낼 링크</h2>
        <LinkText url={shareUrl} />
        <Button
          variant="berry"
          className="mt-4"
          onClick={async () => setMessage(MESSAGES[await shareLink(name, shareUrl)])}
        >
          친구들에게 보내기
        </Button>

        <hr className="my-8 border-line/60" />

        <h2 className="text-[16px] font-semibold">방장용 관리 링크</h2>
        <p className="mt-2 text-[13px] leading-[21px] text-sub">
          날짜를 정할 때 필요해요. 다시 볼 수 없으니 지금 복사해 두고, 친구들에게는 보내지 마세요.
        </p>
        <LinkText url={hostUrl} />
        <Button variant="outline" className="mt-4" onClick={async () => setMessage(MESSAGES[await copyLink(hostUrl)])}>
          관리 링크 복사
        </Button>

        <p role="status" className="mt-4 min-h-5 text-center text-[13px] leading-5 text-ok">
          {message}
        </p>
        <ButtonLink to={`/m/${publicId}`} variant="outline" className="mt-2">
          내 날짜 고르러 가기
        </ButtonLink>
      </div>
    </main>
  );
}

function LinkText({ url }: { url: string }) {
  return <p className="mt-3 rounded-[10px] bg-no px-3.5 py-3 text-[13px] leading-5 break-all select-all">{url}</p>;
}
