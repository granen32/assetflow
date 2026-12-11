# 로컬 검증 기록

## 비밀번호·게시판 배포 검증 (2026-12-11)

- 소스 fc20ad36608cd25d7f5e9a76861b618a784695fa: UTC 환경 전체 42개 테스트·bootJar 통과. 로그인 검증 후 비밀번호가 바뀌는 경합을 회귀 테스트로 차단하고, KST 집계는 epoch day로 계산해 UTC CI 실패를 해결했다.
- GitHub Verify 48680297301 success: H2 전체, PostgreSQL 원장, 별도 assetflow_board_test의 게시판·권한, FE typecheck/lint/test:money/build 모두 통과.
- Vercel assetflow-portfolio DuQNfn82pZBz8eX2CwtRPcNBcTTk success, Render dep-dcdk53ek1f9s738t10gg live. 둘 다 fc20ad3 소스를 확인했다.
- Neon production V4→V7 후 회원7·계좌14·거래19건 유지. 공개 주소에서 검증용 회원 2명과 가상 계좌1개를 추가해 계좌 흐름·게시판 CRUD/이력/권한/409·CSRF403·비밀번호 변경/다른 기기401/새 비밀번호 로그인200을 확인했다. 검증 후 회원9·계좌15·거래19, 검증 글은 소프트 삭제돼 이력3건만 보관한다.
- 운영 마스터 계정은 아직 생성하지 않았다. 관리자 수정·삭제와 권한 회수는 CI·로컬에서 검증했고 공개 HTTP 검증의 작성자/타인 권한과 구분한다. 화면 육안 확인은 브라우저 입력 충돌·창 위치 변경 오류로 미완료다.
- 공개 파일 검사152개 탐지0, diff 공백 검사 통과. 완전한 침투시험·부하 시험은 하지 않았다. 상세 API와 작업 상태는 api-contract.md와 community-plan.md 참고.

## 로컬 Git 이력 동기화 (2026-12-03)

- 동기화 전 로컬 main은a50719b였고8bea5cc를 포함했다. 실제 GitHub main은7c5a6d7이었다. 앱 코드·README·배포 설정은 동일했고 PLAN/verification의 최종 기록만 차이가 있었다.
- Git에서 제외된 `.local-tools/git-reconcile/`에 전체 이력 bundle, 원본 index/config, staged·unstaged binary patch, 작업 파일116개를 백업했다. bundle verify와 스냅샷 SHA256 일치, 준비 단계의 원본 index 불변을 확인했다.
- fetch 후 원격 SHA를 다시 확인하고 mixed reset으로 로컬 main과 index를 원격에 맞췄다. 작업 파일116개가 바이트 단위로 보존됐고 HEAD와 origin/main은7c5a6d7, ahead/behind는0/0이었다. 기존 로컬 커밋은 bundle에 보관했으며 원격 push는 하지 않았다. 프로젝트 범위의 새 커밋 이메일만 확인된 GitHub noreply로 설정했다.
- 앱 코드·의존성 변경이 없어 앱 테스트를 반복하지 않았다. 이 동기화 및 완료 기록은 로컬 작업이며 배포된 서비스의 코드를 바꾸지 않는다.
- 동기화 후 현재 공개 대상116개와 정리된 이력의 고유 파일202개 검사에서 탐지0이었다(Wrapper 바이너리1개는 내용 검사 제외). Git 연결 무결성 검사와 diff 공백 검사도 통과했다. 완료 기록을 갱신한 문서4개만 미커밋 상태로 남겼다.

## 공개 배포·보안 검증 (2026-12-03)

