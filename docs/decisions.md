# 설계 결정 기록

## ADR-006: 기존 저장소와 완전 무료 배포
- 사용자는 granen32/assetflow 유지, 이력 처리 검토 우선, 완전 무료를 선택했다.
- 실제 배포는 Vercel Hobby(FE), Render Free(BE), Neon Free(DB)다. ADR-005의 Railway 후보를 대체한다.
- FE 동일 출처 프록시는 유지하되 API_ORIGIN은 Render의 HTTPS 주소를 빌드 시 설정한다.
- 무료 서버의 휴면·할당량 제한을 수용한다. 유료 업그레이드·인위적 keep-alive 우회는 하지 않는다.
- Git 이력 재작성·강제 push는 검토 결과와 사용자 승인 후 별도 수행한다.
- 2026-12-03 승인한 정리본과 배포 설정을 기존 main에 반영하고 원격 CI 성공을 확인했다. Render My Workspace에 무료 서비스1개, 기존 Neon DB에 V1~V4, Vercel의 별도 assetflow-portfolio 프로젝트를 연결했다. 기존 singglestack은 유지한다.
- JWT 키는 Render generateValue로 생성하고 DB 비밀 값은 환경변수로만 전달한다. 직접 JDBC 연결은 Java truststore와 verify-full로 인증서·호스트를 검증한다. BE 자동 배포와 Blueprint 자동 동기화는 끈다.

## ADR-005: 포트폴리오 거래 원장과 배포 준비
- 사용자가 자동 완성으로 전환했다. 기존 학습 소스의 기능별 계층을 유지하고 실제 은행·결제는 연동하지 않는다.
- 금액은 Java BigDecimal / NUMERIC(19,2) / JSON 문자열 / FE BigInt 최소 단위로 처리한다. 계좌 잔액도 문자열 응답으로 통일한다.
- 거래의 모든 쓰기에서 계좌 잠금을 획득한다. 이체는 계좌 ID 오름차순으로 잠가 교착 위험을 줄이고 두 거래를 한 트랜잭션에서 저장한다.
- 계좌 목록의 여러 잔액 집계는 REPEATABLE_READ 스냅샷을 사용해 이체 commit 전후 값을 섞지 않는다.
- 수정은 버전을 확인하고, 이체 계좌는 고정한다. 최종 현재 잔액이 음수가 되는 수입 감소·이체 감소도 거절한다. 과거 시점별 잔액 검증은 별도 범위다.
- 성공한 요청의 본문 해시와 최초 응답을 회원별 request ID로 보관한다. 네트워크 재시도는 같은 응답을 반환하며 다른 내용으로 재사용하면 409다.
- Resource Server의 기본 토큰 요청 CSRF 예외를 제거한다. 쿠키에서 JWT를 읽기 때문에 인증된 변경 요청에도 CSRF를 요구한다.
- 데모 방문자마다 독립된 비밀번호 없는 가상 회원을 생성한다. 기본 비활성, 환경변수로 공개 여부를 결정한다. 자동 삭제는 하지 않는다.
- Railway의 FE/BE/DB 내부 연결을 배포 후보로 문서화했다. 리소스 생성·업로드·외부 배포는 아직 수행하지 않았다.

## ADR-001: JPA와 Flyway
- JPA로 객체·테이블 매핑을 학습한다.
- 스키마는 Flyway SQL로 관리한다.
- 운영 스키마가 코드 실행 중 임의 변경되지 않도록 `ddl-auto=validate`를 사용한다.

## ADR-002: 금액은 BigDecimal
- 부동소수점 반올림 오차를 피하기 위해 Java `BigDecimal`, PostgreSQL `NUMERIC(19,2)`를 사용한다.
- 다중 통화 환산은 첫 MVP에서 제공하지 않는다.

## ADR-003: ID 기반 임시 학습 API (ADR-004로 대체)
- 초기 스캐폴딩에서는 클라이언트 memberId를 사용했다. 인증 구현으로 제거했다.

## ADR-004: 거래보다 인증 우선
- 2026-11-09 사용자 선택에 따라 Spring Security/JWT를 거래 기능보다 먼저 구현한다.
- Spring OAuth2 Resource Server로 JWT를 검증하고 비밀번호는 BCrypt로 해시한다.
- JWT는 HttpOnly/SameSite=Strict 쿠키에 두며 CSRF 검증을 유지한다.
- JWT_SECRET은 환경변수로 주입하고 최소 32바이트를 요구한다. HTTPS 환경에서는 AUTH_COOKIE_SECURE=true로 설정한다.
- V2는 password_hash 컬럼만 추가한다. 기존 회원·계좌는 보존하고 비밀번호 없는 회원의 로그인을 금지한다.
- 로그인 유효기간은 30분. refresh token과 즉시 폐기 목록은 이번 범위에서 제외한다.
- 기존 회원 공개 API를 제거하고 `/auth/me`로 현재 회원만 조회한다.
- 로컬 학습 상태를 유지한다. 외부 배포 전 로그인 시도 제한·TLS·토큰 폐기 정책 등을 검토한다.
