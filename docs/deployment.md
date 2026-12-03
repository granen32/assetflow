# 배포·운영 안내

2026-12-03 Vercel Hobby·Render Free·Neon Free로 실제 앱을 배포했다. 프런트는 https://assetflow-portfolio.vercel.app, 백엔드는 https://assetflow-api-glzs.onrender.com 이다. 두 경로의 /api/v1/health가 HTTP 200과 UP을 반환하는 것을 확인했다. 유료 플랜·도메인은 사용하지 않았다.

## 현재 선택: 기존 GitHub 유지 · 완전 무료

사용자 선택에 따라 현재 외부 배포 구성은 **Vercel Hobby(FE) + Render Free(BE) + Neon Free(PostgreSQL)**다. 유료 플랜·카드 결제·유료 리소스 생성은 수행하지 않는다. 아래 Railway 구성은 이전 제안의 참고이며 현재 배포 대상이 아니다.

| 서비스 | 무료 구성 | 설정 |
|---|---|---|
| FE | Vercel Hobby | assetflow-portfolio, granen32/assetflow 연결, frontend 루트, Node22.x, API_ORIGIN=Render HTTPS 주소 |
| BE | Render Free | assetflow-api-glzs, Singapore, Docker, /api/v1/health, 자동 배포 off |
| DB | Neon Free | assetflow DB, PostgreSQL16, Flyway V1~V4 적용, 직접 연결과 TLS verify-full |

1. 먼저 [Git 이력 검토](git-history-review.md)를 마친다. 이번 배포에는 사용자 승인 후 정리한 이력을 반영했다. 원본 로컬 이력·index·작업 파일은 보존했다.
2. 준비된 Neon Free assetflow-portfolio 프로젝트의 JDBC URL·사용자·비밀번호를 Render의 비밀 환경변수로 설정한다. 실제 값은 Git·FE 변수에 넣지 않는다.
3. Render의 DB_URL/DB_USERNAME/DB_PASSWORD를 비밀 환경변수로 설정한다. Blueprint의 JWT_SECRET은 Render가 자동 생성하며 값을 복사하거나 저장소에 기록하지 않는다. DB_POOL_SIZE=3, SERVER_ADDRESS=0.0.0.0, AUTH_COOKIE_SECURE=true를 사용한다.
4. BE의 공개 HTTPS 주소가 확정되면 Vercel의 API_ORIGIN에 그 주소를 지정하고 FE를 빌드한다. 브라우저 요청은 계속 FE의 /api로 보내므로 CORS·교차 사이트 쿠키를 추가할 필요가 없다.
5. 제공되는 vercel.app/onrender.com 주소를 사용하고 유료 도메인은 구매하지 않는다. 플랜 선택 화면에서 Free/Hobby인지 확인하고 유료 업그레이드·추가 사용량 결제는 하지 않는다.

