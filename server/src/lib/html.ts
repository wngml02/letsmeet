const ENTITIES: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };

export function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (char) => ENTITIES[char]!);
}

export interface PageMeta {
  title: string;
  description: string;
  url: string;
  image: string;
}

const OG_BLOCK = /<!-- og:start -->[\s\S]*<!-- og:end -->/;

/** 빌드된 index.html의 og 표시 사이를 약속 정보로 바꿉니다. 사용자가 적은 값은 모두 이스케이프합니다. */
export function injectMeta(html: string, meta: PageMeta): string {
  const tag = (property: string, content: string) =>
    `<meta property="${property}" content="${escapeHtml(content)}" />`;
  const block = [
    `<title>${escapeHtml(meta.title)} - letsmeet</title>`,
    tag("og:type", "website"),
    tag("og:site_name", "letsmeet"),
    tag("og:title", meta.title),
    tag("og:description", meta.description),
    tag("og:url", meta.url),
    tag("og:image", meta.image),
    tag("og:image:width", "1200"),
    tag("og:image:height", "630"),
  ].join("\n    ");
  // 문자열로 넘기면 이름에 든 "$&" 같은 글자가 특수 기호로 해석되므로 함수로 넘깁니다.
  return html.replace(OG_BLOCK, () => block);
}
