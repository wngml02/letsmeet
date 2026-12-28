import { type Request, type RequestHandler, Router } from "express";
import { AppError } from "../lib/errors.js";
import { clearSession, readSession, setSession } from "../lib/session.js";
import {
  ConfirmBody,
  CreateMeetingBody,
  HostSessionBody,
  JoinBody,
  SaveAvailabilityBody,
} from "../schemas/meeting.js";
import * as meetingService from "../services/meeting.js";
import * as participantService from "../services/participant.js";
import { getSummary } from "../services/summary.js";

export const meetingsRouter = Router();

// 쿠키에 따라 달라지는 응답이 브라우저나 CDN에 남지 않게 합니다.
meetingsRouter.use((_req, res, next) => {
  res.set("Cache-Control", "no-store");
  next();
});

// 형식부터 틀린 ID는 DB까지 가지 않고 404로 끝냅니다.
meetingsRouter.param("id", (_req, _res, next, id: string) => {
  if (!meetingService.isPublicId(id)) meetingService.throwNotFound();
  next();
});

const idOf = (req: Request) => String(req.params.id);
const ipOf = (req: Request) => req.ip ?? "unknown";
const originOf = (req: Request) => `${req.protocol}://${req.host}`;
const participantOf = (req: Request) => readSession(req, "participant", idOf(req));
const isHost = (req: Request) => readSession(req, "host", idOf(req)) !== null;

const requireHost: RequestHandler = (req, _res, next) => {
  if (!isHost(req)) throw new AppError(403, "FORBIDDEN", "방장만 할 수 있어요.");
  next();
};

meetingsRouter.post("/", async (req, res) => {
  const body = CreateMeetingBody.parse(req.body);
  res.status(201).json(await meetingService.createMeeting(body, ipOf(req), originOf(req)));
});

meetingsRouter.get("/:id", async (req, res) => {
  res.json(await meetingService.getMeeting(idOf(req), participantOf(req), isHost(req)));
});

meetingsRouter.get("/:id/summary", async (req, res) => {
  res.json(await getSummary(idOf(req)));
});

meetingsRouter.post("/:id/participants", async (req, res) => {
  const { created, me } = await participantService.join(idOf(req), JoinBody.parse(req.body), ipOf(req));
  setSession(res, "participant", idOf(req), me.id);
  res.status(created ? 201 : 200).json({ me });
});

meetingsRouter.delete("/:id/session", (req, res) => {
  clearSession(res, "participant", idOf(req));
  res.status(204).end();
});

meetingsRouter.get("/:id/me/availability", async (req, res) => {
  res.json(await participantService.getMyAvailability(idOf(req), participantOf(req)));
});

meetingsRouter.put("/:id/me/availability", async (req, res) => {
  const { entries } = SaveAvailabilityBody.parse(req.body);
  res.json(await participantService.saveMyAvailability(idOf(req), participantOf(req), entries));
});

meetingsRouter.post("/:id/host-session", async (req, res) => {
  await meetingService.verifyHostToken(idOf(req), HostSessionBody.parse(req.body).token);
  setSession(res, "host", idOf(req), "host");
  res.status(204).end();
});

meetingsRouter.post("/:id/confirm", requireHost, async (req, res) => {
  res.json(await meetingService.confirm(idOf(req), ConfirmBody.parse(req.body)));
});

meetingsRouter.delete("/:id/confirm", requireHost, async (req, res) => {
  await meetingService.cancelConfirm(idOf(req));
  res.status(204).end();
});

meetingsRouter.get("/:id/calendar.ics", async (req, res) => {
  const ics = await meetingService.getCalendar(idOf(req), originOf(req));
  res.attachment("letsmeet.ics").type("text/calendar; charset=utf-8").send(ics);
});
