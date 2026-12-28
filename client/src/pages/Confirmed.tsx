import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import { errorMessage } from "../api/client";
import { cancelConfirm, type Meeting, type Summary } from "../api/meetings";
import { Button, ButtonAnchor } from "../components/Button";
import { PineBranch } from "../components/deco/PineBranch";
import { Snowfall } from "../components/deco/Snowfall";
import { Sparkle } from "../components/deco/Sparkle";
import { StarDust } from "../components/deco/StarDust";
import { getAttendance } from "../lib/attendance";
import { dayOf, formatDate, monthOf, WEEKDAYS, weekdayOf } from "../lib/date";
import { asSubject, asTopic } from "../lib/korean";
import { shareLink } from "../lib/share";
import { speak } from "../lib/time";

interface ConfirmedProps {
  meeting: Meeting;
  summary: Summary;
  onCancelled: () => void;
}

export function Confirmed({ meeting, summary, onCancelled }: ConfirmedProps) {
  const snowing = useJustConfirmed();
  const [message, setMessage] = useState("");
  const [cancelling, setCancelling] = useState(false);

  if (!meeting.confirmed) return null;
  const { date, startMin } = meeting.confirmed;
  const { publicId, name, isHost } = meeting;
  const { coming, maybe, absent, noAnswer } = getAttendance(summary, date, startMin);

  async function handleShare() {
    const title = `${name}, ${formatDate(date)} ${speak(startMin)}`;
    const result = await shareLink(title, `${window.location.origin}/m/${publicId}`);
    if (result === "copied") setMessage("링크를 복사했어요.");
    if (result === "failed") setMessage("공유하지 못했어요. 주소창의 링크를 복사해 주세요.");
  }

  async function handleCancel() {
    if (!window.confirm("확정을 취소할까요? 친구들이 날짜를 다시 고칠 수 있게 돼요.")) return;
    setCancelling(true);
    try {
      await cancelConfirm(publicId);
      onCancelled();
    } catch (err) {
      setMessage(errorMessage(err));
      setCancelling(false);
    }
  }

  return (
    <main className="relative min-h-dvh overflow-hidden bg-confirm text-white">
      <CornerBranches className="left-0" />
      <CornerBranches className="right-0 -scale-x-100" />
      <div className="relative mx-auto flex min-h-dvh max-w-[430px] flex-col px-7 pt-[106px] pb-7">
        <h1 className="text-center text-[25px] leading-[42px] font-semibold">우리, 이날 만나</h1>
        <p className="sr-only">
          {formatDate(date)} {speak(startMin)}
        </p>
        <div className="-mx-7 mb-auto">
          <DateOrnament date={date} startMin={startMin} />
        </div>

        <h2 className="mt-6 text-center text-[16px] leading-6 font-semibold [overflow-wrap:anywhere]">{name}</h2>
        <div className="mt-1.5 text-center text-[14px] leading-[23px] text-white/80">
          {coming.length > 0 && <p>{joinNames(coming, asSubject)} 와요.</p>}
          {maybe.length > 0 && <p>{joinNames(maybe, asTopic)} 아직 애매해요.</p>}
          {absent.length > 0 && <p>{joinNames(absent, asTopic)} 못 와요.</p>}
          {noAnswer.length > 0 && <p>{joinNames(noAnswer, asTopic)} 아직 답이 없어요.</p>}
        </div>

        <p role="status" className="mt-2 min-h-5 text-center text-[13px] leading-5 text-gold">
          {message}
        </p>
        <Button variant="gold" onClick={handleShare} className="mt-2 shrink-0">
          친구들에게 알리기
        </Button>
        <ButtonAnchor
          variant="outlineGold"
          href={`/api/meetings/${publicId}/calendar.ics`}
          download="letsmeet.ics"
          className="mt-2.5 shrink-0"
        >
          내 캘린더에 저장
        </ButtonAnchor>
        <div className="mt-2 flex justify-center gap-6 text-[13px] text-white/75">
          <Link to={`/m/${publicId}/all`} className="flex h-11 items-center underline-offset-4 hover:underline">
            모두의 날짜 보기
          </Link>
          {isHost && (
            <button
              type="button"
              disabled={cancelling}
              onClick={handleCancel}
              className="h-11 underline-offset-4 hover:underline disabled:opacity-50"
            >
              확정 취소하기
            </button>
          )}
        </div>
      </div>
      {snowing && <Snowfall />}
    </main>
  );
}

/** 방금 확정하고 넘어왔으면 true. 표시를 바로 지워서 새로고침하면 눈이 다시 내리지 않습니다. */
function useJustConfirmed(): boolean {
  const location = useLocation();
  const navigate = useNavigate();
  const marked = (location.state as { justConfirmed?: boolean } | null)?.justConfirmed === true;
  const [justConfirmed] = useState(marked); // 표시를 지운 뒤에도 처음 값을 기억합니다.

  useEffect(() => {
    if (marked) navigate(".", { replace: true, state: null });
  }, [marked, navigate]);

  return justConfirmed;
}

/** "민지, 서준, 유나가" 처럼 마지막 이름에만 조사를 붙입니다. */
function joinNames(names: string[], withParticle: (name: string) => string): string {
  return names.map((name, i) => (i === names.length - 1 ? withParticle(name) : name)).join(", ");
}

function CornerBranches({ className }: { className: string }) {
  return (
    <svg viewBox="0 0 150 100" className={`absolute top-0 h-[100px] w-[150px] ${className}`} aria-hidden="true">
      <PineBranch x={-6} y={-6} length={141} angle={16.5} berries={[0.6, 0.79]} />
      <PineBranch x={-6} y={18} length={103} angle={35.5} berries={[0.36, 0.62]} />
    </svg>
  );
}

/** 시안(390px 폭)의 좌표를 그대로 씁니다. */
function DateOrnament({ date, startMin }: { date: string; startMin: number }) {
  return (
    <svg viewBox="0 148 390 344" className="block w-full overflow-visible" aria-hidden="true">
      <StarDust x={6} y={60} width={378} height={500} count={44} />
      <path d="M195 158V205" stroke="#e3bc6a" />
      <rect x={185} y={204.5} width={20} height={14} rx={4} fill="none" stroke="#e3bc6a" strokeWidth={1.2} />
      <circle cx={195} cy={334} r={116} fill="#e3bc6a" />
      <circle cx={195} cy={334} r={108} fill="none" stroke="#a8322a" strokeOpacity={0.6} />
      <g fill="#1b332b" textAnchor="middle">
        <text x={195} y={281} fontSize={17}>
          {monthOf(date)}월
        </text>
        <text x={195} y={365} fontSize={94} fontWeight={600} letterSpacing={-2}>
          {dayOf(date)}
        </text>
        <text x={195} y={397} fontSize={17}>
          {WEEKDAYS[weekdayOf(date)]}요일 {speak(startMin)}
        </text>
      </g>
      <Sparkle x={326} y={226} size={13} />
      <Sparkle x={44} y={400} size={7} />
      <Sparkle x={62} y={236} size={9} color="#ffffff" />
      <Sparkle x={286} y={440} size={13} color="#ffffff" />
      <Sparkle x={346} y={420} size={9} color="#ffffff" />
      <Sparkle x={84} y={470} size={5} color="#ffffff" />
    </svg>
  );
}
