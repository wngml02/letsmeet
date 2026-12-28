export type ShareResult = "shared" | "copied" | "cancelled" | "failed";

/** 공유 창을 띄우고, 지원하지 않는 환경이면 링크를 복사합니다. */
export async function shareLink(title: string, url: string): Promise<ShareResult> {
  if (navigator.share) {
    try {
      await navigator.share({ title, url });
      return "shared";
    } catch (err) {
      // 사용자가 공유 창을 그냥 닫은 경우는 오류가 아닙니다.
      if (err instanceof DOMException && err.name === "AbortError") return "cancelled";
    }
  }
  return copyLink(url);
}

export async function copyLink(url: string): Promise<ShareResult> {
  try {
    await navigator.clipboard.writeText(url);
    return "copied";
  } catch {
    return "failed";
  }
}
