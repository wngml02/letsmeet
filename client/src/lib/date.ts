/** 날짜는 서버와 똑같이 YYYY-MM-DD 문자열로 다룹니다. */

/** 사용자 기기 기준 오늘. toISOString()은 UTC라서 한국의 새벽에는 어제가 나오므로 쓰지 않습니다. */
export function today(): string {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

export function addDays(date: string, days: number): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}
