# AssetFlow
로그인한 사용자의 가상 계좌·수입·지출·이체를 관리하는 풀스택 포트폴리오입니다. 실제 은행·결제와 연결되지 않습니다.

## 주요 기능
- JWT HttpOnly 쿠키, BCrypt, 모든 변경 요청의 CSRF 검증
- 계좌 생성·이름 변경, 초기 잔액과 거래를 합산한 현재 잔액
- 수입·지출 등록·수정, 두 계좌 이체·동시 수정, 페이지 목록
- 잔액 부족 거절, 계좌 잠금, 버전 충돌 검사, 성공 요청의 중복 실행 방지
- 월별 수입·지출·순수입(Asia/Seoul), 이체 제외
- 방문자별 독립 가상 계정과 샘플 데이터를 만드는 데모 체험

## 구조
```text
Browser → Next.js /api proxy → Spring Boot → PostgreSQL
frontend/   Next.js App Router · TypeScript · React
backend/    Java 21 · Spring Boot 3.5 · JPA · Flyway
docs/       API 계약 · 설계 결정 · 검증 · 배포 안내
```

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
npm run build
```
실제 PostgreSQL 잠금·롤백 검증과 배포 순서는 [배포 안내](docs/deployment.md)를 참고하세요. 검사 실행과 통과 여부는 [검증 기록](docs/verification.md)에 구분해서 남깁니다. GitHub Actions 설정은 추가했으나 원격 실행 결과는 로컬 검사와 다릅니다.

외부 배포는 기존 GitHub 저장소를 유지하고 Vercel Hobby + Render Free + Neon Free의 무료 구성으로 준비합니다. 서버 휴면·할당량 제한이 있으며 현재는 로컬 컨테이너까지만 실행했습니다. 기존 Git 이력의 개인정보 탐지 항목은 [이력 검토](docs/git-history-review.md)에 정리했습니다.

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
- 외부 배포 URL과 GitHub 저장소 연결은 계정·예산·이력 검토 후 확정합니다.
