import { useMemo } from "react";
import { seededRandom } from "../../lib/random";

interface StarDustProps {
  x: number;
  y: number;
  width: number;
  height: number;
  count: number;
  seed?: number;
}

/** 밤하늘에 흩어진 흐린 점들. <svg> 안에서 씁니다. */
export function StarDust({ x, y, width, height, count, seed = 7 }: StarDustProps) {
  const dots = useMemo(() => {
    const random = seededRandom(seed);
    return Array.from({ length: count }, () => ({
      cx: x + random() * width,
      cy: y + random() * height,
      r: 0.6 + random() * 0.9,
      opacity: 0.2 + random() * 0.45,
    }));
  }, [x, y, width, height, count, seed]);

  return (
    <g fill="#ffffff">
      {dots.map((dot, i) => (
        <circle key={i} {...dot} />
      ))}
    </g>
  );
}