- 원격 f6e1dbc의 GitHub Verify 실행47043354371이 success인 것을 확인했다. Render My Workspace의 계획을 생성하고 사용자가 무료 Singapore web1개 계획을 승인한 뒤 적용했다. JWT_SECRET은 Render 자동 생성이며 DB 자격증명은 출력·파일 저장 없이 전달했다.
- Render 서비스 assetflow-api-glzs의 초기 시작은 DB_URL이 jdbc: 형식이 아니어서 실패했다. DB_URL/DB_USERNAME/DB_PASSWORD만 병합 갱신해 해결했다. 설정 갱신이 새 배포를 시작한 것을 확인해 중복 트리거하지 않았다. dep-dc8groec6qcc73f09n7g는 live이며 Flyway V1~V4와 PostgreSQL16 연결을 확인했다. API 로그에서 JVM 시작에 약138초가 걸렸다.
- Vercel 연결 도구는 팀 재승인 후에도 새 프로젝트 조회404였다. 실제 대시보드에서 동일한 팀 ID를 확인하고 assetflow-portfolio의 Git 연결·API_ORIGIN(Production/Preview)·f6e1dbc 운영 배포를 완료했다. 배포 ID dpl_xLxXs47wr61GFLgcjkX78XxhGuFp, Ready, 빌드43초였다. 공개 주소 assetflow-portfolio.vercel.app을 설정하고 처음 생성한 임시 주소는307로 연결했다.
- 백엔드 직접 /api/v1/health와 공개 FE 프록시 /api/v1/health 모두 실제 HTTP200, {status:UP}을 확인했다. 브라우저에서 데모 로그인·계좌·월별 요약·거래 목록을 확인했다. 첫 목록 오류 표시는 새로고침 후 정상 응답했다. 공개 거래의 더 넓은 검증은 별도 가상 계정으로 수행했다.
- 공개 HTTPS API 점검33항목 통과: 쿠키 HttpOnly/Secure/SameSite Strict/host scope/30분, 응답 비밀 필드 제외, 미인증·서명 위조·alg none 차단, CSRF 누락·오류 차단, 별도 데모 격리·타인 조회/수정404, 거래 등록·수정·재조회·멱등 응답·잔액 부족409·이체 후 합계 보존, 잘못된 입력의 내부 오류 비노출, 외부 Origin CORS 비허용, .env/.git/config/설정 경로 차단, 로그아웃 쿠키 삭제를 확인했다.
- HTML·공개 브라우저 JS7개에서 JWT_SECRET/DB_PASSWORD/PostgreSQL URI/개인 키 표식 탐지0. 이 검사는 모든 키 유출의 부재나 완전한 침투시험을 증명하지 않는다. 검증용 방문자·가상 거래는 별도 데모 데이터로 DB에 남았다. 쿠키·토큰 값은 출력하거나 파일에 저장하지 않았다.
- 확인한 한계: 로그아웃 전 복사한 로그인 쿠키를 재전송하면 여전히200이다. 서버 즉시 폐기 없이 30분 만료에 의존한다. 최초 FE 응답에는 CSP와 X-Frame-Options가 없었다. 기본 보안 헤더와 공개 화면의 개발 환경 표시를 수정했으며 후속 FE 검사·배포 결과를 별도로 확인한다. nonce 스크립트 CSP·부하·침투시험·외부 DB 복원 훈련은 미실행이다.
- 후속 FE 변경의 typecheck/lint/production build는 로컬에서 통과했다. 프레임 차단·MIME 추측 차단·참조자/기능 정책·base/object 제한 헤더와 화면 문구만 변경했으며 Java/API/의존성은 바꾸지 않았다. 후속 운영 배포 후 공개 응답 헤더를 확인한다.
- 후속7c5a6d7을 일반 커밋으로 반영했고 GitHub Verify47053973146 success와 Vercel assetflow-portfolio 배포success를 확인했다. 공개 응답에서 X-Frame-Options DENY, X-Content-Type-Options nosniff, CSP frame-ancestors 'none'/base-uri 'self'/object-src 'none', Referrer-Policy, Permissions-Policy, HSTS를 확인했다. 새 HTML/JS7개에서도 비밀 표식 탐지0, FE 프록시 health UP이었다. 한 번의 네트워크 시간 초과 후 요청별 진행을 구분해 재검사했고 통과했다.
- npm audit --json 전체 취약점0(직접/간접·개발 의존성 포함). 공개 브라우저에서 개발용 문구 제거, 로그인 복원, 가상 지출1.25 저장 후 새로고침 유지와 총자산4837498.25·저축1199998.75를 확인했다. console error/warn은0이었다. 이 최종 결과 메모는 로컬 문서에 추가한 기록이며 배포된 앱/README 소스는7c5a6d7이다.
- 마무리 시 로컬 HEAD가8bea5cc로 변경돼 있음을 발견해 읽기 대조만 수행했다. 로컬116개 공개 대상 파일과 배포 후보7c5a6d7 사이에는 PLAN/verification의 최종 기록만 차이가 있고, 앱 코드·README·배포 설정은 동일했다. 새 로컬 커밋을 재작성·삭제하거나 원본을 reset하지 않았다. Git 이력의 분기는 후속 로컬 동기화 과제로 남는다.

