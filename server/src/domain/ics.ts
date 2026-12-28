import { addDays } from "./date.js";
import { DAY_END } from "./time.js";

export const EVENT_DURATION_MIN = 120;

export interface CalendarEvent {
  uid: string;
  title: string;
  date: string;
  startMin: number;
  url: string;
  createdAt: Date;
}

/** 확정된 약속을 .ics 문자열로 만듭니다. 시간대는 Asia/Seoul 고정입니다. */
export function buildIcs(event: CalendarEvent): string {
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//letsmeet//KO",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VTIMEZONE",
    "TZID:Asia/Seoul",
    "BEGIN:STANDARD",
    "DTSTART:19700101T000000",
    "TZOFFSETFROM:+0900",
    "TZOFFSETTO:+0900",
    "TZNAME:KST",
    "END:STANDARD",
    "END:VTIMEZONE",
    "BEGIN:VEVENT",
    `UID:${event.uid}`,
    `DTSTAMP:${event.createdAt.toISOString().replace(/[-:]|\.\d{3}/g, "")}`,
    `DTSTART;TZID=Asia/Seoul:${toLocal(event.date, event.startMin)}`,
    `DTEND;TZID=Asia/Seoul:${toLocal(event.date, event.startMin + EVENT_DURATION_MIN)}`,
    `SUMMARY:${escapeText(event.title)}`,
    `URL:${event.url}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ];
  return lines.map(foldLine).join("\r\n") + "\r\n";
}

/** 밤 11시에 시작하면 끝이 다음 날 새벽 1시가 되므로 날짜를 넘겨 줍니다. */
function toLocal(date: string, minutes: number): string {
  const day = minutes >= DAY_END ? addDays(date, 1) : date;
  const min = minutes % DAY_END;
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${day.replaceAll("-", "")}T${pad(Math.floor(min / 60))}${pad(min % 60)}00`;
}

function escapeText(text: string): string {
  return text.replace(/[\\;,]/g, (c) => `\\${c}`).replace(/\r\n|\r|\n/g, "\\n");
}

/** RFC 5545: 한 줄은 75바이트까지. 한글이 중간에 잘리지 않게 글자 단위로 나눕니다. */
function foldLine(line: string): string {
  let out = "";
  let bytes = 0;
  for (const char of line) {
    const size = Buffer.byteLength(char);
    if (bytes + size > 75) {
      out += "\r\n ";
      bytes = 1;
    }
    out += char;
    bytes += size;
  }
  return out;
}
