# letsmeet

친구들끼리 되는 날짜와 시간을 모아 약속을 잡는 모바일 우선 웹앱입니다. 가입 없이 링크 하나로 끝납니다.

- **데모**: https://letsmeet-zeta.vercel.app
- **예시 약속**: [고르는 중](https://letsmeet-zeta.vercel.app/m/demo-letsmeet-choosing/all) · [확정됨](https://letsmeet-zeta.vercel.app/m/demo-letsmeet-confirm1)
- **API 문서**: https://letsmeet-zeta.vercel.app/api/docs

| 홈 | 내 날짜 | 모두의 날짜 | 확정 |
|---|---|---|---|
| ![홈](docs/screens/1_home.png) | ![내 날짜](docs/screens/2_my_dates.png) | ![모두의 날짜](docs/screens/3_together.png) | ![확정](docs/screens/4_confirmed.png) |

## 기능

1. 약속 이름과 후보 기간을 정하면 공유 링크와 방장용 관리 링크를 줍니다.
2. 닉네임과 숫자 4자리 PIN으로 참여하고, 같은 정보로 다시 들어와 고칩니다.
3. 날짜마다 가능 / 애매 / 불가, 30분 단위 시간, 한마디를 적습니다.
4. 날짜별 동시에 되는 최대 인원, 겹치는 시간, 추천 날짜 3개를 보여 줍니다.
5. 방장이 날짜와 시간을 정하면 공유하고 캘린더(.ics)에 저장할 수 있습니다.

## 구조

```mermaid
flowchart LR
  B[브라우저 / 카톡 미리보기] --> V[Vercel]
  V -->|정적 파일| C[React 빌드 결과물]
  V -->|"/api/*, /m/*"| F[Express 함수, 싱가포르]
  F -->|풀링 연결| N[(Neon PostgreSQL, 싱가포르)]
  G[운영 빌드] -->|"직접 연결, migrate deploy"| N
```

서버는 `routes`(HTTP) → `services`(업무 규칙, 트랜잭션) → `repositories`(Prisma 쿼리)로 나누고, 추천 계산은 DB를 모르는 순수 함수(`server/src/domain`)로 두었습니다.

## ERD

```mermaid
erDiagram
  MEETING ||--o{ PARTICIPANT : has
  PARTICIPANT ||--o{ AVAILABILITY : answers
  MEETING {
    uuid id PK
    varchar public_id UK
    varchar name
    date start_date
    date end_date
    date confirmed_date "NULL이면 미확정"
    int confirmed_start_min
    char host_token_hash
  }
  PARTICIPANT {
    uuid id PK
    uuid meeting_id FK "meeting_id + nickname 유일"
    varchar nickname
    text pin_hash
  }
  AVAILABILITY {
    uuid id PK
    uuid participant_id FK "participant_id + date 유일"
    date date
    enum status "AVAILABLE, MAYBE, UNAVAILABLE"
    int start_min "NULL이면 제한 없음"
    int end_min "NULL이면 제한 없음"
    varchar memo
  }
  RATE_LIMIT {
    text key PK
    timestamp window_start PK
    int count
    timestamp expires_at
  }
```

시간 범위, 30분 단위, 확정 정보의 짝 같은 규칙은 Zod 검증과 별개로 DB의 CHECK 제약으로도 막습니다.

## 추천 계산

날짜마다 응답자들의 시작과 끝을 경계로 하루를 나누고, 구간마다 가능 / 애매 / 불가 인원을 셉니다. 구성이 같은 이웃 구간은 합치고, 날짜마다 가장 좋은 구간 하나만 후보로 올립니다.

순위는 불가 적은 순 → 가능 많은 순 → 긴 순 → 빠른 날짜 순 → 빠른 시간 순입니다. 답하지 않은 사람은 불가로 세지 않고 따로 보여 줍니다. 그래서 한 명만 답한 날이 여러 명이 답한 날보다 위에 올 수 있습니다.

## 기술 선택 이유

| 선택 | 이유와 감수한 점 |
|---|---|
| Vercel 프로젝트 하나에 화면과 API | 도메인이 같아 CORS 없이 `SameSite=Lax` 쿠키를 씁니다. 대신 서버를 따로 배포할 수 없습니다. |
| 횟수 제한을 PostgreSQL에 기록 | 서버리스 함수는 메모리를 공유하지 않습니다. Redis를 더하는 대신 `INSERT … ON CONFLICT` 한 번으로 셉니다. 요청마다 쓰기가 한 번 늘어납니다. |
| DB 세션 대신 서명 쿠키 | 요청마다 세션을 조회하지 않습니다. 대신 특정 세션만 강제로 끊을 수 없습니다. |
| 방장 토큰을 주소의 `#` 뒤에 | `#` 뒤는 서버로 전송되지 않아 접속 기록에 남지 않습니다. 한 번 열면 httpOnly 쿠키로 바꿉니다. |
| 응답 저장은 전체 교체 | 보낸 목록이 곧 결과라 단순합니다. 확정과 동시에 들어온 저장은 약속 행 잠금으로 막습니다. |
| 날짜는 DATE와 `YYYY-MM-DD` 문자열 | 시간대 변환이 없어 하루씩 밀리지 않습니다. 해외 시간대는 다루지 않습니다. |

## 만들면서 겪은 문제

- **공유 링크에 개발 서버의 API 주소가 들어감**: Vite 프록시가 Host를 API 주소로 바꿔서 생긴 일이라, `changeOrigin`을 꺼서 원래 주소를 유지했습니다.
- **1년 치 응답이 저장되지 않음**: 날짜마다 200자 메모를 채우면 본문이 약 270KB인데 Express 기본 제한은 100KB입니다. 제한을 512KB로 늘렸습니다.
- **추천을 눌러도 달력이 그 달로 돌아오지 않음**: 달력을 새로 만드는 기준을 고른 달로 잡아서, 이미 고른 날짜를 다시 누르면 바뀌는 것이 없었습니다. 추천을 누른 횟수를 기준으로 바꿨습니다.
- **고르지 않은 날을 선택하면 강조 테두리가 안 보임**: 테두리 색 Tailwind 클래스 두 개가 겹치면 className에 적은 순서로 이기는 것이 아니었습니다. 상태에 따라 하나만 붙이도록 고쳤습니다.

## 로컬에서 실행

Node.js 22와 Docker가 필요합니다.

```bash
npm ci
cp server/.env.example server/.env   # 로컬에서는 그대로 써도 됩니다
npm run db:up
npm run db:generate -w server
npm run db:deploy -w server
npm run db:seed -w server            # 예시 약속 2개

npm run dev -w server                # http://localhost:3000
npm run dev -w client                # http://localhost:5173 (다른 터미널)
```

`npm test`는 테스트용 DB(5433)만 씁니다. 전체 점검은 `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`입니다.

## 배포

- 미리보기 배포는 별도의 Neon 브랜치를 쓰고, `prisma migrate deploy`는 운영 빌드에서만 실행합니다.
- `main`에는 PR로만 병합하고, GitHub Actions(린트, 타입 체크, 테스트, 빌드)를 통과해야 합니다.

설계 문서는 [docs/DESIGN.md](docs/DESIGN.md)에 있습니다.