Vercel의 기존 singglestack 프로젝트는 별도 저장소에 연결돼 있으므로 수정하지 않았다. [AssetFlow 빌드 설정](https://vercel.com/granen32s-projects/assetflow-portfolio/settings/build-and-deployment)과 Git/API_ORIGIN 연결은 대시보드에서 완료했다. 운영·미리보기 환경은 Render를 사용하고 개발 환경은 로컬 기본값을 유지한다. Render는 사용자가 선택한 My Workspace에 Blueprint 계획을 검토·승인한 뒤 적용했다. Blueprint 자동 동기화와 BE 자동 배포는 꺼져 있으므로 BE 변경 시 수동 배포가 필요하다.

Spring/Flyway가 함께 사용하는 DB_URL은 직접 연결용 `jdbc:postgresql://<direct-host>/assetflow?sslmode=verify-full&sslfactory=org.postgresql.ssl.DefaultJavaSSLFactory` 형식이다. 사용자·비밀번호는 별도 비밀 환경변수다. `postgresql://` 연결 문자열을 DB_URL에 그대로 넣으면 Spring이 시작되지 않는다. 이번 최초 실행의 해당 설정 오류는 세 DB 변수만 병합 수정해 해결했으며 JWT 등 다른 환경변수는 유지했다. 환경변수 수정으로 시작된 배포가 있으면 중복으로 재배포하지 않는다.

현재 공개 구성의 데이터 보안 범위와 JWT 로그아웃 한계는 [README](../README.md#보안-적용-범위), 실제 결과는 [검증 기록](verification.md)을 확인한다. DB 백업 복원 훈련과 본격 부하·침투시험은 미실행이다.

무료 제한(2026-12-03 공식 문서 확인): Vercel Hobby는 개인·비상업용이며 Render Free는 15분 미사용 시 중지된다. Neon Free는 현재 프로젝트당100 CU-hour/월·1GB 저장공간(계정 합계20GB)·외부 전송5GB를 제공하며 유휴 시 중지된다. 할당량·약관은 계정 생성 시 다시 확인한다. Render 재기동 때문에 첫 API 응답이 늦거나 실패할 수 있고 Vercel 외부 프록시의120초 제한을 넘으면 재시도가 필요하다. 24시간 즉시 응답을 보장하는 구성은 아니다. 무료를 유지하려고 인위적인 주기 호출로 휴면을 우회하지 않는다.

근거: [Vercel Hobby](https://vercel.com/docs/plans/hobby), [Render Free](https://render.com/docs/free), [Neon Free](https://neon.com/docs/introduction/plans), [Vercel 프록시 제한](https://vercel.com/docs/limits#proxied-request-timeout).

## 1. 먼저 로컬에서 검증

README의 FE/BE 검사와 실DB 테스트를 실행합니다. 기존 회원·계좌 DB에서 통합 테스트를 실행하지 않습니다.

```powershell
# 기존 로컬 compose PostgreSQL 안에 별도 테스트 DB 생성(처음 한 번)
docker compose exec -T postgres createdb -U assetflow assetflow_test
# backend/ 새 터미널에서
$env:TEST_DB_URL = 'jdbc:postgresql://localhost:5432/assetflow_test'
$env:TEST_DB_USERNAME = 'assetflow'
$env:TEST_DB_PASSWORD = 'local_only_password'
.\gradlew.bat test --tests com.assetflow.transaction.LedgerIntegrationTest --rerun-tasks --no-daemon
```

LedgerIntegrationTest는 테스트 DB의 데이터를 매 테스트마다 정리합니다. URL이 H2 또는 assetflow_test DB인지 검사합니다. 실DB 테스트 후 TEST_DB_* 환경변수는 해당 터미널을 닫아 해제합니다.

## 2. 컨테이너로 실행

루트 PowerShell에 JWT_SECRET(48바이트 이상 무작위 값), DB_PASSWORD(별도 강한 무작위 비밀번호)를 설정합니다. 값은 파일·로그·채팅에 붙이지 않습니다.

```powershell
docker compose -f compose.portfolio.yaml up --build -d
# DB와 API 시작이 끝난 뒤
Invoke-RestMethod http://localhost:3000/api/v1/health
```

기존 compose.yaml과 분리된 portfolio_data 볼륨을 사용합니다. 로컬 HTTP용 AUTH_COOKIE_SECURE=false는 공개 HTTPS에서 반드시 true로 바꿉니다. FE 포트가 사용 중이면 WEB_PORT를 다른 포트로 설정합니다. 컨테이너를 내려도 DB 볼륨은 보존하며 `down -v`를 사용하지 않습니다.

같은 DB 볼륨을 다시 사용할 때 DB_PASSWORD를 새 값으로 생성하지 않습니다. 초기 DB 자격증명은 그대로 유지해야 합니다. 현재 실행 중인 검증 환경은 프로젝트 이름 assetflow-portfolio, 포트13000을 사용합니다. 기존 컨테이너를 재시작할 때는 `docker start assetflow-portfolio-postgres-1 assetflow-portfolio-api-1 assetflow-portfolio-web-1`로 저장된 환경변수를 유지할 수 있습니다.

## 3. 권장 Railway 구성

동일 프로젝트·환경 안에 PostgreSQL, backend, frontend 세 서비스를 만듭니다. 리전은 가깝고 공통으로 지원되는 곳을 선택합니다. 먼저 시험 환경을 만들고 외부 사용 전 기능을 확인합니다.

| 서비스 | 빌드 루트 | 설정 |
|---|---|---|
| PostgreSQL | 제공 템플릿 | 영구 볼륨과 백업 설정. 외부 TCP 노출 없이 내부 연결 |
| backend | backend | Dockerfile, 상태 확인 /api/v1/health |
| frontend | frontend | Dockerfile, 공개 HTTPS 도메인. 상태 확인 /api/v1/health |

backend 환경변수:
- SPRING_PROFILES_ACTIVE=prod
- DB_URL=jdbc:postgresql://내부DB호스트:포트/DB명 (postgres:// URL을 그대로 쓰지 않음)
- DB_USERNAME, DB_PASSWORD: DB 서비스 값을 참조
- `JWT_SECRET` — 운영 환경에 고정한 강한 무작위 키. 재배포마다 새로 만들지 않음
- AUTH_COOKIE_SECURE=true, DEMO_ENABLED=true, AUTH_RATE_LIMIT=20
- SERVER_ADDRESS=:: (내부 IPv6/IPv4 이중 스택), PORT는 플랫폼 제공값

frontend **빌드 변수** API_ORIGIN=http://백엔드내부호스트:백엔드PORT 를 지정합니다. Next.js rewrites는 빌드 시 고정되므로 변경하면 FE를 다시 빌드합니다. 쿠키와 CSRF 토큰은 같은 공개 FE 출처에서 주고받으며 JWT_SECRET/DB 자격증명은 FE 변수에 넣지 않습니다.

상태 확인이 성공하기 전 트래픽을 전환하지 않습니다. 단순 자동 배포부터 시작하더라도 main 보호와 CI 필수 검사 후 병합을 권장합니다. 실제 환경에서 세션 복원, Set-Cookie Secure/HttpOnly/SameSite, CSRF 누락 거절, 타인 계좌 404를 확인합니다.

## 4. GitHub에 올리기 전

`docs/public-release.md`의 현재 파일·Git 이력 검사를 실행합니다. 과거 이력의 개인정보 탐지가 남았다면 검토 후 처리합니다. 기존 이력을 임의로 reset/force push하지 않습니다. 새 원격 주소·공개 여부·커밋 이메일을 정한 뒤 push합니다.

GitHub Actions CI는 H2 전체 검사, PostgreSQL 거래 검사, JAR 패키징, FE 타입/lint/금액 테스트/빌드를 실행하도록 구성했습니다. 설정 파일 존재와 GitHub에서 실제 통과한 결과는 다릅니다.

## 5. 배포 후 체험 확인

1. 로그아웃 상태에서 상태 확인 UP과 대시보드를 확인합니다.
2. 데모 체험 → 샘플 계좌·거래·월별 요약을 확인합니다.
3. 회원가입 → 계좌 생성 → 수입·지출 → 잔액 변화를 확인합니다.
4. 두 계좌 이체·이체 수정 후 총자산이 동일한지 확인합니다.
5. 잔액 부족·오래된 버전·같은 요청 재전송·타인 계좌를 검증합니다.
6. 새로고침·로그아웃·다시 로그인 후 데이터를 확인합니다.

## 6. 백업·복구·비용

- PostgreSQL 영구 볼륨과 정기 백업을 활성화합니다. 플랫폼 내부 백업만 믿지 말고 별도 보관할 pg_dump와 복원 시험도 준비합니다.
- 자격증명을 명령줄 인자·저장소에 쓰지 말고 환경변수로 전달합니다. 백업은 Git에 추가하지 않습니다.
- 복원은 별도 DB에서 먼저 확인하고, 운영 전환은 사용자 승인 후 수행합니다.
- 코드 장애는 이전 정상 배포로 되돌립니다. DB migration은 적용 후 수정하지 않고 새 버전으로 정정합니다. 코드 롤백이 새 스키마와 호환되는지 확인합니다.
- 데모 계정·거래·요청 기록은 자동 삭제하지 않습니다. 가상 데이터 보관 기간·사용량을 확인하고 정리 정책을 별도로 정합니다.
- 로그인 제한은 프로세스 메모리/원격 IP 기준입니다. 다중 인스턴스 또는 공유 프록시 환경에서는 엣지/공유 저장소 기반 제한으로 보완합니다.
- 호스팅 최소 요금은 총액 보장이 아닙니다. 빌드·메모리·DB 볼륨·백업·네트워크 사용량 알림과 예산을 설정합니다.

참고: [Railway 내부 네트워크](https://docs.railway.com/networking/private-networking/how-it-works), [백업과 복원](https://railway.com/guides/postgres-backups-restores), [요금 구조](https://docs.railway.com/pricing/understanding-your-bill).
