# FE/BE API 계약 v0.4
Base: `/api/v1`. 브라우저는 Next.js 동일 출처 /api 프록시를 사용합니다. 금액은 십진 문자열(예: `"1234.50"`)이며 Java DTO 내부는 BigDecimal입니다. 기존 숫자 입력도 역직렬화되지만 FE는 문자열만 전송합니다. 응답은 문자열이며 계좌·거래 금액의 소수 2자리를 유지합니다.

FE 호출 구현은 `frontend/src/feature/<기능>/*.api.ts`, 응답 타입은 각 기능의 `types.ts`, 공통 쿠키·CSRF·취소·오류 처리는 `frontend/src/core/api/http.ts`에 있습니다. 각 기능의 `controller/`에서 TanStack Query로 사용합니다. HTTP 계약은 기존과 같습니다.

## 비밀번호 변경

`PATCH /auth/password`: `{currentPassword,newPassword}`. 인증 쿠키와 CSRF 헤더가 필요하며 성공 시 204와 로그인 쿠키 만료를 반환합니다. 새 비밀번호는 공백 불가·12자 이상·UTF-8 72바이트 이하이며 현재와 같으면 400입니다. 현재 비밀번호 불일치도 400, 비밀번호 없는 데모 회원은 403입니다. 원문 비밀번호를 응답·DTO 문자열에 포함하지 않습니다.

V7의 `members.auth_version`은 초기값 0이고 비밀번호 변경 시 같은 트랜잭션에서 증가합니다. JWT `ver`와 매 요청 DB 값을 비교해 모든 기존 세션을 무효화합니다. 이전에 발급한 ver 없는 JWT는 0으로 해석합니다. 로그인은 비밀번호를 검증한 시점의 버전으로 JWT를 발급해 동시 비밀번호 변경 경합을 차단합니다. 변경 후 새 비밀번호로 다시 로그인해야 합니다. 로그인·비밀번호 변경은 기존 원격 IP당 분당 AUTH_RATE_LIMIT(기본20)을 공유합니다. 로그아웃만 하는 경우의 즉시 토큰 폐기는 여전히 제공하지 않습니다.

## 내부 게시판

로그인 회원은 일반 텍스트 게시판을 조회·작성할 수 있습니다. 작성자는 JWT에서 결정하며 클라이언트 authorId·role을 사용하지 않습니다. 수정·삭제·이력 조회는 작성자 또는 현재 DB 등급 ADMIN만 가능합니다. 모든 변경 요청은 CSRF 검증을 적용합니다.

| Method | 경로 | 입력 | 응답 |
|---|---|---|---|
| GET | /board/posts | page=0~10000, deleted=false | BoardPage<BoardItem> |
| POST | /board/posts | {title,body} | 201 BoardDetail, Location 헤더 |
| GET | /board/posts/{id} | 없음 | BoardDetail |
| PATCH | /board/posts/{id} | {title,body,version} | BoardDetail |
| DELETE | /board/posts/{id} | version 쿼리 필수 | 204 |
| GET | /board/posts/{id}/history | page=0~10000 | BoardPage<BoardHistory> |

- title: 공백 불가·120자 이하, body: 공백 불가·10000자 이하. 저장 전 양 끝 공백을 제거합니다. HTML은 실행하지 않고 텍스트로 표시합니다.
- BoardPage<T>: `{content:T[], page, size:20, totalElements, totalPages}`. 게시글·이력 모두 최신 ID 내림차순이며 목록에는 본문을 포함하지 않습니다.
- BoardItem: `{id,authorId,authorName,title,createdAt,updatedAt,version}`. 시각은 ISO8601입니다.
- BoardDetail: BoardItem + `{body,canEdit}`. canEdit는 화면 표시용이며 변경 API에서도 서버가 권한을 다시 검사합니다.
- BoardHistory: `{id,actorId,actorName,action:CREATE|UPDATE|DELETE,title,body,postVersion,occurredAt}`. 작업 당시 제목·본문·버전 스냅샷을 기록하며 표시 이름은 현재 회원 닉네임입니다.
- 작성·수정·삭제와 이력 INSERT는 같은 트랜잭션입니다. 낙관적 잠금과 입력 version으로 충돌 시 409를 반환하며 실패한 요청의 이력은 남기지 않습니다.
- 삭제는 소프트 삭제입니다. 일반 목록·상세에서는 숨기고 상세 404를 반환합니다. `deleted=true` 목록은 본인의 삭제 글만, 관리자는 전체 삭제 글을 보여 줍니다. 삭제 후에도 작성자·관리자는 이력에 접근할 수 있습니다. 복구·영구 삭제 API는 제공하지 않습니다.
- 미인증 401, 권한 없음 403, 없는/삭제된 글 404, 입력 오류 400, 버전 충돌 409입니다.

