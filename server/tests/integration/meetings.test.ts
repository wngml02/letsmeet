import request from "supertest";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../../src/app.js";
import { getPrisma } from "../../src/db.js";

const app = createApp();
const prisma = getPrisma();
type Agent = ReturnType<typeof request.agent>;

const PERIOD = { startDate: "2026-12-22", endDate: "2027-01-09" };
const CONFIRM = { date: "2026-12-27", startMin: 1080 };

async function create(name = "고등학교 친구들 송년회") {
  const res = await request(app).post("/api/meetings").send({ name, ...PERIOD }).expect(201);
  const { publicId, shareUrl, hostUrl } = res.body as Record<"publicId" | "shareUrl" | "hostUrl", string>;
  return { publicId, shareUrl, token: new URL(hostUrl).hash.slice(1), url: `/api/meetings/${publicId}` };
}

const enter = (url: string, nickname: string, pin = "1234") =>
  request(app).post(`${url}/participants`).send({ nickname, pin });

const cookieOf = (res: request.Response) => String(res.headers["set-cookie"]?.[0]);

/** 쿠키를 기억하는 agent로 참여합니다. */
async function join(url: string, nickname: string): Promise<Agent> {
  const agent = request.agent(app);
  await agent.post(`${url}/participants`).send({ nickname, pin: "1234" }).expect(201);
  return agent;
}

async function hostOf(m: { url: string; token: string }): Promise<Agent> {
  const agent = request.agent(app);
  await agent.post(`${m.url}/host-session`).send({ token: m.token }).expect(204);
  return agent;
}

const save = (agent: Agent, url: string, entries: object[]) =>
  agent.put(`${url}/me/availability`).send({ entries });

beforeEach(async () => {
  await prisma.meeting.deleteMany();
  await prisma.rateLimit.deleteMany();
});
afterAll(async () => {
  await prisma.$disconnect();
});

