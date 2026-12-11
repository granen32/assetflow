# 아키텍처 이해하기

## 프론트엔드 기능과 공통 모듈
- `src/app`: App Router 진입점, 루트 레이아웃, 전환 로딩·오류 경계. page는 feature 화면을 렌더링한다.
- `src/feature/<기능>`: 화면·스타일·기능별 타입과 화면별 API 모듈. `auth`, `accounts`, `dashboard`, `transactions`, `board`, `diagnostics`로 구분한다.
- 각 feature의 `controller/`: 입력 검증, 상태, 이벤트, Query/Mutation과 캐시 무효화. 화면은 controller 훅을 사용하며 API를 직접 호출하지 않는다.
- API 호출 파일은 feature 최상위에 둔다. 인증은 `session.api.ts`, `profile.api.ts`, `password.api.ts`, 거래는 `transactions.api.ts`, `summary.api.ts`로 화면 책임을 나눈다.
- `src/core/api/http.ts`: 쿠키·CSRF·오류·요청 취소·시간 제한 등 공통 HTTP 처리. core는 feature 타입이나 비즈니스 로직에 의존하지 않는다.
- `src/core/query`: 요청 간 공유하지 않는 QueryClient와 Provider. 회원별 query key, 30초 freshness, 5분 캐시 보관, 일시적인 조회 오류 1회 재시도, 변경 요청 자동 재시도 금지.
- `src/core/components`, `src/core/utils`: 공통 모달·조회 상태 UI와 십진 금액 유틸.
- 로그인·로그아웃·실제 401 시 진행 중 조회와 캐시를 폐기한다. 브라우저 저장소에 인증·금융 데이터를 영속화하지 않는다. 의도적 오류 테스트 401은 세션 만료에서 제외한다.
- 거래 저장 후 계좌·거래·요약을, 게시글 변경 후 목록·상세·이력을 무효화한다. 폼 초안과 모달은 controller의 로컬 상태이며 서버 응답을 별도 전역 store에 복제하지 않는다.
- 조회 실패는 빈 목록과 구분한다. 캐시가 있는 백그라운드 갱신은 기존 결과를 유지하고 갱신 중·실패 안내를 제공한다.
- 화면 컨테이너는 controller를 한 번 호출하고 `components/`의 섹션·목록·입력 모달을 조합한다. 자식에서 같은 controller나 조회 훅을 다시 호출하지 않는다. 자식에는 필요한 데이터·로딩/오류 값·이벤트만 전달하고 Query 객체 전체를 넘기지 않는다.
- 대시보드는 Sidebar/Header/AssetSummary/AccountsPanel/FormDialog, 거래는 MonthlyCashflow/TransactionList/TransactionTable/TransactionRow/EditorDialog, 게시판은 PostList/PostRow/Editor·Detail·HistoryDialog, 관리자는 Filters/Stats/EventsTable/RunsTable/TestDrawer/ReportDialog로 책임을 나눈다.
- `RootLayout → QueryProvider → feature 화면 → 자식 컴포넌트`로 구성하며 서버 상태는 동일한 QueryClient를 공유한다. feature 컴포넌트는 기존 마크업·권한 조건·모달 조건·목록 key를 유지한다.

## 게시판과 비밀번호 변경
- `board`는 controller/service/repository/domain/dto 계층을 사용합니다. BoardService의 트랜잭션 안에서 게시글 변경과 PostHistory 스냅샷을 함께 저장합니다. BoardPost의 `@Version`과 클라이언트 버전을 검사해 충돌을 409로 처리합니다.
- `V7__community_and_password_sessions.sql`은 auth_version과 게시글·이력 테이블을 추가하며 기존 회원·계좌·거래는 보존합니다. 게시글 삭제는 deleted_at 표시이며 일반 상세에서 숨깁니다.
- `/board`는 일반/삭제 이력 목록, 상세, 작성·수정·삭제 확인 모달, 이력 페이지를 제공합니다. 공통 API 클라이언트가 쿠키·CSRF를 처리합니다.
- 비밀번호 변경은 회원 행 잠금 아래 해시와 auth_version을 함께 변경합니다. SecurityConfig는 JWT 서명·발급자·만료 외에 DB 버전을 검증합니다. TokenService는 비밀번호 검증 시점의 버전을 사용해 변경 경합 중 새 토큰이 잘못 발급되지 않게 합니다.

## 오류 분석·검증 모듈
- `diagnostics/controller`는 HTTP·관리자 검증 진입, `service`는 DB ADMIN 등급 확인·조회 조건·실행 제한, `repository`는 JdbcTemplate 기반 보고서 저장·집계를 담당합니다.
- `ErrorCaptureFilter`는 Security 필터 바깥에서 실제 응답 상태를 관찰해 인증 필터의 401/403과 MVC 400/500을 함께 수집합니다. 수집은 별도 트랜잭션이며 업무 트랜잭션 롤백과 분리합니다.
- V5는 `error_events`, `error_test_runs`만 추가합니다. 기존 자산 데이터와 JPA 검증 설정은 유지합니다. 보고서에는 Entity를 반환하지 않고 record DTO를 사용합니다.
- `/admin/errors`는 FE 대시보드, `feature/diagnostics/error-reports.api.ts`와 `core/api/http.ts`는 관리자 API와 의도적 401 구분, 상세 모달은 HTTP 검증과 수동 화면 확인의 분리를 담당합니다.
- 운영 설정·수집 한계·응답 DTO는 `api-contract.md`의 내부 어드민 절을 참고합니다.
- V6는 `members.role`(USER/ADMIN)을 추가합니다. 서버는 매 관리자 요청마다 DB 등급을 확인하며 초기화 환경변수·메모리 ID·클라이언트 저장소로 권한을 판단하지 않습니다. FE는 MemberResponse.role로 메뉴를 표시합니다.