## 내부 어드민: 오류 분석·검증

관리자 API는 유효한 JWT의 회원 ID로 DB를 조회해 `members.role=ADMIN`이고 비밀번호가 있는 회원만 허용합니다. 미인증은 401, 일반 회원·데모 계정은 403입니다. POST/PATCH는 CSRF 쿠키와 헤더도 필요합니다. 클라이언트의 localStorage·요청 본문·헤더·JWT role 주장으로 권한을 부여하지 않습니다. DB에서 USER로 변경하면 기존 로그인 쿠키로도 다음 관리자 요청부터 거절합니다.

최초 관리자 생성 도구는 `MASTER_ENABLED=true`, `MASTER_EMAIL`(기본 master@assetflow.local), `MASTER_PASSWORD`(12자 이상·UTF-8 72바이트 이하)를 한 번 사용해 ADMIN을 DB에 저장합니다. 같은 이메일이 있으면 비밀번호 확인 후 승격하며 불일치/비밀번호 없는 회원은 거절하고 덮어쓰지 않습니다. 이후에는 이 설정을 끄고 일반 실행·로그인해도 관리자 권한이 유지됩니다. `ADMIN_MEMBER_IDS`는 제거했습니다. V6는 기존 회원을 USER로 보존합니다. 이전 메모리 마스터/허용 목록 사용자는 한 번 명시적으로 ADMIN을 부여해야 합니다.

| Method | 경로 | 입력 | 응답 |
|---|---|---|---|
| GET | /admin/errors | days=1~30(기본7), status=400~599(선택), source=all/actual/test(기본all), page=0~10000 | ErrorDashboard |
| POST | /admin/error-tests/{status} | status=200/400/401/403/500, 본문 없음 | 지정 HTTP 상태 + {message, runId}; 500은 공통 {message} |
| PATCH | /admin/error-tests/{id} | {review: PASS/FAIL/PENDING} | 204; 없는/미완료/만료 기록은 404 |

- ErrorDashboard: `{counts: {status,count}[], events: ErrorEvent[], total, page, size:20, latestAt: ISO8601|null, runs: ErrorRun[], testsEnabled:boolean, daily: {date:YYYY-MM-DD, actual:number, test:number}[]}`.
- daily는 페이지와 독립된 전체 조회 조건을 적용한 한국 시간 일별 오류 집계입니다. 0건 날짜도 포함하고 최근 N일의 시간 범위가 걸치는 N+1개 날짜를 반환합니다. 첫날·마지막 날은 일부 시간만 포함합니다. 정상 200 실행은 포함하지 않습니다.
- ErrorEvent: `{id:UUID, occurredAt:ISO8601, status, path, durationMs, testRunId:UUID|null}`. id는 응답의 `X-Trace-Id`와 같습니다.
- ErrorRun: `{id:UUID, occurredAt:ISO8601, memberId, expectedStatus, actualStatus:number|null, durationMs:number|null, review}`.
- 오류 집계·최근 발생·페이지 목록은 같은 조회 조건을 적용합니다. runs는 필터와 독립된 최근 30일의 최대 50개 실행입니다. 서버 처리 중에는 actualStatus/durationMs가 null일 수 있습니다.
- 오류 재현은 `ERROR_TESTS_ENABLED=true`일 때만 가능하며 기본 비활성(404)입니다. 고정 600ms 지연과 서버 인스턴스 전체 초당 1회 제한(429)을 적용합니다. 실제 거래 데이터는 변경하지 않습니다.
- 실행 시작 후 `X-Error-Test-Id` 헤더를 반환합니다. 이 헤더가 있는 의도적 401만 FE의 세션 만료 전역 이벤트에서 제외합니다. 실제 인증/권한 거절은 실행 기록을 만들지 않습니다.
- 서버 필터에서 관찰한 최종 HTTP 상태와 경과 시간을 기록합니다. 화면 수동 확인은 별도이며 자동으로 PASS 처리하지 않습니다. 정상 200 실행은 실행 보고서에만 나타납니다.
- 수집 대상은 `/api/v1/` 요청의 4xx/5xx입니다. Next.js 프록시 자체 오류·브라우저 연결 실패·JS 예외는 서버 집계 대상이 아닙니다. FE는 어드민 요청의 연결 실패·15초 시간 초과를 별도 안내합니다.
- 기록은 30일 조회·보관하며 서버 시작 1분 후, 이후 1시간마다 기한이 지난 기록을 정리합니다. 서버 휴면 중에는 정리가 지연됩니다. 원본 요청 경로 대신 MVC 경로 패턴 또는 `/unmapped-or-security`만 저장합니다. 쿼리·본문·스택·쿠키를 저장하지 않습니다.
- 수집 DB 실패는 원래 응답 상태/본문을 변경하지 않고 서버에 고정 경고를 남깁니다. DB 장애 중 기록은 유실될 수 있습니다. 화면 수동 검토는 현재 결과를 저장하는 방식이며 변경 이력 감사 기능은 제공하지 않습니다.

