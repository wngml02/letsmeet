import { useState } from "react";
import { useNavigate } from "react-router";
import { errorMessage } from "../api/client";
import { confirmMeeting, type Segment } from "../api/meetings";
import { START_TIMES } from "../lib/time";
import { Button } from "./Button";
import { TimeSelect } from "./TimeSelect";

const EVENING = 18 * 60;

/** 겹치는 구간의 시작을 제안합니다. 새벽부터 다 되는 날이면 저녁 6시를, 그 전에 끝나면 끝나기 두 시간 전을 제안합니다. */
function suggestStart(best: Segment | null): number {
  if (!best) return EVENING;
  if (best.startMin > 0) return best.startMin;
  return best.endMin > EVENING ? EVENING : Math.max(0, best.endMin - 120);
}

interface ConfirmFormProps {
  meetingId: string;
  date: string;
  dateLabel: string;
  best: Segment | null;
}

/** 방장에게만 보이는 확정 영역 */
export function ConfirmForm({ meetingId, date, dateLabel, best }: ConfirmFormProps) {
  const navigate = useNavigate();
  const [startMin, setStartMin] = useState(() => suggestStart(best));
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleConfirm() {
    setConfirming(true);
    setError(null);
    try {
      await confirmMeeting(meetingId, date, startMin);
      navigate(`/m/${meetingId}`, { state: { justConfirmed: true } });
    } catch (err) {
      setError(errorMessage(err));
      setConfirming(false);
    }
  }

  return (
    <div className="mt-6">
      <div className="flex items-center justify-between gap-4">
        <p className="text-[14px]">{dateLabel} 몇 시에 만날까요?</p>
        <div className="w-[136px] shrink-0">
          <TimeSelect
            label="만나는 시간"
            value={startMin}
            options={START_TIMES}
            optional={false}
            onChange={(value) => setStartMin(value ?? 0)}
          />
        </div>
      </div>
      {error && (
        <p role="alert" className="mt-3 text-center text-[13px] leading-5 text-berry">
          {error}
        </p>
      )}
      <Button variant="berry" disabled={confirming} onClick={handleConfirm} className="mt-4">
        {confirming ? "정하는 중…" : `${dateLabel}로 정하기`}
      </Button>
    </div>
  );
}
