import { ButtonLink } from "../components/Button";
import { Ornament } from "../components/deco/Ornament";
import { Sparkle } from "../components/deco/Sparkle";
import { SpiralTree } from "../components/deco/SpiralTree";
import { StarDust } from "../components/deco/StarDust";

export function HomePage() {
  return (
    <main className="min-h-dvh overflow-hidden bg-night text-white">
      <div className="mx-auto flex min-h-dvh max-w-[430px] flex-col px-7 pt-6 pb-7">
        <p className="text-[16px] font-medium text-gold">letsmeet</p>
        <h1 className="mt-7 text-[32px] leading-[42px] font-semibold">
          올해 가기 전에
          <br />
          얼굴 보자
        </h1>
        <p className="mt-3.5 text-[14px] leading-6 text-white/75">
          되는 날만 고르면
          <br />
          다 같이 볼 날이 반짝여요.
        </p>

        <div className="-mx-7 my-auto">
          <TreeScene />
        </div>

        <ButtonLink to="/new" variant="gold" className="mt-6 shrink-0">
          약속 만들기
        </ButtonLink>
        <p className="mt-3 text-center text-[13px] text-white/70">가입 없이 링크 하나로 끝나요</p>
      </div>
    </main>
  );
}

/** 시안(390px 폭)의 좌표를 그대로 쓰고, 화면 폭에 맞춰 통째로 늘어납니다. */
function TreeScene() {
  return (
    <svg viewBox="0 232 390 450" className="block w-full overflow-visible" aria-hidden="true">
      <StarDust x={10} y={180} width={372} height={400} count={38} />
      <ellipse cx={195} cy={672} rx={150} ry={5} fill="#e3bc6a" opacity={0.13} />
      <SpiralTree cx={195} top={275} height={364} halfWidth={119} turns={8} starSize={20} />

      <Sparkle x={330} y={232} size={9} />
      <Sparkle x={316} y={372} size={11} />
      <Sparkle x={48} y={470} size={9} />
      <Sparkle x={62} y={330} size={7} color="#ffffff" />
      <Sparkle x={346} y={492} size={6} color="#ffffff" />

      <Ornament x={178} y={392} label="22" />
      <Ornament x={226} y={446} label="25" />
      <Ornament x={150} y={486} label="26" />
      <Ornament x={128} y={574} label="30" />
      <Ornament x={268} y={584} label="31" />
      <Ornament x={208} y={532} label="27" highlight />
      <Sparkle x={238} y={510} size={7} color="#ffffff" />
    </svg>
  );
}
