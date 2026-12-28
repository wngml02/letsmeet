/** 이름을 부르는 말. 받침이 있으면 "하은아", 없으면 "민지야", 한글이 아니면 이름만 씁니다. */
export function callName(name: string): string {
  const code = name.charCodeAt(name.length - 1) - 0xac00; // 한글 음절은 "가"부터 받침 28개씩 묶여 있습니다.
  if (code < 0 || code > 11171) return name;
  return name + (code % 28 === 0 ? "야" : "아");
}
