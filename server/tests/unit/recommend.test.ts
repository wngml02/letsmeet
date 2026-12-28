import { describe, expect, it } from "vitest";
import { analyzeDays, buildSegments, recommend, type Response, type Status } from "../../src/domain/recommend.js";

const DAY = "2026-12-27";

function r(
  participantId: string,
  startMin: number | null = null,
  endMin: number | null = null,
  status: Status = "AVAILABLE",
  date = DAY,
): Response {
  return { participantId, date, status, startMin, endMin };
}
const no = (id: string, date = DAY) => r(id, null, null, "UNAVAILABLE", date);
const top = (responses: Response[]) => recommend(analyzeDays(responses));

describe("시간 겹침", () => {
  it("끝과 시작이 맞닿기만 하면 겹치지 않는다", () => {
    const segments = buildSegments([r("a", 600, 720), r("b", 720, 840)]);
    expect(segments.map((s) => [s.startMin, s.endMin, s.available])).toEqual([
      [600, 720, ["a"]],
      [720, 840, ["b"]],
    ]);
    expect(analyzeDays([r("a", 600, 720), r("b", 720, 840)])[0]!.maxAvailable).toBe(1);
  });

  it("시간 제한이 없으면 하루 전체(0~1440)로 계산한다", () => {
    expect(buildSegments([r("a"), r("b")])).toEqual([
      { startMin: 0, endMin: 1440, available: ["a", "b"], maybe: [], unavailable: [] },
    ]);
  });

  it("시작이나 끝 하나만 비워도 계산한다", () => {
    const best = analyzeDays([r("a", 1080, null), r("b", null, 1320)])[0]!.best;
    expect(best).toMatchObject({ startMin: 1080, endMin: 1320, available: ["a", "b"] });
  });

  it("전혀 겹치지 않으면 서로를 불가로 센다", () => {
    const segments = buildSegments([r("a", 540, 600), r("b", 1200, 1260)]);
    expect(segments).toHaveLength(2);
    expect(segments[0]).toMatchObject({ available: ["a"], unavailable: ["b"] });
    expect(segments[1]).toMatchObject({ available: ["b"], unavailable: ["a"] });
  });

  it("한쪽이 다른 쪽을 포함하면 안쪽 구간이 겹친다", () => {
    expect(analyzeDays([r("a", 600, 1200), r("b", 720, 840)])[0]).toMatchObject({
      maxAvailable: 2,
      best: { startMin: 720, endMin: 840 },
    });
  });

  it("시안의 27일: 다섯 명이 18~22시에 겹친다", () => {
    const day = analyzeDays([
      r("민지", 720),
      r("서준", 1020),
      r("하은", 1080),
      r("지호", 720, 1320),
      r("유나", 960),
    ])[0]!;
    expect(day).toMatchObject({ maxAvailable: 5, best: { startMin: 1080, endMin: 1320, unavailable: [] } });
  });
});

describe("구간 만들기", () => {
  it("구성이 같은 이웃 구간은 합친다", () => {
    // c는 불가라 경계를 만들지 않고, a와 b는 항상 함께 있다
    expect(buildSegments([r("a", 600, 900), r("b", 600, 900), no("c")])).toHaveLength(1);
  });

  it("인원 수가 같아도 사람이 다르면 합치지 않는다", () => {
    expect(buildSegments([r("a", 0, 720), r("b", 720, 1440)])).toHaveLength(2);
  });

  it("가능이 0명인 구간은 제외한다", () => {
    expect(buildSegments([r("a", null, null, "MAYBE"), no("b")])).toEqual([]);
    expect(analyzeDays([no("a")])[0]).toEqual({ date: DAY, maxAvailable: 0, best: null });
    expect(top([r("a", null, null, "MAYBE")])).toEqual([]);
  });

  it("시간 밖의 애매도 불가로 센다", () => {
    const segments = buildSegments([r("a"), r("b", 600, 720, "MAYBE")]);
    expect(segments.map((s) => [s.maybe.length, s.unavailable.length])).toEqual([[0, 1], [1, 0], [0, 1]]);
  });

  it("그 날짜를 고르지 않은 사람은 불가로 세지 않는다", () => {
    const days = analyzeDays([r("a"), r("b", null, null, "AVAILABLE", "2026-12-28")]);
    expect(days.map((d) => d.best!.unavailable)).toEqual([[], []]);
  });
});

describe("추천 순위", () => {
  const D1 = "2026-12-27";
  const D2 = "2026-12-28";
  const dates = (responses: Response[]) => top(responses).map((x) => x.date);

  it("1) 불가가 적은 날이 먼저. 응답자가 적은 날이 위로 와도 명세대로 유지한다", () => {
    const many = ["a", "b", "c", "d"].map((id) => r(id, null, null, "AVAILABLE", D1));
    expect(dates([...many, no("e", D1), r("a", null, null, "AVAILABLE", D2)])).toEqual([D2, D1]);
  });

  it("2) 불가가 같으면 가능이 많은 날이 먼저", () => {
    expect(
      dates([
        r("a", null, null, "AVAILABLE", D1),
        r("b", null, null, "MAYBE", D1),
        r("a", null, null, "AVAILABLE", D2),
        r("b", null, null, "AVAILABLE", D2),
      ]),
    ).toEqual([D2, D1]);
  });

  it("3) 인원이 같으면 겹치는 시간이 긴 날이 먼저", () => {
    expect(dates([r("a", 600, 660, "AVAILABLE", D1), r("a", 600, 720, "AVAILABLE", D2)])).toEqual([D2, D1]);
  });

  it("4) 길이까지 같으면 빠른 날짜가 먼저 (입력 순서와 무관, 해가 바뀌어도)", () => {
    expect(
      dates([r("a", 600, 660, "AVAILABLE", "2027-01-02"), r("a", 900, 960, "AVAILABLE", "2026-12-31")]),
    ).toEqual(["2026-12-31", "2027-01-02"]);
  });

  it("5) 같은 날 조건이 같은 구간끼리는 빠른 시간을 고른다", () => {
    const result = top([r("b", 1200, 1260), r("a", 600, 660)]);
    expect(result).toHaveLength(1);
    expect(result[0]).toMatchObject({ startMin: 600, endMin: 660 });
  });

  it("날짜마다 하나씩, 최대 3개만 추천한다", () => {
    const responses = [27, 28, 29, 30].map((d) => r("a", null, null, "AVAILABLE", `2026-12-${d}`));
    expect(dates(responses)).toEqual(["2026-12-27", "2026-12-28", "2026-12-29"]);
  });

  it("응답이 없으면 빈 목록이다", () => {
    expect(top([])).toEqual([]);
  });
});
