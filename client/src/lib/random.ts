/**
 * 시드가 같으면 항상 같은 순서로 0~1 값을 내는 난수(mulberry32).
 * 불빛과 별을 흩뿌릴 때 씁니다. Math.random()을 쓰면 다시 그릴 때마다 위치가 바뀝니다.
 */
export function seededRandom(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
