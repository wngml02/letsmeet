# letsmeet 설계

> 진행 1단계에서 확인받은 설계입니다. 요구사항 원문은 [PROMPT.md](../PROMPT.md)에 있습니다.

## 결정 사항

| # | 질문 | 결정 |
|---|---|---|
| 1 | 새 마이그레이션이 든 PR의 미리보기 DB | **(a)** `migrate deploy`는 운영 배포에서만 실행. 미리보기 DB(Neon `preview` 브랜치)는 필요할 때 직접 명령으로 마이그레이션 |
| 2 | 응답자가 적은 날이 추천 상위로 오는 문제 | **명세대로 유지**하고, 이 동작을 테스트로 고정 |
| 3 | 캘린더 시간대 | 해외는 고려하지 않음. `.ics`는 `Asia/Seoul` 고정 |

## 공식 문서 확인 결과 (2026-12)

| 항목 | 확인 내용 | 설계에 반영한 점 |
|---|---|---|
| Prisma 7 | 생성기는 `provider = "prisma-client"`이고 `output`이 필수. `directUrl`은 사라지고, CLI가 쓰는 주소는 `prisma.config.ts`의 `datasource.url`. `.env`를 자동으로 읽지 않음 | `prisma.config.ts`의 `url` = `DATABASE_URL_UNPOOLED`(마이그레이션). 앱은 `new PrismaPg({ connectionString: DATABASE_URL })`(풀링) |
| Vercel Express | Express 앱 전체가 함수 하나로 실행됨. `express.static`은 무시되고 정적 파일은 CDN이 서빙 | `api/index.ts`가 `createApp()`을 default export. 정적 파일은 Vite 빌드 결과물 |
| Vercel 라우팅 | 실제 파일이 rewrite보다 우선함. rewrite는 먼저 매칭된 규칙 하나만 적용됨 | `/api/*`, `/m/*` → 함수. 나머지 → `/index.html` |
| Vercel 리전 | Hobby 요금제도 리전 하나는 선택 가능 | `"regions": ["sin1"]` |
| `VERCEL_ENV` | 빌드할 때와 실행할 때 모두 사용 가능 (`production` / `preview` / `development`) | 운영 빌드에서만 `migrate deploy` 실행 |
| Neon 미리보기 브랜치 | Vercel 통합 기능은 Git 브랜치마다 운영 브랜치를 복사해 만듦 | 사용하지 않음. 운영 데이터 복사를 피하고 결정 1(a)를 지키기 위해, 고정된 `preview` 브랜치 하나를 Vercel의 Preview 환경 변수로 연결 |

## 1. 폴더 구조

```
letsmeet/
├─ PROMPT.md · README.md · .env.example · .gitignore
├─ package.json              # npm workspaces: client, server
├─ vercel.json               # regions, rewrites, 함수 설정
├─ docker-compose.yml        # 로컬용 Postgres(5434) + 테스트용 Postgres(5433)
├─ .github/workflows/ci.yml  # lint → typecheck → test → build
├─ api/
│  └─ index.ts               # Vercel 함수 진입점. server의 createApp()을 export만 함
├─ client/
│  ├─ vite.config.ts         # 개발 중 /api → localhost:3000 프록시
│  └─ src/
│     ├─ main.tsx · App.tsx  # 라우터
│     ├─ api/                # fetch 래퍼, 응답 타입, 에러 처리
│     ├─ pages/              # Home, Create, Created, Join, MyDates, Together, Confirmed, NotFound
│     ├─ components/         # Calendar, DayCell, DayPanel, TimeSelect, TimeBars, RecommendList, Button…
│     ├─ components/deco/    # SpiralTree, Sparkle, Ornament, PineBranch, Snowfall (SVG)
│     └─ lib/                # date.ts, time.ts, share.ts
└─ server/
   ├─ prisma/                # schema.prisma, migrations/, seed.ts
   ├─ prisma.config.ts
   ├─ src/
   │  ├─ app.ts              # createApp(): 미들웨어·라우트 조립. listen 없음
   │  ├─ local.ts            # 로컬 전용 app.listen(3000)
   │  ├─ config/env.ts       # 환경 변수를 Zod로 검증
   │  ├─ db.ts               # PrismaClient 싱글턴 (커넥션 재사용용. 상태 저장 아님)
   │  ├─ routes/             # HTTP 처리만: 파싱 → service 호출 → 응답
   │  ├─ services/           # 업무 규칙: 권한, 확정 규칙, 트랜잭션 경계
   │  ├─ repositories/       # Prisma 쿼리만
   │  ├─ domain/             # DB와 무관한 순수 함수: recommend, time, date, ics
   │  ├─ schemas/            # Zod 요청 스키마 (OpenAPI 문서도 여기서 생성)
   │  ├─ openapi.ts          # OpenAPI 문서 조립
   │  ├─ middleware/         # errorHandler
   │  └─ lib/                # crypto(해시·서명), session(서명 쿠키), AppError, htmlEscape
   └─ tests/
      ├─ unit/               # domain 순수 함수 테스트 (DB 없음)
      └─ integration/        # Supertest + 테스트용 Postgres
```

