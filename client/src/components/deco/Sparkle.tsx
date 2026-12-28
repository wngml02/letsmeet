interface SparkleProps {
  x: number;
  y: number;
  /** 중심에서 뾰족한 끝까지의 길이 */
  size: number;
  color?: string;
}

/** 네 갈래로 반짝이는 별. <svg> 안에서 씁니다. */
export function Sparkle({ x, y, size, color = "#e3bc6a" }: SparkleProps) {
  const c = size * 0.2; // 작을수록 가운데가 더 오목해집니다.
  const d = `M0 ${-size}Q${c} ${-c} ${size} 0Q${c} ${c} 0 ${size}Q${-c} ${c} ${-size} 0Q${-c} ${-c} 0 ${-size}Z`;
  return <path d={d} fill={color} transform={`translate(${x} ${y})`} />;
}
