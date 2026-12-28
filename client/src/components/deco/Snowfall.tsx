import { useMemo } from "react";
import { seededRandom } from "../../lib/random";

/** 확정한 순간에 화면 전체에 한 번 내리는 눈. "동작 줄이기"를 켠 기기에서는 보이지 않습니다. */
export function Snowfall({ count = 60 }: { count?: number }) {
  const flakes = useMemo(() => {
    const random = seededRandom(12);
    return Array.from({ length: count }, () => ({
      left: `${random() * 100}%`,
      size: 2 + random() * 4,
      opacity: 0.4 + random() * 0.5,
      animationDuration: `${5 + random() * 5}s`,
      animationDelay: `${random() * 4}s`,
    }));
  }, [count]);

  return (
    <div className="snowfall pointer-events-none fixed inset-0 overflow-hidden" aria-hidden="true">
      {flakes.map(({ size, ...style }, i) => (
        <span
          key={i}
          className="snowflake absolute -top-2 rounded-full bg-white"
          style={{ ...style, width: size, height: size }}
        />
      ))}
    </div>
  );
}