## Vercel Hobby 준비·공개용 작성자 확인 (2026-12-03 후속)

- 연결된 Vercel 팀은 granen32's projects, 플랜은 Hobby다. singglestack은 별도 granen32/singglestack 저장소의 프로젝트임을 확인했다. 사용자는 이 프로젝트를 유지하고 AssetFlow용 프로젝트를 별도로 생성하는 것을 선택했다.
- Vercel 도구의 생성 요청은403, CLI는 미설치였다. 인증된 Vercel 화면에서 빈 프로젝트를 만들고 assetflow-portfolio로 이름을 저장했다. Next.js, frontend 루트, npm ci, npm run build, Node22.x를 저장하고 새로고침 후 확인했다. 기본 Basic 빌드 머신·동시 유료 빌드 비활성·Hobby를 확인했다. Git 연결·API_ORIGIN·실제 앱 배포는 아직 없다.
- 도구에서 새 프로젝트를 조회하면404인 반면 화면에서는 생성·저장을 확인했다. 접근 범위 차이는 미해결이다. 마지막 탭 정리 요청은 Chrome 확장 업데이트 안내로 수행되지 않았다. 기존 singglestack과 이미 존재하는 assetflow 프로젝트는 수정하지 않았다.
- GitHub Settings/Emails의 실제 noreply 주소를 읽기 확인했다. 개인정보·인증 설정과 원본 Git config는 변경하지 않았다. 검토용 복제본에만 주소를 적용한 뒤 현재116개·이력191개 공개 검사 탐지0, 스냅샷 일치, 원본 HEAD/index/status 보존을 확인했다. 최종 기록을 포함한 후보는 별도로 갱신한다.
- 이 단계는 배포 메타데이터와 문서 변경이며 앱 코드는 바꾸지 않았다. 기존 앱 검사 결과를 그대로 기록하고, 공개 HTTPS·외부 DB 연결·CI 성공은 아직 확인하지 않았다.

## Git 정리 검토본·Neon Free 준비 (2026-12-03 후속)
- 기존 저장소는 public, main 보호·ruleset 없음, 태그0, 원격 HEAD가 로컬 d2f42d0과 일치하는 것을 GitHub 연결로 읽기 확인했다.
- 원본 브랜치/태그 bundle verify, index/working tree patch와 파일 스냅샷을 Git 제외 디렉터리에 보관했다.
- 별도 복제본에서 과거 문서3개를 정리하고 backend/bin27개를 제거했다. 현재 스냅샷116개 SHA256 일치, 원본 HEAD/index/status 불변, 후보 working tree clean, git fsck --strict 통과. 앱 코드 변경은 없어 앱 테스트를 반복하지 않았다.
- 후보 현재 파일 검사 탐지0. 후보 이력 검사는 noreply 외 이메일14개가 남아 아직 실패 상태다. 사용자가 제공할 noreply 주소를 기다리며 실제 원격과 원본 이력은 바꾸지 않았다.
- Neon Granen 조직의 Free 플랜을 확인하고 Singapore/PG16 assetflow-portfolio 프로젝트를 생성했다. production 기본 브랜치 ready, compute0.25CU, assetflow DB 읽기 조회 테이블0을 확인했다. schema migration과 앱 연결은 아직 하지 않았다. 연결 문자열·비밀번호는 조회하거나 공개 문서에 저장하지 않았다.
- Render 인증 연결은 확인했으나 workspace 선택 답변 전이라 서비스 생성은 미실행이다. Vercel 계정 연결·무료 리소스 배포도 미완료다.

