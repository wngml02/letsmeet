import { readFileSync } from "node:fs";
import { join } from "node:path";
import { type RequestHandler, Router } from "express";
import { AppError } from "../lib/errors.js";
import { injectMeta } from "../lib/html.js";
import { getMeetingOrThrow, isPublicId } from "../services/meeting.js";

/** Vercel에서는 vercel.json의 includeFiles가 이 파일을 함수에 함께 넣어 줍니다. */
function readBuiltIndex(): string {
  return readFileSync(join(process.cwd(), "client/dist/index.html"), "utf8");
}

/**
 * 약속 링크(/m/:id)의 HTML. 카톡 같은 링크 미리보기는 자바스크립트를 실행하지 않으므로
 * 약속 이름을 서버에서 넣어 줍니다. 화면은 똑같은 React 앱입니다.
 */
export function pagesRouter(readIndex: () => string = readBuiltIndex): Router {
  const router = Router();
  let index: string | undefined; // 배포마다 고정된 파일이라 한 번만 읽습니다.

  const page: RequestHandler = async (req, res) => {
    index ??= readIndex();
    const id = String(req.params.id);
    const origin = `${req.protocol}://${req.host}`;
    // 링크를 아는 사람만 보는 화면이라 검색에 걸리지 않게 합니다.
    res.type("html").set("X-Robots-Tag", "noindex").set("Cache-Control", "no-store");

    try {
      if (!isPublicId(id)) throw new AppError(404, "NOT_FOUND", "약속을 찾을 수 없어요.");
      const { name } = await getMeetingOrThrow(id);
      const html = injectMeta(index, {
        title: name,
        description: "되는 날만 고르면 다 같이 볼 날이 반짝여요.",
        url: `${origin}/m/${id}`,
        image: `${origin}/og.png`,
      });
      // 이름은 바뀌지 않으므로 CDN에 잠시 두어, 여러 명이 링크를 열어도 DB 조회가 한 번으로 끝나게 합니다.
      res.set("Cache-Control", "public, max-age=0, s-maxage=3600").send(html);
    } catch (err) {
      // 조회에 실패해도 앱은 열어 줍니다. 404나 다시 불러오기 안내는 화면이 맡습니다.
      const notFound = err instanceof AppError && err.status === 404;
      if (!notFound) console.error(err);
      res.status(notFound ? 404 : 200).send(index);
    }
  };

  router.get(["/m/:id", "/m/:id/*rest"], page);
  return router;
}
