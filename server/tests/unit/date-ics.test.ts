import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { addDays, addYears, fromDbDate, isValidDate, toDbDate } from "../../src/domain/date.js";
import { buildIcs } from "../../src/domain/ics.js";

describe.each(["America/Los_Angeles", "Asia/Seoul", "UTC"])("날짜 변환 (TZ=%s)", (tz) => {
  const original = process.env.TZ;
  beforeAll(() => {
    process.env.TZ = tz;
  });
  afterAll(() => {
    if (original === undefined) delete process.env.TZ;
    else process.env.TZ = original;
  });

  it("테스트가 실제로 이 시간대에서 돈다", () => {
    const hours = { "America/Los_Angeles": 8, "Asia/Seoul": -9, UTC: 0 }[tz]!;
    expect(new Date("2026-12-27T00:00:00Z").getTimezoneOffset()).toBe(hours * 60 || 0);
  });

  it("문자열 → DATE → 문자열이 하루도 밀리지 않는다", () => {
    for (const s of ["2026-12-27", "2026-12-31", "2027-01-01", "2028-02-29"]) {
      expect(fromDbDate(toDbDate(s))).toBe(s);
    }
  });

  it("월말과 연말을 넘겨 더한다", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addYears("2026-12-22", 1)).toBe("2027-12-22");
  });
});

describe("isValidDate", () => {
  it.each(["2026-02-30", "2026-13-01", "2027-02-29", "26-12-27", "2026-12-27T00:00:00Z", ""])("%s → 거부", (s) => {
    expect(isValidDate(s)).toBe(false);
  });
  it("윤년 2월 29일은 허용한다", () => expect(isValidDate("2028-02-29")).toBe(true));
});

describe("buildIcs", () => {
  const base = {
    uid: "x@letsmeet",
    title: "송년회",
    date: "2026-12-27",
    startMin: 1080,
    url: "https://example.com/m/x",
    createdAt: new Date("2026-12-20T01:02:03.456Z"),
  };

  it("서울 시간으로 2시간짜리 일정을 만든다", () => {
    const ics = buildIcs(base);
    expect(ics).toContain("DTSTART;TZID=Asia/Seoul:20261227T180000\r\n");
    expect(ics).toContain("DTEND;TZID=Asia/Seoul:20261227T200000\r\n");
    expect(ics).toContain("DTSTAMP:20261220T010203Z\r\n");
  });

  it("자정을 넘기면 끝 날짜가 다음 날이 된다", () => {
    const ics = buildIcs({ ...base, date: "2026-12-31", startMin: 1380 });
    expect(ics).toContain("DTEND;TZID=Asia/Seoul:20270101T010000");
  });

  it("이름의 특수문자와 줄바꿈을 이스케이프해 다른 속성을 끼워 넣지 못하게 한다", () => {
    const ics = buildIcs({ ...base, title: "a,b;c\\d\r\nATTENDEE:evil" });
    expect(ics).toContain("SUMMARY:a\\,b\\;c\\\\d\\nATTENDEE:evil");
    expect(ics).not.toContain("\r\nATTENDEE");
  });

  it("75바이트가 넘는 줄은 글자를 깨지 않고 접는다", () => {
    const title = "가".repeat(40);
    const ics = buildIcs({ ...base, title });
    expect(ics.split("\r\n").every((l) => Buffer.byteLength(l) <= 75)).toBe(true);
    expect(ics.replaceAll("\r\n ", "")).toContain(`SUMMARY:${title}`);
  });
});
