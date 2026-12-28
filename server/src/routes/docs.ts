import { Router } from "express";
import { buildOpenApi } from "../openapi.js";

export const docsRouter = Router();

// swagger-ui-express는 node_modules의 정적 파일을 서빙해 Vercel 번들에서 빠질 수 있으므로 CDN을 씁니다.
// integrity(SRI)가 있어 CDN의 파일이 바뀌면 브라우저가 실행을 거부합니다.
const CDN = "https://cdn.jsdelivr.net/npm/swagger-ui-dist@5.17.14";
const HTML = `<!doctype html>
<html lang="ko">
  <head>
    <meta charset="UTF-8" />
    <title>letsmeet API</title>
    <link rel="stylesheet" href="${CDN}/swagger-ui.css" crossorigin="anonymous"
      integrity="sha384-wxLW6kwyHktdDGr6Pv1zgm/VGJh99lfUbzSn6HNHBENZlCN7W602k9VkGdxuFvPn" />
  </head>
  <body>
    <div id="docs"></div>
    <script src="${CDN}/swagger-ui-bundle.js" crossorigin="anonymous"
      integrity="sha384-wmyclcVGX/WhUkdkATwhaK1X1JtiNrr2EoYJ+diV3vj4v6OC5yCeSu+yW13SYJep"></script>
    <script>SwaggerUIBundle({ url: "/api/openapi.json", dom_id: "#docs" });</script>
  </body>
</html>`;

docsRouter.get("/openapi.json", (_req, res) => {
  res.json(buildOpenApi());
});

docsRouter.get("/docs", (_req, res) => {
  res.type("html").send(HTML);
});
