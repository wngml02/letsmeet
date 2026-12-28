import { useEffect, useState } from "react";
import { useParams } from "react-router";
import { ApiError, errorMessage } from "../api/client";
import { type Entry, getMeeting, getMyEntries, type Meeting } from "../api/meetings";
import { Button } from "../components/Button";
import { JoinForm } from "../components/JoinForm";
import { PageHeader } from "../components/PageHeader";
import { formatDate } from "../lib/date";
import { formatTime } from "../lib/time";
import { MyDates } from "./MyDates";
import { NotFoundPage } from "./NotFoundPage";

type LoadState =
  | { step: "loading" }
  | { step: "failed"; error: unknown }
  | { step: "ready"; meeting: Meeting; entries: Entry[] };

async function load(id: string): Promise<LoadState> {
  try {
    const meeting = await getMeeting(id);
    const entries = meeting.me && !meeting.confirmed ? (await getMyEntries(id)).entries : [];
    return { step: "ready", meeting, entries };
  } catch (error) {
    return { step: "failed", error };
  }
}

/** /m/:id. 약속을 불러온 뒤 참여 전이면 참여 화면, 참여했으면 내 날짜 화면을 보여 줍니다. */
export function MeetingPage() {
  const { id = "" } = useParams();
  // key가 바뀌면 React가 새로 만들기 때문에, 다른 약속으로 옮겨도 이전 상태가 남지 않습니다.
  return <MeetingLoader key={id} id={id} />;
}

function MeetingLoader({ id }: { id: string }) {
  const [state, setState] = useState<LoadState>({ step: "loading" });
  const [attempt, setAttempt] = useState(0); // 숫자를 올리면 아래 effect가 다시 실행됩니다.

  useEffect(() => {
    let ignore = false; // 화면을 떠난 뒤 늦게 온 응답은 버립니다.
    void load(id).then((next) => {
      if (!ignore) setState(next);
    });
    return () => {
      ignore = true;
    };
  }, [id, attempt]);

  function reload() {
    setState({ step: "loading" });
    setAttempt((n) => n + 1);
  }

  if (state.step === "loading") {
    return (
      <main className="min-h-dvh bg-white" aria-busy="true">
        <PageHeader eyebrow="letsmeet" title="잠깐만," description="약속을 불러오고 있어요." />
      </main>
    );
  }

  if (state.step === "failed") {
    if (state.error instanceof ApiError && state.error.status === 404) return <NotFoundPage />;
    return (
      <main className="min-h-dvh bg-white">
        <PageHeader eyebrow="letsmeet" title="불러오지 못했어" description={errorMessage(state.error)} />
        <div className="mx-auto max-w-[430px] px-6 pt-9">
          <Button variant="berry" onClick={reload}>
            다시 불러오기
          </Button>
        </div>
      </main>
    );
  }

  const { meeting, entries } = state;

  // TODO: 확정 화면을 만들면 바꿉니다.
  if (meeting.confirmed) {
    const { date, startMin } = meeting.confirmed;
    return (
      <main className="min-h-dvh bg-white">
        <PageHeader
          eyebrow={meeting.name}
          title="우리, 이날 만나"
          description={`${formatDate(date)} ${formatTime(startMin)}`}
        />
      </main>
    );
  }

  if (meeting.me) {
    return <MyDates meeting={meeting} nickname={meeting.me.nickname} initialEntries={entries} onLeft={reload} />;
  }

  return (
    <main className="min-h-dvh bg-white">
      <PageHeader
        eyebrow={meeting.name}
        title={
          <>
            반가워,
            <br />
            누구야?
          </>
        }
        description={
          meeting.participantCount > 0 ? `벌써 ${meeting.participantCount}명이 들어왔어요.` : "가입 없이 바로 고를 수 있어요."
        }
      />
      <div className="mx-auto max-w-[430px] px-6 pt-9 pb-8">
        <JoinForm meetingId={id} onJoined={reload} />
      </div>
    </main>
  );
}
