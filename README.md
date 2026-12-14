# AssetFlow

개발·검증·운영은 `dev → staging → prod` PR 승격으로 관리합니다. 작업 방법과 실제 환경 연결 범위는 [브랜치 전략](docs/branch-strategy.md)을 참고하세요.
로그인한 사용자의 가상 계좌·수입·지출·이체를 관리하는 풀스택 포트폴리오입니다. 실제 은행·결제와 연결되지 않습니다.

## 서비스 체험
- [AssetFlow 열기](https://assetflow-portfolio.vercel.app) → **데모 체험하기**를 선택하면 회원가입 없이 가상 데이터로 체험할 수 있습니다.
- [백엔드 상태 확인](https://assetflow-api-glzs.onrender.com/api/v1/health)

| 구성 | 배포 환경 |
|---|---|
| 프런트엔드 | Vercel Hobby · Next.js · HTTPS |
| 백엔드 | Render Free · Singapore · Java 21 Docker |
| 데이터베이스 | Neon Free · PostgreSQL 16 · TLS 인증서/호스트 검증 |

무료 서버는 일정 시간 사용하지 않으면 휴면합니다. 첫 API 응답까지 수분이 걸릴 수 있으며, 이때는 잠시 기다린 뒤 다시 시도해 주세요. 유료 플랜이나 유료 도메인은 사용하지 않습니다.

## 주요 기능
- JWT HttpOnly·Secure·SameSite=Strict 쿠키, BCrypt, 모든 변경 요청의 CSRF 검증
- 계좌 생성·이름 변경, 초기 잔액과 거래를 합산한 현재 잔액
- 수입·지출 등록·수정, 두 계좌 이체·동시 수정, 페이지 목록
- 잔액 부족 거절, 계좌 잠금, 버전 충돌 검사, 성공 요청의 중복 실행 방지
- 월별 자금 흐름에서 최근 6개월·12개월 수입과 지출을 비교하고, 그래프의 월을 선택해 순수입과 전월 대비 증감을 확인합니다. 원화 계좌 기준으로 이체는 제외합니다(Asia/Seoul).
- 방문자별 독립 데모 계정에 지난 12개월의 가상 급여와 생활비를 생성합니다. 기존 계좌와 거래에는 영향을 주지 않습니다.
- 현재 비밀번호 검증·비밀번호 변경, 다른 기기를 포함한 기존 로그인 무효화
- 내부 게시판 CRUD, 작성자·관리자 권한, 소프트 삭제와 변경 이력, 수정 충돌 방지

로그인 후 상단 **비밀번호 변경**을 사용하거나 **내부 게시판** 메뉴(`/board`)로 이동합니다. 삭제된 글의 기록은 게시판의 **삭제 이력** 탭에서 작성자·관리자가 확인합니다. 새 기능의 배포 검증 상태는 [진행 기록](docs/community-plan.md)을 참고하세요.

## 오류 분석 어드민
- `/admin/errors`에서 일별 추이 그래프·실제/테스트 오류 비율·상태별 막대그래프와 검증 보고서를 조회합니다. 막대 클릭으로 필터링할 수 있습니다. 사이드바에서 400/401/403/500과 정상 응답을 재현하고, 모달에서 HTTP 결과와 수동 화면 확인을 구분합니다.
- DB의 `members.role=ADMIN`인 비밀번호 가입 회원만 접근할 수 있습니다. 일반 가입·데모는 USER이며 FE도 관리자에게만 메뉴를 표시합니다. 오류 재현은 `ERROR_TESTS_ENABLED=true`일 때만 활성화됩니다.
- V5는 보고서 테이블, V6는 회원 role, V7은 비밀번호 세션 버전과 게시판·이력을 추가합니다. 기존 회원·자산 데이터는 보존합니다. 2026-12-11 FE·BE에 반영했고 공개 서비스의 게시판 CRUD·비밀번호 변경·다른 기기 세션 차단을 확인했습니다.
- [검증 결과와 사용 설정](docs/error-dashboard-verification.md), [API 계약](docs/api-contract.md)을 참고하세요.

마스터 계정은 `MASTER_ENABLED=true`, `MASTER_EMAIL=master@assetflow.local`, `MASTER_PASSWORD`를 BE 환경에 설정하고 시작하면 한 번 생성됩니다. 비밀번호는 12자 이상·UTF-8 72바이트 이하가 필요하며 기존 계정을 덮어쓰지 않습니다. 로컬에서는 기존 JWT/DB 환경변수를 설정한 터미널에서 다음 PowerShell 스크립트를 실행하면 비밀번호를 숨겨 입력받고 BE를 시작합니다. 이미 실행 중인 로컬 BE는 먼저 종료하세요.

```powershell
.\scripts\start-master.ps1
# 다른 이메일: .\scripts\start-master.ps1 -Email 'admin@example.com'
```

이 스크립트는 최초 ADMIN을 DB에 저장할 때만 사용합니다. 이후에는 MASTER 설정 없이 평소대로 BE를 실행하고 같은 계정으로 로그인하면 됩니다. 로그인 후 `/admin/errors`로 이동합니다. 스크립트는 비밀번호를 파일에 저장하지 않으며 종료 후 원래 환경변수를 복원합니다. 기존 일반 회원을 직접 관리자 DB 작업으로 승격하는 방법은 [관리자 계정 안내](docs/admin-accounts.md)를 참고하세요.

## 구조
```text
Browser → Next.js /api proxy → Spring Boot → PostgreSQL
frontend/   Next.js App Router · TypeScript · React
backend/    Java 21 · Spring Boot 3.5 · JPA · Flyway
docs/       API 계약 · 설계 결정 · 검증 · 배포 안내
```

프론트 화면은 `frontend/src/feature/<기능>`, 상태·검증·이벤트·TanStack Query 훅은 각 기능의 `controller/`에 둡니다. API 호출은 feature 최상위의 화면별 `*.api.ts`, 공통 HTTP·Query 설정·UI·유틸은 `src/core/`에 있습니다. [프론트 구조](docs/architecture.md)를 참고하세요.

금액은 Java BigDecimal / DB NUMERIC(19,2) / JSON 문자열이며 FE는 BigInt 최소 단위로 합산합니다. 거래 소유자는 JWT의 회원 ID와 계좌 소유자로 확인합니다. 서비스가 계좌를 ID 오름차순으로 잠근 상태에서 잔액 검사와 거래 저장을 수행합니다. 이체 두 건과 요청 기록은 하나의 트랜잭션으로 commit/rollback합니다.

## 로컬 실행
필요 도구: JDK 21, Node.js 22.6 이상(권장 22 LTS), Docker. Gradle은 Wrapper를 사용합니다.

1. 루트에서 `docker compose up -d`로 PostgreSQL을 실행합니다.
2. 별도 PowerShell에서 백엔드를 실행합니다.
```powershell
$taskKey = New-Object byte[] 48
$taskRng = [Security.Cryptography.RandomNumberGenerator]::Create()
$taskRng.GetBytes($taskKey)
$env:JWT_SECRET = [Convert]::ToBase64String($taskKey)
$taskRng.Dispose()
$env:DEMO_ENABLED = "true"
cd backend
.\gradlew.bat bootRun
```
3. 다른 터미널에서 `cd frontend`, `npm ci`, `npm run dev`를 실행합니다.
4. http://localhost:3000 에서 데모 체험 또는 회원가입을 선택합니다.

JWT 키는 출력·커밋하지 않습니다. 백엔드를 재시작할 때 키를 바꾸면 이전 로그인 쿠키는 무효가 됩니다. 데모 계정은 브라우저의 로그인 쿠키로만 접근하며 로그아웃 후 같은 데모 계정으로 다시 로그인할 수 없습니다. 체험 데이터는 DB에 남으므로 공개 운영 시 보관 기간과 용량을 관리해야 합니다.

## 검증
```powershell
# backend/
.\gradlew.bat test bootJar --no-daemon
# frontend/
npm run typecheck
npm run lint
npm run test:money
npm run test:api
npm run test:query
npm run build
```
실제 PostgreSQL 잠금·롤백 검증과 배포 순서는 [배포 안내](docs/deployment.md)를 참고하세요. 검사 실행과 통과 여부는 [검증 기록](docs/verification.md)에 구분해서 남깁니다.

2026-12-03 초기 배포 커밋의 [GitHub Actions BE·FE 검사](https://github.com/granen32/assetflow/actions/runs/47043354371)가 통과했습니다. 공개 서비스에서 프런트 프록시·백엔드 상태 확인 HTTP 200, 데모 생성, 거래 등록·수정·재조회, 중복 실행 방지, 잔액 부족 거절, 이체 후 총자산 보존을 확인했습니다. Flyway V1~V4를 외부 DB에 적용했습니다.

기존 저장소를 유지하면서 검토용 복제본의 공개 파일·이력 검사를 거쳐 정리한 이력을 반영했습니다. 정리 범위와 공개 이력의 한계는 [이력 검토](docs/git-history-review.md)에 기록했습니다.

## 보안 적용 범위
- DB 자격증명과 JWT 서명키는 백엔드 환경변수에서 관리합니다. JWT 키는 Render가 자동 생성하며 FE 환경변수·소스·Git에 넣지 않습니다.
- 인증 쿠키는 JavaScript에서 직접 읽을 수 없으며 HTTPS와 같은 사이트에서만 전송되도록 설정했습니다. 토큰을 localStorage/sessionStorage에 저장하지 않습니다.
- 공개 배포에서 미인증 접근, 위조·무서명 JWT, CSRF 누락·불일치, 다른 회원 계좌 조회·수정을 차단하는 것을 확인했습니다.
- 공개 HTML·브라우저 JS 7개에서 알려진 서버 비밀 값 표식을 탐지하지 못했고, `/.env`, `/.git/config`, 환경 설정 조회 경로가 차단되는 것을 확인했습니다. 이 검사는 모든 비밀 정보의 부재를 증명하는 전수 침투시험이 아닙니다.
- 로그아웃은 브라우저 쿠키를 삭제합니다. **이미 탈취된 JWT를 서버에서 즉시 폐기하지는 않으며, 만료까지 최대 30분간 재사용될 수 있습니다.**

## 설계·면접 설명 자료
- [API 계약](docs/api-contract.md): 입력·응답·오류·중복 요청 처리
- [설계 결정](docs/decisions.md): 금액·소유권·동시성·트랜잭션
- [아키텍처](docs/architecture.md), [Java 코드 해설](docs/backend-walkthrough.md)
- [진행 계획](docs/PLAN.md), [공개 전 점검](docs/public-release.md)

## 현재 한계
- 삭제·실제 은행 연동·환전·결제·비밀번호 복구는 제공하지 않습니다.
- 수정은 최종 현재 잔액을 검사하며 과거 각 시점의 잔액을 재구성해 제한하지 않습니다.
- 인증 요청 제한은 단일 프로세스의 원격 IP 기준입니다. 프록시 뒤에서는 공유 IP로 집계될 수 있어 공개 배포 시 엣지 제한을 병행해야 합니다.
- 요약은 해당 월 거래를 애플리케이션에서 합산하고 계좌 목록 잔액은 계좌별 집계합니다. 대규모 운영에서는 DB 그룹 집계로 개선할 수 있습니다.
- 무료 호스팅의 휴면·자원·할당량 제한이 있으며, 지속적인 즉시 응답과 대규모 트래픽 처리를 보장하지 않습니다.
- 완전한 침투시험·부하 시험·외부 DB 백업 복원 훈련은 아직 수행하지 않았습니다. 데모 데이터 자동 삭제, 다중 서버 요청 제한, 토큰 즉시 폐기는 후속 과제입니다.