- `api/index.ts`를 얇게 둬서 Vercel, 로컬, 테스트가 모두 같은 `createApp()`을 씁니다.
- `domain/`은 Prisma 없이 테스트할 수 있는 순수 함수만 둡니다.
- 클라이언트와 서버는 타입 패키지를 공유하지 않습니다. 화면은 서버가 계산한 결과를 그리기만 하므로, 응답 타입은 `client/src/api/types.ts`에 직접 씁니다.

## 2. DB 스키마

```prisma
enum AvailabilityStatus { AVAILABLE  MAYBE  UNAVAILABLE }

model Meeting {
  id                String    @id @default(uuid()) @db.Uuid     // 내부 PK (외부에 노출 안 함)
  publicId          String    @unique @db.VarChar(22)          // 랜덤 16바이트 base64url
  name              String    @db.VarChar(40)
  startDate         DateTime  @db.Date
  endDate           DateTime  @db.Date
  confirmedDate     DateTime? @db.Date
  confirmedStartMin Int?
  hostTokenHash     String    @db.Char(64)                      // SHA-256 hex
  createdAt         DateTime  @default(now())
  participants      Participant[]
}

model Participant {
  id        String   @id @default(uuid()) @db.Uuid
  meetingId String   @db.Uuid
  nickname  String   @db.VarChar(12)
  pinHash   String                                  // scrypt$salt$hash
  createdAt DateTime @default(now())
  @@unique([meetingId, nickname])
}

model Availability {
  id            String   @id @default(uuid()) @db.Uuid
  participantId String   @db.Uuid
  date          DateTime @db.Date
  status        AvailabilityStatus
  startMin      Int?     // null = 제한 없음(계산 시 0)
  endMin        Int?     // null = 제한 없음(계산 시 1440)
  memo          String?  @db.VarChar(200)
  @@unique([participantId, date])
}

model RateLimit {
  key         String
  windowStart DateTime
  count       Int
  expiresAt   DateTime
  @@id([key, windowStart])
}
```

### CHECK 제약 (마이그레이션 SQL에 직접 작성)

| 테이블 | 제약 |
|---|---|
| meeting | `end_date >= start_date` |
| meeting | 확정 날짜와 확정 시간은 둘 다 NULL이거나 둘 다 값이 있음. 확정 날짜는 후보 기간 안. 확정 시간은 0~1410이고 30의 배수 |
| availability | `start_min`은 NULL이거나 0~1410이고 30의 배수. `end_min`은 NULL이거나 30~1440이고 30의 배수 |
| availability | 둘 다 값이 있으면 `start_min < end_min` |
| availability | `status = 'UNAVAILABLE'`이면 `start_min`, `end_min`은 NULL |

기간 1년과 메모 200자는 서버의 Zod에서 적용합니다. 메모는 `VARCHAR(200)`이 한 번 더 막습니다.

### 트레이드오프

