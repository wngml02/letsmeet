import { type FormEvent, useState } from "react";
import { useNavigate } from "react-router";
import { ApiError } from "../api/client";
import { createMeeting } from "../api/meetings";
import { Button } from "../components/Button";
import { Field } from "../components/Field";
import { PageHeader } from "../components/PageHeader";
import { addDays, today } from "../lib/date";
import type { CreatedState } from "./CreatedPage";

export function CreatePage() {
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [startDate, setStartDate] = useState(today);
  const [endDate, setEndDate] = useState(() => addDays(today(), 13));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault(); // 브라우저가 페이지를 새로 여는 기본 동작을 막습니다.
    if (!name.trim()) return setError("약속 이름을 적어 주세요.");
    if (!startDate || !endDate) return setError("후보 기간을 골라 주세요.");
    if (endDate < startDate) return setError("끝나는 날이 시작하는 날보다 빨라요.");

    setSaving(true);
    setError(null);
    try {
      const created = await createMeeting({ name: name.trim(), startDate, endDate });
      const state: CreatedState = { ...created, name: name.trim() };
      navigate("/new/done", { state, replace: true });
    } catch (err) {
      // 입력값은 state에 그대로 있으므로, 실패해도 다시 적을 필요가 없습니다.
      setError(err instanceof ApiError ? err.message : "잠시 후 다시 시도해 주세요.");
      setSaving(false);
    }
  }

  return (
    <main className="min-h-dvh bg-white">
      <PageHeader
        eyebrow="새 약속"
        title={
          <>
            우리,
            <br />
            언제쯤 볼까?
          </>
        }
        description="기간만 정하면 친구들이 되는 날을 골라요."
      />
      <form onSubmit={handleSubmit} noValidate className="mx-auto max-w-[430px] px-6 pt-9 pb-8">
        <Field
          label="약속 이름"
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={40}
          placeholder="고등학교 친구들 송년회"
          autoComplete="off"
        />
        <div className="mt-6 grid grid-cols-2 gap-3">
          <Field label="언제부터" type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
          <Field
            label="언제까지"
            type="date"
            value={endDate}
            min={startDate}
            onChange={(e) => setEndDate(e.target.value)}
          />
        </div>

        <p role="alert" className="mt-4 min-h-5 text-[13px] leading-5 text-berry">
          {error}
        </p>
        <Button type="submit" variant="berry" disabled={saving} className="mt-4">
          {saving ? "만드는 중…" : "약속 만들기"}
        </Button>
      </form>
    </main>
  );
}