## 포트폴리오 기능 완성·운영 준비 (2026-12-03)

- 거래 등록·수정·이체·이체 수정·페이지 목록·현재 잔액·월별 요약, FE 연동과 방문자별 데모 계정 생성 구현.
- 로그인 쿠키가 있는 요청에서 Resource Server의 기본 CSRF 예외가 적용되는 문제를 실패 테스트로 확인하고, 모든 변경 요청에 CSRF를 요구하도록 보완했다. 누락·불일치 요청을 검사한다.
- `gradlew test bootJar --no-daemon`: H2 전체 23개 테스트 통과. 기존 14개, 인증 요청 제한 1개, 거래 통합 8개. JAR 생성 통과.
- 별도 PostgreSQL assetflow_test에서 거래 통합 8개 통과. 등록·수정·버전 충돌·중복 요청·소유권·잔액 부족·이체 rollback·동시 출금·반대 방향 동시 이체·데모 격리·HTTP/CSRF/페이지 계약을 검증했다. 실제 서비스 DB는 테스트 초기화 대상으로 사용하지 않았다.
- FE typecheck(incremental false), lint, 금액 테스트 2개 통과. 소수 합산과 큰 수를 Number로 바꾸지 않는지 검증했다. standalone 빌드는 샌드박스의 복사 권한 오류 후 허용된 환경에서 통과했다.
- 브라우저 localhost:13000에서 독립 데모 시작, 지출 1500.50 등록, 2000000.00 수정 거절, 2000.75 수정 성공, 이체 10000.25 등록 및 20000.50 수정, 새로고침 후 유지 확인. 이체 전후 총자산 4835498.75와 월별 수입·지출 집계가 유지됐다. 모바일 기본 뷰와 데스크톱1366 뷰를 확인했고 데스크톱 문서 폭1351로 가로 넘침은 없었다. 브라우저 console error는 없었다.
- 별도 assetflow-portfolio Docker 프로젝트의 FE→BE→PostgreSQL 상태 확인 UP. 로컬 체험 URL은 http://localhost:13000 이며 데이터는 별도 portfolio_data 볼륨에 남는다.
- 최종 소스와 보안 수정 lockfile로 두 Docker 이미지를 재빌드·교체했다. 설치 audit 0건, FE production 빌드 통과. 교체 후 PostgreSQL에서 이전 브라우저 검증 이체 행의 보존을 확인했다. 새 데모 생성 후 브라우저 새로고침에서 로그인 복원·샘플 데이터 조회도 확인했다.
- 실제 FE 프록시 HTTP로 새 회원 생성 → 초기 잔액 0.00 계좌 생성 → 계좌 목록 조회 → 수입 12.50 등록 → 계좌 잔액 12.50 재조회 및 health UP 확인. 검증 스크립트에서 CSRF 재사용으로403이 나온 요청은 매 변경 전 재발급하는 FE와 동일한 흐름으로 고친 뒤 통과했다. 가상 검증 회원·계좌·거래는 별도 포트폴리오 DB에 남는다.
- npm 개발 의존성 audit 8건 발견 후 major 강제 변경 없이 호환 범위에서 수정했다. 수정 명령의 최종 audit는 0건. 직접 의존성 추가 없이 package-lock을 갱신했다.
- 공개 현재 파일 검사 탐지0, diff 공백 검사 통과. 과거 Git 이력 검사는 개인 경로·라이브러리 링크·산출물·noreply 외 이메일을 탐지해 실패했다. 이력 재작성·commit·push·외부 배포·유료 리소스 생성은 수행하지 않았다.
- CI 설정은 추가했으나 GitHub에서 실행한 결과는 아니다. HTTPS 공개 도메인, 외부 백업·복원, 새 배포 계정의 쿠키 전달은 외부 배포 단계에서 검증해야 한다.
- 사용자는 기존 granen32/assetflow 유지·이력 검토 우선·완전 무료를 선택했다. 유료 Railway 후보 대신 Vercel Hobby + Render Free + Neon Free를 문서화하고 무료 plan 명시 render.yaml과 frontend/vercel.json을 추가했다. 실제 외부 계정 연결·리소스 생성은 미실행이다.