## 인증·회원
| Method | 경로 | 입력 | 응답 |
|---|---|---|---|
| GET | /auth/csrf | 없음 | {token, headerName} + CSRF 쿠키 |
| POST | /auth/register | {email, nickname, password} | 201 Member + 로그인 쿠키 |
| POST | /auth/login | {email, password} | 200 Member + 로그인 쿠키 |
| POST | /auth/demo | 없음 | 201 독립 데모 Member + 로그인 쿠키 |
| POST | /auth/logout | 없음 | 204 + 쿠키 만료 |
| GET | /auth/me | 없음 | Member |
| PATCH | /members/me | {nickname} | Member |
| GET | /health | 없음 | {status: "UP"} 또는 503 DOWN |

Member: `{id, email, nickname, role: "USER"|"ADMIN"}`. 로그인·가입·현재 회원·닉네임 수정 응답에 DB 등급을 포함합니다. 공개 가입과 데모는 항상 USER이며 등급 입력을 받지 않습니다. 비밀번호·해시는 반환하지 않습니다. FE는 이 응답으로 관리자 메뉴를 표시하고, 새로고침 시 `/auth/me`로 복원합니다.
- 로그인 쿠키는 HttpOnly/SameSite=Strict, 만료 30분. 운영 HTTPS에서는 Secure=true.
- 모든 POST/PATCH는 로그인 여부와 무관하게 CSRF 쿠키·헤더가 필요합니다. FE는 매 변경 요청 전 /auth/csrf로 마스킹된 토큰을 발급받습니다.
- JWT subject가 회원 ID입니다. 클라이언트 memberId는 소유권으로 사용하지 않습니다.
- 가입 비밀번호 8자 이상/UTF-8 72바이트 이하. 닉네임 공백 불가/80자 이하, 이메일 255자 이하.
- 데모는 DEMO_ENABLED=true일 때만 사용합니다. 계정마다 샘플 계좌·거래가 별도로 생성되며 비밀번호 로그인은 불가합니다.
- 가입·로그인·데모는 기본 원격 IP당 분당 20회 제한(429, Retry-After). AUTH_RATE_LIMIT로 조정합니다.
- refresh token과 서버 측 즉시 토큰 폐기는 제공하지 않습니다.

## 계좌
| Method | 경로 | 입력 | 응답 |
|---|---|---|---|
| POST | /accounts | {name, type, openingBalance, currency} | 201 Account |
| GET | /accounts | 없음 | Account[] |
| GET | /accounts/{id} | 없음 | Account |
| PATCH | /accounts/{id} | {name} | Account |

Account: `{id, memberId, name, type, balance: string, currency}`.
type: CHECKING/SAVINGS/CASH. 이름 공백 불가/100자 이하, 초기 잔액 0 이상·정수17자리/소수2자리, 통화 대문자3자리.
balance는 초기 잔액 + 수입 + 이체입금 - 지출 - 이체출금입니다. 초기 잔액은 변경하지 않습니다.
기존 외화 계좌는 보존하며 거래 기능과 월별 요약은 KRW만 지원합니다.

