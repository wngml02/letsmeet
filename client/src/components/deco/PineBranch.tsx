interface PineBranchProps {
  /** 가지가 시작하는 곳 */
  x: number;
  y: number;
  length: number;
  /** 뻗는 방향(도). 0이 오른쪽, 90이 아래 */
  angle: number;
  /** 열매 위치. 가지 길이에 대한 비율(0~1) */
  berries?: number[];
}

const NEEDLE_GAP = 6;

/** 가는 선으로 그린 솔가지. <svg> 안에서 씁니다. */
export function PineBranch({ x, y, length, angle, berries = [] }: PineBranchProps) {
  const count = Math.floor(length / NEEDLE_GAP);
  // 가지 위의 점마다 앞쪽으로 기운 잎 두 개를 위아래로 그립니다.
  const needles = Array.from({ length: count + 1 }, (_, i) => {
    const at = length - i * NEEDLE_GAP;
    const size = Math.min(17, 11 + i); // 끝으로 갈수록 잎이 짧습니다.
    return `M${at + size * 0.75} ${-size * 0.75}L${at} 0L${at + size * 0.75} ${size * 0.75}`;
  }).join("");

  return (
    <g transform={`translate(${x} ${y}) rotate(${angle})`}>
      <path
        d={`M0 0H${length}${needles}`}
        fill="none"
        stroke="#2c6450"
        strokeWidth={1.5}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {berries.map((at) => (
        <circle key={at} cx={length * at} cy={0} r={2.5} fill="#e3bc6a" />
      ))}
    </g>
  );
}
