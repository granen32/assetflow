# FE/BE API 계약 v0.3
Base: `/api/v1`. 브라우저는 Next.js 동일 출처 /api 프록시를 사용합니다. 금액은 십진 문자열(예: `"1234.50"`)이며 Java DTO 내부는 BigDecimal입니다. 기존 숫자 입력도 역직렬화되지만 FE는 문자열만 전송합니다. 응답은 문자열이며 계좌·거래 금액의 소수 2자리를 유지합니다.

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

Member: `{id, email, nickname}`. 비밀번호·해시는 반환하지 않습니다.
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

Transaction: `{id, accountId, type, amount: string, occurredAt, memo: string|null, transferId: UUID|null, createdAt, version}`.
TransactionPage: `{content: Transaction[], page, size, totalElements, totalPages}`. page는 0부터 시작, size 최대100, 발생시각 내림차순 후 ID 내림차순. 없는 본인 계좌·타인 계좌는 404, 본인 빈 계좌는 빈 content입니다.
Transfer: `{transferId, outgoing: Transaction, incoming: Transaction}`.
MonthlySummary: `{month, income: string, expense: string, net: string, timezone: "Asia/Seoul"}`. 이체 제외, 월 시작 포함/다음 월 시작 제외.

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