- **PIN**: 4자리라 경우의 수가 1만 개뿐입니다. 그래서 진짜 방어는 횟수 제한이고, scrypt 해시는 DB 유출 시 시간을 끄는 역할입니다.
- **방장 토큰**: 32바이트 랜덤이라 SHA-256 한 번이면 충분하고, 해시값으로 바로 조회할 수 있습니다.
- **횟수 제한**: 고정 윈도우 방식입니다. `INSERT … ON CONFLICT DO UPDATE SET count = count + 1 RETURNING count` 쿼리 하나로 셉니다. 만료된 행은 요청 때 확률적으로 지우고, IP는 HMAC으로 저장합니다. PIN 제한은 닉네임을 알아야 셀 수 있어 미들웨어가 아닌 서비스에서 호출합니다.

  | 대상 | 제한 |
  |---|---|
  | 약속 만들기 (IP) | 1시간 20번 |
  | 참여 (약속 + IP) | 15분 30번 |
  | PIN 틀림 (참여자) | 15분 5번, 하루 30번. 맞으면 초기화 |

  남이 일부러 틀려서 잠글 수 있다는 점은 감수합니다. 이미 들어와 있는 사람은 쿠키가 30일 유지되어 영향이 없습니다.

## 3. API 명세

**공통 에러 형식**: `{ "error": { "code": "VALIDATION_ERROR", "message": "…", "details": [...] } }`
코드는 `VALIDATION_ERROR` 400, `UNAUTHORIZED` 401, `FORBIDDEN` 403, `NOT_FOUND` 404, `MEETING_CONFIRMED` 409, `ALREADY_CONFIRMED` 409, `RATE_LIMITED` 429(`Retry-After` 포함), `INTERNAL` 500입니다.

| 메서드 · 경로 | 권한 | 설명 |
|---|---|---|
| `GET /api/health` | - | `{status:"ok"}`. `?deep=1`이면 DB에 `SELECT 1`까지 확인 |
| `GET /api/docs` · `/api/openapi.json` | - | Swagger UI (스크립트는 CDN에서 로드) |
| `POST /api/meetings` | 횟수 제한 | `{name, startDate, endDate}` → 201 `{publicId, shareUrl, hostUrl}` |
| `GET /api/meetings/:id` | - | 이름, 기간, 확정 정보, 참여자 수, `me`, `isHost` |
| `POST /api/meetings/:id/participants` | 횟수 제한 | `{nickname, pin}`. 새 닉네임이면 생성(201), 있으면 PIN 확인(200). 세션 쿠키 발급 |
| `DELETE /api/meetings/:id/session` | 참여자 | 쿠키 삭제 |
| `GET /api/meetings/:id/me/availability` | 참여자 | 내 응답 목록 |
| `PUT /api/meetings/:id/me/availability` | 참여자 | `{entries:[{date,status,startMin?,endMin?,memo?}]}`. 내 응답 전체 교체(트랜잭션). 확정 중이면 409 |
| `GET /api/meetings/:id/summary` | - | 날짜별 최대 인원, 사람별 막대, 겹치는 구간, 한마디, 미응답/미선택, 추천 3개 |
| `POST /api/meetings/:id/host-session` | 토큰 | `{token}`. 맞으면 방장 쿠키 발급 |
| `POST /api/meetings/:id/confirm` | 방장 | `{date, startMin}`. 이미 확정 중이면 409 |
| `DELETE /api/meetings/:id/confirm` | 방장 | 확정 취소 |
| `GET /api/meetings/:id/calendar.ics` | - | 확정 중일 때만. 2시간, `Asia/Seoul` |
| `GET /m/:id`, `/m/:id/*` | - | 함수가 `index.html`에 OG 태그(이스케이프된 약속 이름)를 넣어 응답 |

- **PUT 전체 교체**: 보낸 목록이 곧 내 응답이고, 빠진 날짜는 미선택입니다. `deleteMany` + `createMany`를 한 트랜잭션으로 처리합니다.
  확정과 동시에 들어온 저장은 약속 행 `FOR SHARE` 락으로 막습니다. 확정이 먼저면 저장은 409입니다.
