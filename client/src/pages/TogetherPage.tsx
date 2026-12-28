import { useState } from "react";
import { useParams } from "react-router";
import { getMeeting, getSummary, type Summary } from "../api/meetings";
import { ButtonLink } from "../components/Button";
import { Calendar } from "../components/Calendar";
import { ConfirmForm } from "../components/ConfirmForm";
import { CountCell } from "../components/CountCell";
import { DayDetail } from "../components/DayDetail";
import { LoadFailedScreen, LoadingScreen } from "../components/LoadScreens";
import { PageHeader } from "../components/PageHeader";
import { RecommendList } from "../components/RecommendList";
import { shortDate } from "../lib/date";
import { periodOf } from "../lib/time";
import { useLoad } from "../lib/useLoad";

async function load(id: string) {
  const [summary, meeting] = await Promise.all([getSummary(id), getMeeting(id)]);
  return { summary, isHost: meeting.isHost };
}

/** /m/:id/all */
export function TogetherPage() {
  const { id = "" } = useParams();
  return <TogetherLoader key={id} id={id} />;
}

function TogetherLoader({ id }: { id: string }) {
  const { state, reload } = useLoad(load, id);
  if (state.step === "loading") return <LoadingScreen />;
  if (state.step === "failed") return <LoadFailedScreen error={state.error} onRetry={reload} />;
  return <Together {...state.data} />;
}

function Together({ summary, isHost }: { summary: Summary; isHost: boolean }) {
  const { meeting, participants, respondedCount, days, recommendations } = summary;
  const bestDate = recommendations[0]?.date;
  const [selected, setSelected] = useState(bestDate ?? meeting.startDate);
  const [jumps, setJumps] = useState(0); // 추천을 누른 횟수

  const dayByDate = new Map(days.map((day) => [day.date, day]));
  const max = Math.max(0, ...days.map((day) => day.maxAvailable));

  return (
    <main className="min-h-dvh bg-white">
      <PageHeader
        eyebrow={meeting.name}
        title={<Title summary={summary} max={max} />}
        description={
          participants.length === 0 ? (
            "링크를 보내고 조금만 기다려 봐요."
          ) : (
            <>
              {participants.length}명 중 {respondedCount}명이 답했어요.
              <br />
              숫자는 동시에 되는 사람 수예요.
            </>
          )
        }
      />
      <div className="mx-auto max-w-[430px] px-6 pt-[22px] pb-8">
        {/* 추천을 누를 때마다 key가 바뀌어 달력이 새로 만들어지고, 그 날짜가 있는 달이 펴집니다. */}
        <Calendar
          key={jumps}
          startDate={meeting.startDate}
          endDate={meeting.endDate}
          initialDate={selected}
          renderDay={(date, label) => (
            <CountCell
              date={date}
              label={label}
              count={dayByDate.get(date)?.maxAvailable ?? 0}
              max={max}
              best={date === bestDate}
              selected={date === selected}
              onSelect={() => setSelected(date)}
            />
          )}
        />

        <hr className="mt-[26px] mb-4 border-line/60" />
        <DayDetail date={selected} day={dayByDate.get(selected)} participants={participants} />

        {recommendations.length > 0 && (
          <>
            <hr className="mt-7 mb-4 border-line/60" />
            <h2 className="mb-1 text-[16px] leading-6 font-semibold">추천 날짜</h2>
            <RecommendList
              items={recommendations}
              baseDate={meeting.startDate}
              onSelect={(date) => {
                setSelected(date);
                setJumps(jumps + 1);
              }}
            />
          </>
        )}

        {isHost && !meeting.confirmed && (
          <ConfirmForm
            key={selected} // 날짜를 바꾸면 그 날짜에 맞는 시작 시간으로 새로 시작합니다.
            meetingId={meeting.publicId}
            date={selected}
            dateLabel={shortDate(selected, meeting.startDate)}
            best={dayByDate.get(selected)?.best ?? null}
          />
        )}
        <ButtonLink to={`/m/${meeting.publicId}`} variant="outline" className={isHost ? "mt-2.5" : "mt-7"}>
          {meeting.confirmed ? "정해진 날 보기" : "내 날짜 고르러 가기"}
        </ButtonLink>
      </div>
    </main>
  );
}

function Title({ summary, max }: { summary: Summary; max: number }) {
  const best = summary.recommendations[0];
  if (!best) {
    return (
      <>
        아직
        <br />
        {summary.respondedCount === 0 ? "답이 없어요" : "되는 날이 없어요"}
      </>
    );
  }
  // 추천은 안 되는 사람이 적은 순이라, 1위가 가장 많이 되는 날이 아닐 수도 있습니다.
  const mostPeople = best.available.length === max;
  return (
    <>
      {shortDate(best.date, summary.meeting.startDate)}
      {best.startMin > 0 && ` ${periodOf(best.startMin)}`}에
      <br />
      {mostPeople ? "제일 많이 돼요" : "제일 잘 맞아요"}
    </>
  );
}