## 거래 테이블 누락으로 인한 bootRun 실패 수정 (2026-11-25)

- 재현: Java 21 실행과 PostgreSQL 연결은 성공했으나 `Schema-validation: missing table [financial_transactions]`로 종료됐다.
- 사용자 승인 후 V3 Flyway migration을 추가했다. 기존 Entity와 V1/V2는 수정하지 않았고 `ddl-auto=validate`를 유지했다.
- 최초 `test`는 기존 main 컴파일 산출물 참조 오류로 실패했다. `./gradlew.bat clean test --console=plain`으로 재빌드한 결과 종료 코드 0, 테스트 14개 통과(실패·오류 0).
- 실제 PostgreSQL에서 Flyway V3 성공, 테이블 생성 및 Hibernate 검증 통과를 확인했다. 적용 전후 회원 3건·계좌 0건으로 유지됐다.
- `Started AssetFlowApplication`, 포트 8080 기동과 `GET /api/v1/auth/csrf` HTTP 200을 확인했다. 기동 검증에는 실행 프로세스에만 임시 JWT_SECRET을 설정했다. 재실행 시 README의 키 설정 절차가 필요하다.
- 거래 API·브라우저 흐름은 이번 검증 범위에 포함하지 않았다.

## 닉네임 수정 실DB 재검증 (2026-11-10)

- 사용자 백엔드 재기동 후 localhost:3000의 FE 프록시를 통해 CSRF 발급 → 테스트 회원 가입 → 닉네임 PATCH → GET /auth/me 재조회 성공.
- 앞뒤 공백을 넣은 닉네임이 AfterCheck로 정리되었으며 수정 응답과 별도 재조회 응답이 일치했다.
- PostgreSQL 직접 SELECT에서도 테스트 회원 ID 3의 nickname=AfterCheck를 확인했다. 테스트 회원은 DB에 남아 있다.
- 재기동 전 실행에서는 DB에 이전 값이 남았지만 재기동 후 저장을 확인했다. 이전 서버가 사용한 코드 버전은 확정하지 않았다.
- 브라우저 연결 도구가 없어 모달 조작·브라우저 새로고침은 미검증이며 API 재조회 검증과 구분한다.

## 최신: 백엔드 학습 주석·해설 (2026-11-09)

- Java 소스·테스트 23개 파일에 책임·설계 이유·검증 범위에 관한 한국어 주석을 보강했다. `docs/backend-walkthrough.md`에 읽기 순서와 요청 흐름을 정리했다.
- 수정 전 Java 파일 24개를 기준으로 문자열·문자 리터럴을 보존하고 주석·공백을 제외해 비교했다. 주석 외 차이는 0개다. 메서드·조건·입출력·보안 설정은 변경하지 않았다.
- 공개용 현재 파일 검사와 Git diff 공백 검사는 통과했다. 이 비교는 Java 컴파일·런타임 테스트를 대신한 결과라고 주장하지 않는다.
- 주석·문서만 변경했으므로 빌드·테스트는 다시 실행하지 않았다. 커밋·푸시도 수행하지 않았다.

