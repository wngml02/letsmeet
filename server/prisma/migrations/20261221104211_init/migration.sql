-- CreateEnum
CREATE TYPE "AvailabilityStatus" AS ENUM ('AVAILABLE', 'MAYBE', 'UNAVAILABLE');

-- CreateTable
CREATE TABLE "meeting" (
    "id" UUID NOT NULL,
    "public_id" VARCHAR(22) NOT NULL,
    "name" VARCHAR(40) NOT NULL,
    "start_date" DATE NOT NULL,
    "end_date" DATE NOT NULL,
    "confirmed_date" DATE,
    "confirmed_start_min" INTEGER,
    "host_token_hash" CHAR(64) NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "meeting_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "participant" (
    "id" UUID NOT NULL,
    "meeting_id" UUID NOT NULL,
    "nickname" VARCHAR(12) NOT NULL,
    "pin_hash" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "participant_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "availability" (
    "id" UUID NOT NULL,
    "participant_id" UUID NOT NULL,
    "date" DATE NOT NULL,
    "status" "AvailabilityStatus" NOT NULL,
    "start_min" INTEGER,
    "end_min" INTEGER,
    "memo" VARCHAR(200),

    CONSTRAINT "availability_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "rate_limit" (
    "key" TEXT NOT NULL,
    "window_start" TIMESTAMP(3) NOT NULL,
    "count" INTEGER NOT NULL,
    "expires_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "rate_limit_pkey" PRIMARY KEY ("key","window_start")
);

-- CreateIndex
CREATE UNIQUE INDEX "meeting_public_id_key" ON "meeting"("public_id");

-- CreateIndex
CREATE UNIQUE INDEX "participant_meeting_id_nickname_key" ON "participant"("meeting_id", "nickname");

-- CreateIndex
CREATE UNIQUE INDEX "availability_participant_id_date_key" ON "availability"("participant_id", "date");

-- CreateIndex
CREATE INDEX "rate_limit_expires_at_idx" ON "rate_limit"("expires_at");

-- AddForeignKey
ALTER TABLE "participant" ADD CONSTRAINT "participant_meeting_id_fkey" FOREIGN KEY ("meeting_id") REFERENCES "meeting"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "availability" ADD CONSTRAINT "availability_participant_id_fkey" FOREIGN KEY ("participant_id") REFERENCES "participant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- ─────────────────────────────────────────────────────────────
-- 아래는 Prisma 스키마로 표현할 수 없어 직접 작성한 CHECK 제약입니다.
-- 서버의 Zod 검증이 먼저 막지만, 코드에 버그가 있어도 잘못된 데이터가 DB에 들어가지 않게 합니다.
-- 시간은 0~1440분(자정 기준 분), 30분 단위입니다.
-- ─────────────────────────────────────────────────────────────

-- 후보 기간은 시작일이 종료일보다 늦을 수 없음
ALTER TABLE "meeting" ADD CONSTRAINT "meeting_date_range_check"
  CHECK ("end_date" >= "start_date");

-- 확정 날짜와 확정 시작 시간은 함께 있거나 함께 없음
ALTER TABLE "meeting" ADD CONSTRAINT "meeting_confirmed_pair_check"
  CHECK (("confirmed_date" IS NULL) = ("confirmed_start_min" IS NULL));

-- 확정 날짜는 후보 기간 안
ALTER TABLE "meeting" ADD CONSTRAINT "meeting_confirmed_date_check"
  CHECK ("confirmed_date" IS NULL OR "confirmed_date" BETWEEN "start_date" AND "end_date");

-- 확정 시작 시간은 00:00~23:30, 30분 단위
ALTER TABLE "meeting" ADD CONSTRAINT "meeting_confirmed_start_min_check"
  CHECK ("confirmed_start_min" IS NULL
         OR ("confirmed_start_min" BETWEEN 0 AND 1410 AND "confirmed_start_min" % 30 = 0));

-- 시작은 00:00~23:30 (NULL = 제한 없음, 계산 시 0)
ALTER TABLE "availability" ADD CONSTRAINT "availability_start_min_check"
  CHECK ("start_min" IS NULL OR ("start_min" BETWEEN 0 AND 1410 AND "start_min" % 30 = 0));

-- 끝은 00:30~24:00 (NULL = 제한 없음, 계산 시 1440)
ALTER TABLE "availability" ADD CONSTRAINT "availability_end_min_check"
  CHECK ("end_min" IS NULL OR ("end_min" BETWEEN 30 AND 1440 AND "end_min" % 30 = 0));

-- 끝은 시작보다 늦어야 함. 자정을 넘기는 구간(예: 22시~2시)은 여기서 막힘
ALTER TABLE "availability" ADD CONSTRAINT "availability_time_order_check"
  CHECK ("start_min" IS NULL OR "end_min" IS NULL OR "start_min" < "end_min");

-- 불가에는 시간을 저장하지 않음
ALTER TABLE "availability" ADD CONSTRAINT "availability_unavailable_no_time_check"
  CHECK ("status" <> 'UNAVAILABLE' OR ("start_min" IS NULL AND "end_min" IS NULL));

-- 횟수 제한 카운트는 1 이상
ALTER TABLE "rate_limit" ADD CONSTRAINT "rate_limit_count_check"
  CHECK ("count" >= 1);
