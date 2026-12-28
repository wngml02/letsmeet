import type { ReactNode } from "react";
import { Sparkle } from "./deco/Sparkle";
import { SpiralTree } from "./deco/SpiralTree";
import { StarDust } from "./deco/StarDust";

interface PageHeaderProps {
  eyebrow: ReactNode;
  title: ReactNode;
  description?: ReactNode;
}

/** 흰 화면 위쪽의 밤하늘 머리말. 오른쪽에 작은 트리가 있습니다. */
export function PageHeader({ eyebrow, title, description }: PageHeaderProps) {
  return (
    <header className="overflow-hidden bg-night text-white">
      <div className="relative mx-auto min-h-[188px] max-w-[430px] px-6 pt-8 pb-8">
        <svg viewBox="0 0 150 188" className="absolute top-0 right-0 h-[188px] w-[150px]" aria-hidden="true">
          <StarDust x={4} y={8} width={142} height={150} count={12} />
          <SpiralTree cx={84} top={57} height={90} halfWidth={42} turns={6} lightScale={0.8} starSize={11} />
          <Sparkle x={32} y={74} size={6} color="#ffffff" />
          <Sparkle x={128} y={92} size={6} />
          <Sparkle x={24} y={130} size={5} />
        </svg>
        <div className="relative pr-[110px] [overflow-wrap:anywhere]">
          <p className="text-[13px] leading-5 text-gold">{eyebrow}</p>
          <h1 className="mt-1.5 text-[25px] leading-[34px] font-semibold">{title}</h1>
          {description && <p className="mt-3 text-[13px] leading-[21px] text-white/70">{description}</p>}
        </div>
      </div>
    </header>
  );
}
