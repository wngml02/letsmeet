import { type FormEvent, useState } from "react";
import { errorMessage } from "../api/client";
import { joinMeeting } from "../api/meetings";
import { Button } from "./Button";
import { Field } from "./Field";

interface JoinFormProps {
  meetingId: string;
  /** 있으면 닉네임을 고정하고 PIN만 받습니다. 접속이 풀려서 다시 확인할 때 씁니다. */
  fixedNickname?: string;
  onJoined: () => void;
}

export function JoinForm({ meetingId, fixedNickname, onJoined }: JoinFormProps) {
  const [nickname, setNickname] = useState(fixedNickname ?? "");
  const [pin, setPin] = useState("");
  const [joining, setJoining] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!nickname.trim()) return setError("닉네임을 적어 주세요.");
    if (!/^\d{4}$/.test(pin)) return setError("PIN은 숫자 4자리로 적어 주세요.");

    setJoining(true);
    setError(null);
    try {
      await joinMeeting(meetingId, nickname.trim(), pin);
      onJoined();
    } catch (err) {
      setError(errorMessage(err));
      setJoining(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      <Field
        label="닉네임"
        value={nickname}
        onChange={(e) => setNickname(e.target.value)}
        readOnly={fixedNickname !== undefined}
        maxLength={12}
        placeholder="친구들이 알아볼 이름"
        autoComplete="off"
      />
      <div className="mt-6">
        <Field
          label="PIN 숫자 4자리"
          // type="password"는 브라우저가 비밀번호 저장을 물어보므로, 보이는 숫자로 받습니다.
          value={pin}
          onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 4))}
          inputMode="numeric"
          placeholder="0000"
          autoComplete="off"
        />
      </div>
      <p className="mt-3 text-[13px] leading-[21px] text-sub">
        {fixedNickname === undefined
          ? "다음에 같은 닉네임과 PIN으로 들어오면 고칠 수 있어요."
          : "고른 날짜는 그대로 있어요. 확인한 뒤 다시 저장해 주세요."}
      </p>
      <p role="alert" className="mt-3 min-h-5 text-[13px] leading-5 text-berry">
        {error}
      </p>
      <Button type="submit" variant="berry" disabled={joining} className="mt-4">
        {joining ? "들어가는 중…" : "들어가기"}
      </Button>
    </form>
  );
}
