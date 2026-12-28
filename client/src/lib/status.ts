import type { Status } from "../api/meetings";

export const STATUS_LABEL: Record<Status, string> = { AVAILABLE: "가능", MAYBE: "애매", UNAVAILABLE: "불가" };
export const STATUSES: Status[] = ["AVAILABLE", "MAYBE", "UNAVAILABLE"];