## 최신: 공개용 소스 정리 (2026-11-09)

- 환경변수 변형 파일·개인 키·로그·DB 파일·산출물 제외 규칙을 추가했다. `.env.example`은 유지한다.
- 개인 PC 경로와 개인 라이브러리 파일 링크를 공개 문서에서 제거했다. backend/bin 27개는 Git 추적만 해제했으며 실제 파일은 보존했다.
- `node scripts/check-public.mjs`: 현재 파일 64개, 바이너리 내용 제외 1개, 탐지 0, 종료 코드 0.
- 임시 검사 입력으로 개인 경로와 고정 JWT 키가 검출되는 것을 확인했다. 임시 파일은 제거했다.
- `node scripts/check-public.mjs --history`: 기존 이력에서 개인 경로 8건, 개인 링크 1건, 산출물 27건, noreply가 아닌 커밋 이메일 3건을 검출하여 종료 코드 1. 남은 이력이 있음을 올바르게 보고한 결과이며 해결 완료가 아니다.
- ignore 적용과 diff 공백 검사를 확인했다. 애플리케이션 로직은 변경하지 않아 FE/BE 빌드·테스트는 다시 실행하지 않았다.
- 커밋·푸시·로컬 Git 이력 초기화는 수행하지 않았다. 사용자의 원격 저장소 재생성 이후에도 로컬 기존 이력을 그대로 올리지 않도록 별도 처리가 필요하다. 안내는 `docs/public-release.md`에 있다.

## 최신: 사용자 공용 Java / Wrapper 설정 (2026-11-09)

- 사용자 요청으로 검증된 JDK 21을 사용자 공용 JDK 폴더에 복사하고 사용자 JAVA_HOME/PATH에 등록했다. 기존 환경변수는 Git에서 제외한 `.local-tools/java-env-backup.json`에 백업했다. 시스템 범위 환경변수와 기존 Java 설치는 변경하지 않았다.
- 영구 환경변수를 새 프로세스 환경에 적용해 `java -version`이 Java 21인 것을 확인했다. PATH의 기존 Oracle Java 21도 유지되며 Wrapper는 JAVA_HOME의 Corretto 21을 사용한다.
- Gradle 8.14.3 Wrapper 4개 파일을 생성하고 배포 SHA256을 고정했다. 최초 Wrapper 다운로드도 완료했다.
- `backend/gradle.properties`에 `-Dfile.encoding=COMPAT`을 설정했다. OS 기본 인코딩을 사용해 한글 사용자 경로의 worker 로드 오류를 방지한다. 소스 컴파일은 UTF-8을 유지한다.
- `backend/`에서 `.\gradlew.bat test --no-daemon` 실행: **BUILD SUCCESSFUL**, 4개 task 실제 실행. 인코딩 추가 옵션 없이 테스트 10개 통과.
- 실행 안내를 README에 반영했다. 새 터미널에서 `.\gradlew.bat bootRun`을 사용한다. JWT_SECRET과 DB 실행은 별도 준비 사항이다. 이번 작업에서 애플리케이션 서버는 기동하지 않았다.

## 최신: 로그인·JWT 구현 검증 (2026-11-09)

사용자 선택: 거래 구현보다 로그인·JWT 우선. 마스터 문서는 프로젝트 루트에 반영했다.