## 포트폴리오 구현 현황
- AccountService는 BalanceService의 원장 집계로 현재 잔액을 응답한다. 초기 잔액은 덮어쓰지 않는다.
- FinancialTransactionService는 소유권·목록 조회, LedgerService는 등록·수정·이체와 계좌 잠금, OperationService는 성공 요청 중복 방지를 담당한다.
- SummaryService는 한국 시간의 월 경계로 일반 수입·지출을 집계한다. 이체는 총수입·지출에 포함하지 않는다.
- FE `feature/transactions/TransactionWorkspace.tsx`는 거래·이체·요약 UI, 각 feature의 `*.api.ts`와 `types.ts`는 API 계약, `core/utils/money.ts`는 십진 금액 처리를 담당한다.
- 아래 '첫 주'와 '인증 구현' 설명은 초기 설계의 배경이다. 현재 API 계약은 api-contract.md가 기준이다.

## 왜 모듈형 모놀리스인가?
초기에 서버를 여러 개로 나누면 배포·통신·관측 비용이 커진다. 따라서 하나의 Spring Boot 서버에 기능별 패키지를 두고, 나중에 기능 경계를 분리할 수 있도록 한다.

## 요청 처리 흐름
`Browser → Next.js (/api proxy) → Spring Controller → Service → Repository → PostgreSQL`

- `frontend/src/app/page.tsx`: 대시보드 화면 진입점이다. 화면은 feature, 상태와 사용자 이벤트는 feature/controller에서 관리한다.
- `frontend/src/feature/*/*.api.ts`: 화면별 API 호출. 공통 HTTP 처리는 `frontend/src/core/api/http.ts`에 위임한다.
- `frontend/next.config.ts`: 같은 출처의 `/api`를 BE로 프록시한다. 개발은 localhost:8080, 공개 배포는 빌드 시 지정한 API_ORIGIN을 사용한다. DB 자격증명·JWT 서명키는 프런트에 전달하지 않는다.

- `Controller`: JSON을 DTO로 변환하고 `@Valid`로 형식을 검사한다.
- `auth/config/SecurityConfig`: JWT 서명·만료·발급자 검증, CSRF와 접근 제한을 설정한다.
- `auth/service/AuthService`: 가입·비밀번호 검증, `TokenService`: JWT 발급과 쿠키 설정을 담당한다.
- `Service`: 회원 존재 여부, 계좌 소유 여부 등 업무 규칙을 처리한다. `@Transactional` 범위를 책임진다.
- `Repository`: Spring Data JPA가 기본 CRUD 구현을 만들어 준다.
- `Entity`: 저장할 데이터와 변경 메서드를 표현한다.
- `DTO`: 외부에 노출할 데이터 형태를 명확히 통제한다.

## 첫 주의 단순화
- JWT subject에서 회원 ID를 가져온다. 클라이언트 memberId로 계좌 소유자를 결정하지 않는다.
- 잔액은 `openingBalance`만 표시한다. 거래 테이블 도입 후 계산 로직을 추가한다.
- 회원가입은 BCrypt 해시를 저장한다. 이전 학습 회원의 해시는 null이며 로그인을 거절한다.
- 삭제 API는 자산 거래 및 감사 이력 정책을 정한 뒤 구현한다.

## 다음 학습 단계
1. 인증·쿠키·CSRF 흐름과 사용자별 소유권 검증 이해
2. 거래 엔티티와 수입/지출/이체 로직
3. JPA 통합 테스트(Testcontainers)
4. 계좌 동시 변경 및 통계 쿼리 최적화

## 이번 인증 구현에서 읽을 Java 개념

- `PasswordEncoder`는 인터페이스이고 실제 구현은 BCryptPasswordEncoder다. 해시를 복호화하지 않고 `matches`로 입력 비밀번호를 비교한다.
- `RegisterRequest`/`LoginRequest`는 record DTO다. 비밀번호가 기본 toString에 남지 않도록 재정의했다.
- `SecurityFilterChain`은 Controller 전에 실행된다. JWT가 유효하지 않으면 Controller에 도달하기 전에 401을 반환한다.
- `@AuthenticationPrincipal Jwt`는 검증된 토큰이다. 계좌 서비스에는 여기서 꺼낸 회원 ID만 전달한다.
- `@Transactional` 가입에서 회원을 저장한다. 동시에 같은 이메일로 가입하면 DB UNIQUE 제약이 최종 중복을 막고 409로 응답한다.
- HttpOnly는 브라우저 JavaScript의 쿠키 읽기를 막는다. 브라우저가 자동으로 쿠키를 전송하므로 변경 요청의 CSRF 검증도 필요하다. Spring의 [CSRF 설명](https://docs.spring.io/spring-security/reference/servlet/exploits/csrf.html)을 참고한다.