- **summary**: 조회 한 번(`include`)으로 가져와 메모리에서 계산합니다(N+1 없음). 응답이 하나도 없는 날짜는 `days`에 넣지 않습니다.
- **세션 쿠키**: `Path=/api/meetings/<publicId>`, 값은 `participantId.만료시각.HMAC`입니다. DB 세션 테이블이 없는 대신 개별 세션을 강제로 끊을 수 없습니다.
- **방장 링크**: `/m/:id/host#토큰` 형태입니다. 토큰을 fragment에 둬서 서버 로그와 Referer에 남지 않게 하고, 화면이 한 번 `host-session`으로 보내 httpOnly 쿠키로 바꿉니다.
- **Swagger**: `swagger-ui-express`는 정적 파일을 `node_modules`에서 서빙해 Vercel 번들에서 빠질 수 있으므로, UI 스크립트는 CDN에서 로드합니다.

### 화면 라우트

| 경로 | 화면 |
|---|---|
| `/` | 홈 |
| `/new` | 약속 만들기 |
| `/new/done` | 공유 링크와 방장 링크 표시. 링크는 라우터 state로 전달 |
| `/m/:id` | 참여 전: 닉네임 + PIN / 참여 후: 내 날짜 / 확정 중: 확정 화면 |
| `/m/:id/all` | 모두의 날짜 |
| `/m/:id/host` | 방장 진입 |

## 4. 추천 계산 (`server/src/domain/recommend.ts`, 순수 함수)

```
날짜 d마다:
  응답자 R = d에 응답 행이 있는 참여자
  미선택   = 약속에 응답했지만 d는 고르지 않은 사람
  미응답   = 약속에 응답이 하나도 없는 사람        (둘 다 계산에서 빼고 따로 표시)

  각 응답 → 구간 [s, e)   s = startMin ?? 0,  e = endMin ?? 1440,  불가면 빈 구간
  경계 B = {0, 1440} ∪ 모든 s, e   → 정렬해서 [b_i, b_(i+1)) 단위 구간으로 나눔
  단위 구간마다 각 응답자의 상태:
      s ≤ b_i 이고 b_(i+1) ≤ e 이면 → 그 사람이 고른 상태(가능/애매), 아니면 → 불가
  이웃한 구간의 "사람 → 상태" 구성이 같으면 합침
  가능이 0명인 구간은 버림
  그 날의 최대 인원 = 구간들의 가능 인원 중 최댓값 (달력 숫자)
  그 날의 대표 구간 = 아래 기준으로 1등인 구간

추천 = 날짜별 대표 구간을 정렬해 상위 3개
  정렬: 불가 적은 순 → 가능 많은 순 → 길이 긴 순 → 날짜 빠른 순 → 시작 빠른 순
```

- 구간은 반열린 `[s, e)`라서 끝과 시작이 맞닿으면 겹치지 않습니다.
- "구성이 같다"는 인원 수가 아니라 누가 어떤 상태인지로 비교합니다.
- 금색 강조는 추천 1위 날짜 하나에만 쓰고, 나머지 날짜는 최대 인원에 따라 녹색 4단계로 칠합니다.
- 결정 2에 따라, 응답자가 적은 날(가능 1, 불가 0)이 많은 날(가능 4, 불가 1)보다 위에 오는 동작을 테스트로 고정합니다.

### 계획한 테스트

- 겹침: 끝과 시작이 맞닿는 경우, 시간 제한 없음, 겹치지 않는 경우, 포함되는 경우
- 구간 합치기, 가능 0명 구간 제외, 순위 기준 5단계 각각
- 미선택·미응답이 불가로 세지지 않는지
- 날짜 문자열 ↔ DATE 변환이 하루씩 밀리지 않는지 (`TZ=America/Los_Angeles`에서도 실행)

## 5. 배포

- **빌드**: `prisma generate` → (`VERCEL_ENV=production`일 때만) `prisma migrate deploy` → 클라이언트 빌드
- **마이그레이션 실패**: 빌드가 실패해서 배포가 바뀌지 않습니다.
- **마이그레이션 성공 뒤 빌드 실패**: DB만 앞서가게 되므로, 기존 코드와도 호환되는 변경(추가 → 사용 → 삭제 순서)만 합니다.
- **환경 변수 범위**:

  | Vercel 환경 | 연결되는 Neon 브랜치 |
  |---|---|
  | Production | `main` 브랜치 |
  | Preview | `preview` 브랜치 |
