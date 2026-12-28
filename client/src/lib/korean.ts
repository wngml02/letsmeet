/** 마지막 글자에 받침이 있는지. 한글이 아니면 null */
function hasFinalConsonant(name: string): boolean | null {
  const code = name.charCodeAt(name.length - 1) - 0xac00; // 한글 음절은 "가"부터 받침 28개씩 묶여 있습니다.
  if (code < 0 || code > 11171) return null;
  return code % 28 !== 0;
}

function attach(name: string, withFinal: string, withoutFinal: string, other: string): string {
  const final = hasFinalConsonant(name);
  if (final === null) return name + other;
  return name + (final ? withFinal : withoutFinal);
}

/** 하은아, 민지야, Tom */
export const callName = (name: string) => attach(name, "아", "야", "");
/** 하은이가, 민지가, Tom님이 */
export const asSubject = (name: string) => attach(name, "이가", "가", "님이");
/** 하은이는, 민지는, Tom님은 */
export const asTopic = (name: string) => attach(name, "이는", "는", "님은");
