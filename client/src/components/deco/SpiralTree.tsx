import { useMemo } from "react";
import { seededRandom } from "../../lib/random";
import { Sparkle } from "./Sparkle";

interface SpiralTreeProps {
  /** 가운데 x */
  cx: number;
  /** 꼭대기 y (별 바로 아래) */
  top: number;
  height: number;
  /** 바닥 너비의 절반 */
  halfWidth: number;
  /** 불빛이 감긴 바퀴 수 */
  turns: number;
  /** 불빛 크기 배율 */
  lightScale?: number;
  starSize: number;
}

interface Light {
  x: number;
  y: number;
  r: number;
  color: string;
  front: boolean;
  /** 깜빡임 시작 시점(초). null이면 깜빡이지 않습니다. */
  delay: number | null;
}

const LIGHT_COLORS = ["#fff6dc", "#e3bc6a", "#e3bc6a", "#fff6dc", "#d9776a"];

/** 작은 불빛이 나선형으로 감긴 트리. <svg> 안에서 씁니다. */
export function SpiralTree({ cx, top, height, halfWidth, turns, lightScale = 1, starSize }: SpiralTreeProps) {
  const lights = useMemo(
    () => buildLights({ cx, top, height, halfWidth, turns, lightScale }),
    [cx, top, height, halfWidth, turns, lightScale],
  );
  const bottom = top + height;

  return (
    <g>
      <path
        d={`M${cx} ${top}L${cx + halfWidth} ${bottom}Q${cx} ${bottom + halfWidth * 0.22} ${cx - halfWidth} ${bottom}Z`}
        fill="#17392f"
      />
      {lights.map((light, i) => (
        <circle
          key={i}
          cx={light.x}
          cy={light.y}
          r={light.r}
          fill={light.color}
          opacity={light.front ? 1 : 0.35}
          className={light.delay === null ? undefined : "twinkle"}
          style={light.delay === null ? undefined : { animationDelay: `${light.delay}s` }}
        />
      ))}
      <Sparkle x={cx} y={top - starSize * 0.85} size={starSize} />
    </g>
  );
}

type Shape = Required<Omit<SpiralTreeProps, "starSize">>;

/**
 * 원뿔을 감고 내려오는 나선 위에 불빛을 놓습니다.
 * 각도 0이 왼쪽 끝, 0~π가 앞면(왼쪽→오른쪽), π~2π가 뒷면입니다. 뒷면은 작고 흐리게 그립니다.
 */
function buildLights({ cx, top, height, halfWidth, turns, lightScale }: Shape): Light[] {
  const random = seededRandom(27);
  const lights: Light[] = [];
  let t = 0.15; // 지금까지 감은 바퀴 수

  while (t <= turns) {
    const angle = 2 * Math.PI * (t - 0.75);
    const radius = halfWidth * 1.05 * (t / turns);
    const front = Math.sin(angle) >= 0;
    const size = random();

    lights.push({
      x: cx - radius * Math.cos(angle),
      y: top + height * (t / turns) + radius * 0.13 * Math.sin(angle),
      r: (front ? 1 + size * size * 1.6 : 0.75) * lightScale,
      color: LIGHT_COLORS[Math.floor(random() * LIGHT_COLORS.length)]!,
      front,
      delay: front && random() < 0.4 ? -random() * 4 : null,
    });

    // 아래로 갈수록 한 바퀴가 길어지므로, 간격이 일정하게 보이도록 나아가는 각도를 줄입니다.
    const gap = (front ? 6 + random() * 4 : 8) * lightScale;
    t += Math.min(gap / (2 * Math.PI * Math.max(radius, 1)), 0.09);
  }
  return lights;
}