describe("약속 만들기", () => {
  it("공유 링크와 방장 링크를 주고, 토큰은 해시로만 저장한다", async () => {
    const m = await create();
    expect(m.publicId).toMatch(/^[\w-]{22}$/);
    expect(m.shareUrl.endsWith(`/m/${m.publicId}`)).toBe(true);
    const row = await prisma.meeting.findUniqueOrThrow({ where: { publicId: m.publicId } });
    expect(row.hostTokenHash).toMatch(/^[0-9a-f]{64}$/);
    expect(JSON.stringify(row)).not.toContain(m.token);
  });

  it.each([
    ["빈 이름", { name: "  " }],
    ["41자 이름", { name: "가".repeat(41) }],
    ["NUL 문자", { name: "a\0b" }],
    ["없는 날짜", { startDate: "2026-02-30" }],
    ["끝이 시작보다 빠름", { endDate: "2026-12-21" }],
    ["1년 초과", { endDate: "2027-12-23" }],
  ])("%s → 400", async (_label, patch) => {
    const res = await request(app).post("/api/meetings").send({ name: "송년회", ...PERIOD, ...patch });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("딱 1년은 허용한다", async () => {
    await request(app).post("/api/meetings").send({ name: "a", ...PERIOD, endDate: "2027-12-22" }).expect(201);
  });

  it("없는 약속과 형식이 틀린 ID는 404", async () => {
    await request(app).get(`/api/meetings/${"a".repeat(22)}`).expect(404);
    await request(app).get("/api/meetings/short/summary").expect(404);
  });

  it("같은 IP에서 한 시간에 20번까지만 만들고, IP는 그대로 저장하지 않는다", async () => {
    const send = () => request(app).post("/api/meetings").send({ name: "a", ...PERIOD });
    const statuses = (await Promise.all(Array.from({ length: 22 }, send))).map((r) => r.status);
    expect(statuses.filter((s) => s === 201)).toHaveLength(20);
    expect(statuses.filter((s) => s === 429)).toHaveLength(2);

    const row = await prisma.rateLimit.findFirstOrThrow();
    expect(row.expiresAt.getTime()).toBeGreaterThan(Date.now());
    expect(row.expiresAt.getTime()).toBeLessThanOrEqual(Date.now() + 3_600_000);
    expect(row.key).not.toContain("127.0.0.1");
  });
});

describe("참여와 세션", () => {
  it("새 닉네임은 201, 같은 PIN으로 다시 오면 200, 틀리면 401", async () => {
    const m = await create();
    const first = await enter(m.url, "하은").expect(201);
    expect(cookieOf(first)).toContain("HttpOnly");
    expect(cookieOf(first)).toContain("SameSite=Lax");
    expect(cookieOf(first)).toContain(`Path=${m.url}`);

    const again = await enter(m.url, "하은").expect(200);
    expect(again.body.me.id).toBe(first.body.me.id);
    const wrong = await enter(m.url, "하은", "9999").expect(401);
    expect(wrong.headers["set-cookie"]).toBeUndefined();
    expect((await prisma.participant.findFirstOrThrow()).pinHash).toMatch(/^scrypt\$/);
  });

  it("같은 닉네임이 동시에 들어와도 한 명만 만들어진다", async () => {
    const m = await create();
    const res = await Promise.all([enter(m.url, "민지", "1111"), enter(m.url, "민지", "2222")]);
    expect(res.map((r) => r.status).sort()).toEqual([201, 401]);
  });

  it("PIN을 5번 틀리면 맞는 PIN도 잠시 막고 Retry-After를 준다", async () => {
    const m = await create();
    await enter(m.url, "하은").expect(201);
    const wrong = await Promise.all(["1", "2", "3", "4", "5", "6"].map((n) => enter(m.url, "하은", `000${n}`)));
    expect(wrong.map((r) => r.status).sort()).toEqual([401, 401, 401, 401, 401, 429]);
    const blocked = await enter(m.url, "하은").expect(429);
    expect(Number(blocked.headers["retry-after"])).toBeGreaterThan(0);
    // 다른 사람은 영향을 받지 않는다
    await enter(m.url, "민지").expect(201);
  });

  it("PIN이 맞으면 틀린 횟수가 초기화된다", async () => {
    const m = await create();
    await enter(m.url, "하은").expect(201);
    for (let i = 0; i < 4; i++) await enter(m.url, "하은", "0000").expect(401);
    await enter(m.url, "하은").expect(200);
    for (let i = 0; i < 4; i++) await enter(m.url, "하은", "0000").expect(401);
  });

  it("쿠키가 없거나, 위조됐거나, 다른 약속의 것이면 401", async () => {
    const [a, b] = [await create("a"), await create("b")];
    const cookie = cookieOf(await enter(a.url, "하은")).split(";")[0]!;
    const get = (url: string, value: string) => request(app).get(`${url}/me/availability`).set("Cookie", value);
    await get(a.url, cookie).expect(200);
    await get(a.url, "").expect(401);
    await get(a.url, cookie.replace(/\.\d+\./, ".9999999999999.")).expect(401);
    await get(b.url, cookie).expect(401);
  });

  it("나가면 쿠키가 지워진다", async () => {
    const m = await create();
    const agent = await join(m.url, "하은");
    expect((await agent.get(m.url)).body.me.nickname).toBe("하은");
    await agent.delete(`${m.url}/session`).expect(204);
    expect((await agent.get(m.url)).body.me).toBeNull();
  });
});

describe("내 날짜", () => {
  const ok = { date: "2026-12-27", status: "AVAILABLE" };

  it("전체를 교체하고, 빠진 날짜는 지워진다. 불가의 시간은 저장하지 않는다", async () => {
    const m = await create();
    const agent = await join(m.url, "하은");
    await save(agent, m.url, [ok, { date: "2027-01-01", status: "MAYBE" }]).expect(200);
    await save(agent, m.url, [
      { ...ok, startMin: 1080, memo: " 조금 늦을 수도 있어! " },
      { date: "2026-12-22", status: "UNAVAILABLE", startMin: 600, endMin: 60 },
    ]).expect(200);

    const res = await agent.get(`${m.url}/me/availability`).expect(200);
    expect(res.body.entries).toEqual([
      { date: "2026-12-22", status: "UNAVAILABLE", startMin: null, endMin: null, memo: null },
      { ...ok, startMin: 1080, endMin: null, memo: "조금 늦을 수도 있어!" },
    ]);
  });

  it("잘못된 입력은 400이고 기존 응답은 그대로 남는다", async () => {
    const m = await create();
    const agent = await join(m.url, "하은");
    await save(agent, m.url, [ok]).expect(200);
    for (const entries of [
      [{ ...ok, startMin: 600, endMin: 600 }],
      [{ ...ok, startMin: 1320, endMin: 120 }],
      [{ ...ok, startMin: 615 }],
      [{ ...ok, memo: "가".repeat(201) }],
      [ok, ok],
      [{ ...ok, date: "2026-12-21" }],
      [{ ...ok, date: "2027-01-10" }],
    ]) {
      await save(agent, m.url, entries).expect(400);
    }
    expect((await agent.get(`${m.url}/me/availability`)).body.entries).toHaveLength(1);
  });

  it("1년 치에 200자 메모를 모두 채워도 저장된다", async () => {
    const period = { startDate: "2027-01-01", endDate: "2028-01-01" };
    const created = await request(app).post("/api/meetings").send({ name: "a", ...period }).expect(201);
    const url = `/api/meetings/${created.body.publicId}`;
    const entries = Array.from({ length: 366 }, (_, i) => ({
      date: new Date(Date.UTC(2027, 0, 1 + i)).toISOString().slice(0, 10),
      status: "AVAILABLE",
      memo: "가".repeat(200),
    }));
    await save(await join(url, "하은"), url, entries).expect(200);
  });

  it("같은 사람이 동시에 저장해도 오류 없이 한쪽 내용만 남는다", async () => {
    const m = await create();
    const agent = await join(m.url, "하은");
    const res = await Promise.all(
      ["AVAILABLE", "MAYBE", "UNAVAILABLE", "AVAILABLE"].map((status) =>
        save(agent, m.url, [
          { date: "2026-12-26", status },
          { date: "2026-12-27", status },
        ]),
      ),
    );
    expect(res.map((r) => r.status)).toEqual([200, 200, 200, 200]);
    const { entries } = (await agent.get(`${m.url}/me/availability`)).body;
    expect(entries).toHaveLength(2);
    expect(entries[0].status).toBe(entries[1].status);
  });
});

describe("확정", () => {
  it("참여자는 확정할 수 없고, 다른 약속의 토큰이나 참여자 쿠키로 방장이 될 수 없다", async () => {
    const [m, other] = [await create("a"), await create("b")];
    const guest = await join(m.url, "하은");
    await guest.post(`${m.url}/confirm`).send(CONFIRM).expect(403);
    await guest.delete(`${m.url}/confirm`).expect(403);
    await guest.post(`${m.url}/host-session`).send({ token: other.token }).expect(403);

    const forged = cookieOf(await enter(m.url, "민지")).split(";")[0]!.replace("lm_session", "lm_host");
    await request(app).post(`${m.url}/confirm`).set("Cookie", forged).send(CONFIRM).expect(403);
  });

  it("확정하면 응답 수정과 재확정이 막히고, 취소하면 다시 된다", async () => {
    const m = await create();
    const [guest, host] = [await join(m.url, "하은"), await hostOf(m)];
    const entries = [{ date: "2026-12-27", status: "AVAILABLE" }];

    await host.post(`${m.url}/confirm`).send(CONFIRM).expect(200);
    expect((await host.get(m.url)).body).toMatchObject({ confirmed: CONFIRM, isHost: true, me: null });
    expect((await save(guest, m.url, entries).expect(409)).body.error.code).toBe("MEETING_CONFIRMED");
    const again = await host.post(`${m.url}/confirm`).send({ ...CONFIRM, startMin: 600 }).expect(409);
    expect(again.body.error.code).toBe("ALREADY_CONFIRMED");

    await host.delete(`${m.url}/confirm`).expect(204);
    await save(guest, m.url, entries).expect(200);
  });

  it("기간 밖이거나 30분 단위가 아니면 400", async () => {
    const m = await create();
    const host = await hostOf(m);
    await host.post(`${m.url}/confirm`).send({ ...CONFIRM, date: "2027-01-10" }).expect(400);
    await host.post(`${m.url}/confirm`).send({ ...CONFIRM, startMin: 1085 }).expect(400);
  });

  it("동시에 확정해도 하나만 성공한다", async () => {
    const m = await create();
    const host = await hostOf(m);
    const res = await Promise.all(
      [600, 660, 720].map((startMin) => host.post(`${m.url}/confirm`).send({ ...CONFIRM, startMin })),
    );
    expect(res.map((r) => r.status).sort()).toEqual([200, 409, 409]);
  });

  it("확정이 진행되는 중에 들어온 저장은 기다렸다가 409가 된다", async () => {
    const m = await create();
    const guest = await join(m.url, "하은");
    let saving: Promise<request.Response> | undefined;
    await prisma.$transaction(async (tx) => {
      await tx.meeting.update({
        where: { publicId: m.publicId },
        data: { confirmedDate: new Date("2026-12-27T00:00:00Z"), confirmedStartMin: 1080 },
      });
      // 확정이 아직 커밋되지 않은 상태에서 저장을 보냅니다. 락이 없으면 여기서 200으로 끝나 버립니다.
      saving = save(guest, m.url, [{ date: "2026-12-27", status: "AVAILABLE" }]).then((r) => r);
      const first = await Promise.race([
        saving.then(() => "끝남"),
        new Promise((resolve) => setTimeout(resolve, 500, "기다리는 중")),
      ]);
      expect(first).toBe("기다리는 중");
    });
    expect((await saving!).status).toBe(409);
    expect(await prisma.availability.count()).toBe(0);
  });

  it("캘린더 파일은 확정 중일 때만 받을 수 있다", async () => {
    const m = await create();
    await request(app).get(`${m.url}/calendar.ics`).expect(404);
    await (await hostOf(m)).post(`${m.url}/confirm`).send(CONFIRM).expect(200);
    const res = await request(app).get(`${m.url}/calendar.ics`).expect(200);
    expect(res.headers["content-type"]).toContain("text/calendar");
    expect(res.text).toContain("DTSTART;TZID=Asia/Seoul:20261227T180000");
  });
});

describe("모두의 날짜", () => {
  it("최대 인원, 미응답, 미선택, 한마디, 추천을 함께 돌려준다", async () => {
    const m = await create();
    const minji = await join(m.url, "민지");
    const haeun = await join(m.url, "하은");
    await join(m.url, "도윤");
    await save(minji, m.url, [
      { date: "2026-12-27", status: "AVAILABLE", startMin: 720 },
      { date: "2026-12-28", status: "UNAVAILABLE" },
    ]).expect(200);
    await save(haeun, m.url, [
      { date: "2026-12-27", status: "AVAILABLE", startMin: 1080, endMin: 1320, memo: "<b>늦어</b>" },
    ]).expect(200);

    const { body } = await request(app).get(`${m.url}/summary`).expect(200);
    const people = body.participants as { id: string; nickname: string; responded: boolean }[];
    expect(people.map((p) => [p.nickname, p.responded])).toEqual([
      ["민지", true],
      ["하은", true],
      ["도윤", false],
    ]);
    const [minjiId, haeunId] = people.map((p) => p.id);

    expect(body.respondedCount).toBe(2);
    expect(body.days).toHaveLength(2);
    expect(body.days[0]).toMatchObject({ date: "2026-12-27", maxAvailable: 2, unselected: [] });
    expect(body.days[0].responses[1]).toMatchObject({ participantId: haeunId, memo: "<b>늦어</b>" });
    expect(body.days[1]).toMatchObject({ maxAvailable: 0, best: null, unselected: [haeunId] });
    expect(body.recommendations).toEqual([
      {
        date: "2026-12-27",
        startMin: 1080,
        endMin: 1320,
        available: [minjiId, haeunId],
        maybe: [],
        unavailable: [],
      },
    ]);
    expect(JSON.stringify(body)).not.toMatch(/pinHash|hostTokenHash/);
  });
});

describe("API 문서", () => {
  it("OpenAPI와 Swagger 화면을 돌려준다", async () => {
    const { body } = await request(app).get("/api/openapi.json").expect(200);
    expect(Object.keys(body.paths)).toContain("/api/meetings/{id}/me/availability");
    await request(app).get("/api/docs").expect(200).expect("Content-Type", /html/);
  });
});
