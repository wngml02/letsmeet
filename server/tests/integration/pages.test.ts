import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import request from "supertest";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../../src/app.js";
import { getPrisma } from "../../src/db.js";

// 빌드 결과물 대신 원본 index.html을 써서, og 표시가 지워지면 테스트가 실패하게 합니다.
const index = readFileSync(fileURLToPath(new URL("../../../client/index.html", import.meta.url)), "utf8");
const app = createApp({ readIndex: () => index });
const prisma = getPrisma();

async function create(name: string): Promise<string> {
  const res = await request(app)
    .post("/api/meetings")
    .send({ name, startDate: "2026-12-22", endDate: "2027-01-09" })
    .expect(201);
  return (res.body as { publicId: string }).publicId;
}

beforeEach(async () => {
  await prisma.meeting.deleteMany();
  await prisma.rateLimit.deleteMany();
});
afterAll(async () => {
  await prisma.$disconnect();
});

describe("약속 링크의 OG 태그", () => {
  it("약속 이름과 절대 주소를 넣고 앱 HTML을 그대로 준다", async () => {
    const id = await create("고등학교 친구들 송년회");
    const res = await request(app).get(`/m/${id}`).set("Host", "letsmeet.test").expect(200);
    expect(res.type).toBe("text/html");
    expect(res.text).toContain('<meta property="og:title" content="고등학교 친구들 송년회" />');
    expect(res.text).toContain(`content="http://letsmeet.test/m/${id}"`);
    expect(res.text).toContain('content="http://letsmeet.test/og.png"');
    expect(res.text).toContain('<div id="root">');
    expect(res.text.match(/<title>/g)).toHaveLength(1);
  });

  it("이름을 이스케이프하고 치환 기호도 글자 그대로 둔다", async () => {
    const id = await create(`"><script>alert('1')</script>$& $1`);
    const res = await request(app).get(`/m/${id}`).expect(200);
    expect(res.text).not.toContain("<script>alert");
    expect(res.text).toContain("&quot;&gt;&lt;script&gt;alert(&#39;1&#39;)&lt;/script&gt;$&amp; $1");
  });

  it("하위 화면 주소에도 같은 태그를 넣는다", async () => {
    const id = await create("송년회");
    const res = await request(app).get(`/m/${id}/all`).expect(200);
    expect(res.text).toContain('content="송년회"');
  });

  it.each(["x".repeat(22), "short"])("없는 약속(%s)은 404지만 앱은 열어 주고 캐시하지 않는다", async (id) => {
    const res = await request(app).get(`/m/${id}`).expect(404);
    expect(res.text).toContain('<div id="root">');
    expect(res.headers["cache-control"]).toBe("no-store");
  });
});