| 항목 | 결과 | 근거 |
|---|---|---|
| JDK 21 / Gradle 8.14.3 | 준비 완료 | 공식 배포 ZIP을 `.local-tools/`에 다운로드, SHA256 대조 후 해제. 시스템 PATH는 변경하지 않음 |
| BE 컴파일·테스트 | 통과 | Java 21 + Gradle 8.14.3, `BUILD SUCCESSFUL`, 테스트 10개, 실패/오류/스킵 0 |
| 인증 통합 테스트 | 6개 통과 | 실제 Spring Security 필터 + MockMvc + JPA + Flyway V1/V2 + H2 PostgreSQL 모드 |
| FE typecheck | 통과 | 종료 코드 0 |
| FE lint | 통과 | 종료 코드 0, 규칙 비활성화 없음 |
| FE build | 통과 | Next.js 프로덕션 빌드, 종료 코드 0 |
| Wrapper 생성 / 실행 JAR 패키징 | 미실행 | 추가 명령이 승인되지 않아 실행하지 않음 |
| PostgreSQL 실DB | 미검증 | Docker 실행 환경 없음. H2 검증과 구분 |
| 브라우저 FE↔BE 통합 | 미검증 | 이번 검증은 BE MockMvc 통합 테스트와 FE 정적 검사/빌드까지 |

인증 통합 테스트는 다음을 확인했다.

- 회원가입, BCrypt 해시 저장·검증, 응답에 비밀번호/해시 미포함, HttpOnly/SameSite 쿠키, 현재 회원 복원
- 로그인 성공, 잘못된 비밀번호·없는 회원·비밀번호 없는 기존 회원의 401 응답
- 중복 이메일 409, 짧은 비밀번호 및 UTF-8 72바이트 초과 비밀번호 400
- 가입/로그인/로그아웃/계좌 변경 요청의 CSRF 누락 403, 미로그인 조회 401
- 가입 → 초기 잔액 0 계좌 생성 → 목록 조회 → 이름 변경, JWT 회원 ID 사용
- 다른 회원 ID를 query/body에 보내도 타인 계좌 목록·상세·수정 접근 불가
- 변조·만료 JWT 거절, 만료 쿠키 상태에서 재로그인 가능, 로그아웃 쿠키 삭제

BE 실행 명령 (`backend/`, JAVA_HOME은 프로젝트 `.local-tools/jdk/jdk21.0.13_0`):

```powershell
& '../.local-tools/gradle/gradle-8.14.3/bin/gradle.bat' test --no-daemon '-Dorg.gradle.jvmargs=-Dfile.encoding=MS949'
```

초기 Gradle 실행은 샌드박스 native DLL 접근 실패, 다음 실행은 한글 경로의 worker classpath 인코딩 불일치로 실패했다. 권한을 허용한 실행에서 Gradle daemon 인코딩을 Windows native.encoding(MS949)에 맞추자 통과했다. JavaCompile은 UTF-8을 명시했다. 테스트를 제외하거나 완화하지 않았다.

테스트 상세는 `backend/build/reports/tests/test/index.html`, XML 집계는 `backend/build/test-results/test/TEST-*.xml`에 있다. 출력은 현재 PC의 생성 산출물이다.

JWT_SECRET은 최소 32바이트 환경변수다. 실제 운영 키는 저장하지 않았다. 로그아웃은 쿠키 삭제이며 서버 측 토큰 즉시 폐기/refresh/로그인 시도 제한은 후속 범위다. 기존 회원·계좌는 보존하며 비밀번호 없는 회원의 로그인은 거절한다. 외부 배포 검증은 수행하지 않았다.

## 이전: 인증 구현 전 스캐폴딩 검증

검증일: 2026-11-09 (한국 시간)

공유 인계 문서의 P0 검증과 거래 관리 설계 제안을 현재 로컬 파일 기준으로 수행한다.

## 환경

- 프로젝트 루트에 `.git`이 없어 `git status --short` 실패. 기존 파일을 삭제하거나 초기화하지 않았다.
- Node.js v24.14.1, npm 11.11.0 확인.
- Java는 PATH에 없다. 사용자 `.jdks`에서 OpenJDK 26.0.1을 발견했지만 프로젝트가 요구하는 Java 21은 확인하지 못했다.
- Gradle은 PATH에 없고 프로젝트의 Gradle Wrapper도 없다. 사용자 캐시에 Gradle 9.7.1/9.8.1이 있으나 프로젝트용 빌드 환경으로 검증되지 않았다.
- Docker 명령을 찾을 수 없다.