## 거래
| Method | 경로 | 입력 | 응답 |
|---|---|---|---|
| GET | /accounts/{id}/transactions?page=0&size=10 | 없음 | TransactionPage |
| POST | /accounts/{id}/transactions | {type, amount, occurredAt, memo?} | 201 Transaction |
| PATCH | /accounts/{id}/transactions/{transactionId} | {type, amount, occurredAt, memo?, version} | Transaction |
| POST | /transfers | {fromAccountId, toAccountId, amount, occurredAt, memo?} | 201 Transfer |
| GET | /transfers/{transferId} | 없음 | Transfer |
| PATCH | /transfers/{transferId} | {amount, occurredAt, memo?, outgoingVersion, incomingVersion} | Transfer |
| GET | /summary/monthly?month=2026-12 | 없음 | MonthlySummary |
| GET | /summary/trend?month=2026-12 | 없음 | {baseline: MonthlySummary, months: MonthlySummary[]} |

Transaction: `{id, accountId, type, amount: string, occurredAt, memo: string|null, transferId: UUID|null, createdAt, version}`.
TransactionPage: `{content: Transaction[], page, size, totalElements, totalPages}`. page는 0부터 시작, size 최대100, 발생시각 내림차순 후 ID 내림차순. 없는 본인 계좌·타인 계좌는 404, 본인 빈 계좌는 빈 content입니다.
Transfer: `{transferId, outgoing: Transaction, incoming: Transaction}`.
MonthlySummary: `{month, income: string, expense: string, net: string, timezone: "Asia/Seoul"}`. 이체 제외, 월 시작 포함/다음 월 시작 제외.

월별 추이의 `month`는 조회 마지막 달입니다. 예를 들어 `2026-12`는 2026년 1~12월을 오래된 순서로 반환하고, 첫 달의 전월 비교를 위해 2025년 12월을 `baseline`에 담습니다.
로그인 회원의 모든 KRW 계좌에서 수입과 지출만 한 번에 합산합니다. 거래가 없는 달도 금액을 `"0.00"`으로 채웁니다.
화면에서는 마지막 6개월 또는 12개월을 선택합니다. 월을 누르면 해당 월과 바로 전 달의 차이를 표시하며 추가 요청을 보내지 않습니다.
인증 누락은 401, 월 누락 또는 형식·범위 오류(YYYY-MM, 0002-01~9999-12)는 400입니다.

- amount > 0, 정수17자리/소수2자리. 임의 반올림하지 않습니다.
- occurredAt은 offset을 포함한 ISO8601 시각. memo는 500자 이하입니다.
- 일반 거래는 INCOME/EXPENSE만 허용합니다. 이체 유형은 서버가 생성합니다.
- 이체는 같은 회원의 서로 다른 KRW 계좌 사이에서만 허용하며 두 거래가 함께 저장·수정됩니다.
- 수정 시 version이 현재와 다르면 409. 이체의 계좌는 변경할 수 없습니다.
- 잔액 부족은 409. 수입 감소나 이체 입금 감소 수정도 최종 잔액이 음수가 되면 거절합니다. 과거 각 시점의 잔액을 다시 검사하지는 않습니다.
- 거래 목록의 일시는 FE에서 한국 시간으로 표시하고 입력은 기기 현지 시간을 ISO8601로 변환합니다.

## 중복 요청·오류
거래 POST/PATCH에는 UUID `Idempotency-Key` 헤더가 필수입니다. 회원별로 유일하며, 동일 경로·동일 본문의 성공 요청 재전송은 최초 응답을 반환합니다. 다른 내용으로 재사용하면 409입니다. 실패한 요청은 성공 기록을 남기지 않습니다. 서로 다른 계좌에서 같은 ID를 동시에 쓰면 UNIQUE 제약으로 한 요청은 409/전체 롤백되며 재시도에서 최초 성공 내용을 확인합니다.
운영 중 최초 응답 저장 기록은 보존해야 합니다. API 재배포 시 저장된 응답 형식과 호환성을 유지하세요.

실패 응답은 `{message: string}`입니다.
- 400: 입력·타입·날짜·금액·필수 요청 ID 오류
- 401: 미인증·JWT 만료/변조·로그인 실패
- 403: CSRF 누락/불일치
- 404: 없는 리소스·타인 리소스·비활성 데모
- 409: 잔액 부족·버전 충돌·요청 ID 내용 충돌·DB 제약/잠금 충돌
- 429: 인증 요청 제한
- 503: 상태 확인 시 DB 연결 실패
