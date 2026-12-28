import { useParams } from "react-router";
import { type Entry, getMeeting, getMyEntries, type Meeting } from "../api/meetings";
import { JoinForm } from "../components/JoinForm";
import { LoadFailedScreen, LoadingScreen } from "../components/LoadScreens";
import { PageHeader } from "../components/PageHeader";
import { formatDate } from "../lib/date";
import { formatTime } from "../lib/time";
import { useLoad } from "../lib/useLoad";
import { MyDates } from "./MyDates";

async function load(id: string): Promise<{ meeting: Meeting; entries: Entry[] }> {
  const meeting = await getMeeting(id);
  const entries = meeting.me && !meeting.confirmed ? (await getMyEntries(id)).entries : [];
  return { meeting, entries };
}

/** /m/:id. 약속을 불러온 뒤 참여 전이면 참여 화면, 참여했으면 내 날짜 화면을 보여 줍니다. */
export function MeetingPage() {
  const { id = "" } = useParams();
  // key가 바뀌면 React가 새로 만들기 때문에, 다른 약속으로 옮겨도 이전 상태가 남지 않습니다.
  return <MeetingLoader key={id} id={id} />;
}

function MeetingLoader({ id }: { id: string }) {
  const { state, reload } = useLoad(load, id);
  if (state.step === "loading") return <LoadingScreen />;
  if (state.step === "failed") return <LoadFailedScreen error={state.error} onRetry={reload} />;

  const { meeting, entries } = state.data;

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