## 실행 결과

| 검증 | 결과 | 근거 |
|---|---|---|
| `gradle test` (backend) | 실행 불가 | Gradle 명령 없음. Java 컴파일·테스트 미검증 |
| `docker compose up -d` | 실행 불가 | Docker 명령 없음. PostgreSQL 연결 미검증 |
| `npm install` (frontend) | 통과 | 네트워크 권한으로 재실행, 종료 코드 0. package-lock.json 생성 |
| `npm run typecheck` | 통과 | 수정 후 종료 코드 0 |
| `npm run lint` | 통과 | Effect 관련 오류 2건 수정 후 종료 코드 0 |
| `npm run build` | 통과 | Next.js 16.4.5, 컴파일·타입 검사·정적 페이지 생성 완료, 종료 코드 0 |
| `npm run start -- --hostname 127.0.0.1 --port 3000` | 기동 확인 | Ready 출력 확인. 브라우저 접속은 시간 초과, 화면 검증 미완료 |
| 회원 생성 → 계좌 등록 → 조회·합계 | 미실행 | BE·DB 실행 환경 필요 |

## 다음 단계

1. JDK 21, 프로젝트와 호환되는 Gradle 및 Docker를 준비하고 BE 테스트와 DB 연결을 확인한다.
2. FE·BE를 실행해 회원 생성, 초기 잔액 0인 계좌 및 저축 계좌 생성, 목록·합계·새로고침 유지 동작을 확인한다.
3. 다른 회원 계좌 접근, 존재하지 않는 계좌, 잘못된 입력도 확인한다.

## 변경과 한계

- `page.tsx`: localStorage 회원 복원을 `useSyncExternalStore` 구독으로 변경하고 JSON 구조를 검증한다. 계좌 초기 조회는 비동기 결과에서 상태를 갱신하고, 회원 전환 후 이전 Effect 요청의 반영을 방지한다. Lint 규칙은 유지했다.
- `package-lock.json`: 설치된 FE 의존성 버전을 고정한다. 설치 출력에 moderate 취약점 8건이 보고됐으며, 상세 분석이나 자동 버전 변경은 수행하지 않았다.
- `tsconfig.json`: Next.js가 개발용 생성 타입 경로 `.next/dev/types/**/*.ts`를 추가했다.
- `next-env.d.ts`: Next.js 빌드가 생성 타입 참조를 갱신했다.
- 빌드·기동 시 홈 디렉터리의 별도 package-lock.json을 무시한다는 경고가 있다. 빌드는 통과했으며 프로젝트 밖 파일은 변경하지 않았다.
- 서버 기동은 실제 브라우저 렌더링 또는 회원·계좌 API 연동 성공의 증거가 아니다.
- 로컬 HTTP 조회는 샌드박스에서 소켓 접근 제한으로 실패했고 권한을 확장한 재시도에서도 10초 시간 초과했다. HTTP 200 응답은 확인하지 못했다. 검증용 서버는 확인 후 종료했다.

거래 기능은 [설계 초안](transaction-design.md)에 정리했다. 구현 전에 PAIR 모드의 설계 확인 절차를 따른다.

## 닉네임 수정 FE (2026-11-10)
- typecheck, lint, build 통과(종료 코드 0).
- 개발용 /dev/profile: 임시 데이터와 실패 응답·저장 중 상태 확인 경로. 프로덕션에서는 내용 미표시.
- BE 학습 코드는 변경하지 않았고 BE 테스트는 미실행.
- 실제 브라우저 화면 및 PostgreSQL 저장·재조회는 미검증.

