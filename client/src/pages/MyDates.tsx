import { useState } from "react";
import { ApiError, errorMessage } from "../api/client";
import { type Entry, leaveMeeting, type Meeting, saveMyEntries } from "../api/meetings";
import { Button, ButtonLink } from "../components/Button";
import { Calendar } from "../components/Calendar";
import { DayCell } from "../components/DayCell";
import { DayPanel } from "../components/DayPanel";
import { JoinForm } from "../components/JoinForm";
import { PageHeader } from "../components/PageHeader";
import { today } from "../lib/date";
import { callName } from "../lib/korean";

/** 날짜로 바로 찾을 수 있게 { "2026-12-27": 응답 } 모양으로 둡니다. 고르지 않은 날짜는 없습니다. */
type Draft = Readonly<Record<string, Entry>>;

interface MyDatesProps {
  meeting: Meeting;
  nickname: string;
  initialEntries: Entry[];
  onLeft: () => void;
}

export function MyDates({ meeting, nickname, initialEntries, onLeft }: MyDatesProps) {
  const { publicId, startDate, endDate } = meeting;
  const [draft, setDraft] = useState<Draft>(() => Object.fromEntries(initialEntries.map((e) => [e.date, e])));
  const [savedDraft, setSavedDraft] = useState(draft); // 서버에 마지막으로 저장된 값
  const [selected, setSelected] = useState(() => {
    const now = today();
    return now >= startDate && now <= endDate ? now : startDate;
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedOnce, setSavedOnce] = useState(false);
  const [sessionExpired, setSessionExpired] = useState(false);

  // draft는 고칠 때마다 새 객체로 바뀌므로, 같은 객체인지만 보면 저장할 게 있는지 알 수 있습니다.
  const dirty = draft !== savedDraft;

  function changeEntry(entry: Entry | undefined) {
    const { [selected]: _removed, ...rest } = draft;
    setDraft(entry ? { ...rest, [selected]: entry } : rest);
    setError(null);
  }

  async function handleSave() {
    setSaving(true);
    setError(null);
    try {
      await saveMyEntries(publicId, Object.values(draft));
      // 저장하는 사이에 더 고쳤을 수 있으므로 draft는 건드리지 않고, 보낸 값만 저장됨으로 표시합니다.
      setSavedDraft(draft);
      setSavedOnce(true);
    } catch (err) {
      // draft가 그대로 남아 있으므로 실패해도 고른 날짜는 사라지지 않습니다.
      if (err instanceof ApiError && err.status === 401) setSessionExpired(true);
      else setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  async function handleLeave() {
    if (dirty && !window.confirm("저장하지 않은 날짜가 있어요. 그래도 나갈까요?")) return;
    try {
      await leaveMeeting(publicId);
      onLeft();
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  if (sessionExpired) {
    return (
      <main className="min-h-dvh bg-white">
        <PageHeader eyebrow={meeting.name} title="한 번만 더 확인할게" description="들어온 지 오래돼서 접속이 풀렸어요." />
        <div className="mx-auto max-w-[430px] px-6 pt-9 pb-8">
          <JoinForm meetingId={publicId} fixedNickname={nickname} onJoined={() => setSessionExpired(false)} />
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-dvh bg-white">
      <PageHeader
        eyebrow={meeting.name}
        title={
          <>
            {callName(nickname)},
            <br />
            언제 시간 돼?
          </>
        }
        description="날짜를 누르고 편하게 적어줘요."
      />
      <div className="mx-auto max-w-[430px] px-6 pt-11 pb-8">
        <Calendar
          startDate={startDate}
          endDate={endDate}
          initialDate={selected}
          renderDay={(date, label) => (
            <DayCell
              date={date}
              label={label}
              entry={draft[date]}
              selected={date === selected}
              onSelect={() => setSelected(date)}
            />
          )}
        />
        <hr className="mt-10 mb-4 border-line/60" />
        <DayPanel date={selected} entry={draft[selected]} onChange={changeEntry} />

        <p
          role={error ? "alert" : "status"}
          className={`mt-4 min-h-5 text-center text-[13px] leading-5 ${error ? "text-berry" : "text-ok"}`}
        >
          {error ?? (dirty ? "아직 저장하지 않았어요." : savedOnce && "저장했어요.")}
        </p>
        <Button variant="berry" disabled={saving} onClick={handleSave} className="mt-3">
          {saving ? "저장하는 중…" : "내 날짜 저장하기"}
        </Button>
        {/* 저장하지 않고 옮겨 가면 고른 내용이 사라지므로, 저장된 상태에서만 보여 줍니다. */}
        {!dirty && (
          <ButtonLink to={`/m/${publicId}/all`} variant="outline" className="mt-2.5">
            모두의 날짜 보기
          </ButtonLink>
        )}
        <button
          type="button"
          onClick={handleLeave}
          className="mt-2 h-11 w-full text-[13px] text-sub underline-offset-4 hover:underline"
        >
          다른 이름으로 들어가기
        </button>
      </div>
    </main>
  );
}
