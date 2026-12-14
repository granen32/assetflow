# 포트폴리오 완성 계획

## feature/feupdate 운영 승격 완료 (2026-12-11)
- 원격 PR #1(feature/feupdate→dev), #2(dev→staging)와 통과 CI를 확인한 뒤 #3(staging→prod)을 생성하고 필수 검사 성공 후 병합했다. prod=530e473, 세 원격 브랜치 FE/BE 소스 트리 동일 확인.
- prod CI 48725241388 success, Vercel FRUKA7LjcQw1W17AZ4ZqzWT5h7HC Production Ready, Render dep-dcdp46t9fdbs73aebqkg live. 공개 API smoke PASS 및 BE/FE health200. 상세는 docs/feupdate-release.md.
- dev/staging 별도 서버·DB는 미구성으로, 해당 두 환경은 브랜치 반영·CI 완료이며 별도 사이트 배포는 아니다. 마스터·기존 사용자 데이터는 보존하고 검증용 데이터만 추가했다. 이번 배포 기록은 로컬 문서로 남겼으며 별도 문서 커밋은 하지 않았다.

## 브랜치 전략 구성 (2026-12-11)
- 운영 연결 완료: 사용자 Render 재로그인 후 네이티브 Chrome으로 Render 서비스 Branch와 Vercel Production Branch를 `prod`로 저장했다. Vercel은 새로고침 후 `Every commit pushed to the prod branch`와 입력값 prod를 확인했고, Render는 API 재조회 branch=prod/autoDeploy=no를 확인했다. BE 직접 및 FE 프록시 `/api/v1/health` 모두 HTTP 200. 아래 접근 실패 기록은 이전 시도다. 이번에는 브랜치 설정만 변경했으며 새 배포를 수동 실행하지 않았다. dev/staging 별도 서버·DB는 여전히 미생성이다.
- 운영 연결 후속 재시도: 사용자 추가 승인 후에도 Vercel 프로젝트 ID/team 조회는 404, 네이티브 브라우저는 pipe unavailable이다. Render 재조회는 branch=main, autoDeploy=no다. 실제 운영 브랜치 전환은 수행하지 못했으며 인증된 대시보드 접근 복구가 필요하다. 별도 FE 리팩터링 변경은 보존했다.
- 요청: `prod` 운영, `staging` 운영 후보 검증, `dev` 개발 통합. 기존 `main`은 이력 보존.
- 구현: PR 승격 정책 검사와 회귀 테스트, CI 읽기 권한·중복 실행 취소, Render YAML의 prod 지정, 격리 API 없을 때 Preview 생략 및 운영 API 연결 거절, `docs/branch-strategy.md`.
- 완료: b5b409e를 dev/staging/prod에 원격 생성했다. 기본 브랜치 dev, 세 브랜치 모두 관리자 포함 PR과 branch-policy/backend/frontend 필수 검사, 최신 base 요구, force push·삭제 금지를 GitHub API 재조회로 확인했다. main은 fc20ad3 보존.
- 검증: 정책 테스트 3개, FE typecheck/lint/build 통과. Preview 빌드 생략 조건 3개와 설정의 격리 검증 4개 통과. 소스 공개 검사156개 탐지0. 원격 CI dev 48716049991, prod 48716050300, staging 48716050705 모두 success. BE 소스 변경이 없어 로컬 BE 테스트는 반복하지 않았다.
- 장애: Vercel 연결 도구는 기존 프로젝트를 ID·team 지정해도 404, 로컬 CLI 인증 없음. Render 도구에는 기존 서비스 브랜치 변경 기능이 없고 네이티브 브라우저 연결도 불가. 실제 서비스 연결 전환은 아직 완료되지 않았다.
- 다음: 원격 브랜치 생성·보호 확인, CI 확인. 연결 도구 복구 후 Vercel Production Branch와 Render Branch를 prod로 변경하고 재조회한다. dev/staging API·DB는 미생성, 운영 DB 연결 테스트는 금지한다.

## 운영 마스터 생성 완료 (2026-12-11)
- 사용자 명시 요청으로 운영 DB에 `master@assetflow.local`(id=10, ADMIN)을 생성했다. 공개 로그인·현재 회원·관리자 오류 API 모두 200 확인. 아래 생성 대기 기록은 이 결과로 대체한다. 비밀 값은 문서에 저장하지 않는다.

## 비밀번호·게시판 배포 (2026-12-11 재개)
- fc20ad3을 main에 push, CI 48680297301 전체 success. Vercel FE success, Render dep-dcdk53ek1f9s738t10gg live. 운영 V4→V7 데이터 건수 보존 후 공개 게시판 CRUD·권한·이력·비밀번호 변경·기존 기기 차단 검증 통과. 배포 구현 목표는 완료했으며 운영 마스터 생성은 별도 사용자 답변 대기다.
- 사용자 설계 확인 후 V7, 비밀번호 변경·세션 버전, 게시판 CRUD·소프트 삭제·작성자/관리자 이력, FE를 구현했다. 사용자 커밋 864707f·2b28690에 주요 구현/CI가 포함돼 있다.
- 로그인-비밀번호 변경 경합 회귀 보완과 UTC KST 집계 오류 수정을 마쳤다. 2026-12-11 UTC 전체 42개 테스트·JAR, FE 검사 통과. 계약·설계 문서를 최신화했고 CI를 통과시켜 Render/Vercel 배포를 준비한다. .env.example 사용자 변경은 별도로 보존한다.
- 로컬 HTTP 회원→계좌→게시판 CRUD/권한/이력→비밀번호 변경/기존 기기 차단 통과. 전체 테스트·UTC 재검증 결과와 배포 상태는 community-plan.md 참고.

## 오류 분석 어드민 (2026-12-09)
- 계정 생성 요청 완료: 로컬 Docker PostgreSQL V4→V6 적용, master@assetflow.local(id=4, ADMIN) 1개 생성. 기존 회원·계좌·거래 건수 보존, BCrypt 검증, 실제 로그인/세션 복원 200 확인. 생성 작업 후 Gradle 보고서 파일 충돌이 있었으나 별도 psql 조회로 commit과 V6를 재확인했다. 현재 8080 BE는 구버전이라 role 응답 없음·어드민 403이며 최신 코드로 한 번 재시작이 필요하다. 비밀번호는 문서에 저장하지 않았다. 운영 DB 변경 없음.
- 최종 등급 변경: V6로 members.role(USER/ADMIN)을 추가했다. 기존 회원은 USER로 보존하고 관리자 API는 매번 DB를 확인한다. ID 허용 목록·메모리 마스터 ID를 제거했다. 일회성 초기화는 ADMIN을 DB에 저장하므로 이후 일반 BE 실행·로그인으로 유지된다. FE Member DTO와 관리자 메뉴도 role 기반으로 전환했다. BE 36개, FE typecheck/lint/build 통과. 실제 로컬/운영 DB 계정 변경은 아직 하지 않았다.
- 그래프 추가: 일별 추이·발생 구분 도넛·상태별 클릭 막대를 구현했다. API daily 집계는 목록 페이지와 독립적이며 같은 기간·상태·발생 구분을 적용한다. KST 경계·0건·전체 집계 검증 포함 BE 35개 통과. 로그인은 기존 메인 로그인에서 마스터 이메일과 서버 실행 시 지정한 비밀번호를 사용한다.
- 추가 요청: 환경변수 기반 단일 마스터 초기화·재사용, 기존 비밀번호 불일치/데모 승격 거절, 비밀번호 숨김 입력 BE 실행 스크립트를 구현했다. 실제 DB 계정 생성은 사용자가 비밀번호를 입력한 실행 시 수행되며 아직 하지 않았다.
- 사용자가 오류 대시보드 설계를 확인한 후 FE/BE 구현을 진행했다. `diagnostics` 모듈·V5·`/admin/errors`·API 클라이언트·계약·설정 예시를 추가했다.
- 마스터 추가 후 BE 전체 34개, FE typecheck/lint/build, 임시 H2 서버를 이용한 Next 프록시 HTTP 통합 검증 통과. 기존 회원 생성→계좌 생성→조회와 상태 코드 재현·집계·일반 회원 차단을 확인했다. 마스터는 별도 통합 테스트에서 자동 생성→실제 로그인→관리자 조회를 검증했다.
- Chrome 접근성 트리의 미인증 화면은 확인했다. 브라우저 보호 화면/좌표 입력 불가로 관리자 화면·모달·사이드바·모바일·키보드의 최종 육안 확인은 남았다. 수동 화면 테스트를 통과로 표시하지 않았다.
- 기존 수정 문서는 보존했다. 운영 DB 변경·외부 배포는 하지 않았다. 상세 근거와 사용 설정은 `error-dashboard-verification.md`에 기록했다.

## 현재 목표 (2026-12-03)

**공개 배포·README 최신화·기본 보안 검증 완료 (2026-12-03).** 서비스는 https://assetflow-portfolio.vercel.app 이다. 사용자의 무료 배포와 추가 보안 질문·README 변경 요청을 처리했다. 아래 중단 시점 기록은 이전 상태다.

### 현재 작업 상태

- 로컬 이력 동기화 완료(2026-12-03): 사용자 진행 요청 후 로컬 a50719b(8bea5cc 포함)의 전체 이력 bundle, index/config, binary patch, 작업 파일116개를 Git에서 제외된 `.local-tools/git-reconcile/`에 백업하고 검증했다. GitHub main이7c5a6d7인 것을 재확인한 뒤 fetch와 mixed reset으로 로컬 main/index만 맞췄다. 작업 파일116개의 바이트 일치를 확인했으며 원격 push·force push는 하지 않았다. 로컬/원격 ahead·behind는0/0이고, 프로젝트 범위의 커밋 이메일은 확인된 GitHub noreply로 설정했다. 아래의 이력 분기 주의 문구는 이 동기화 이전 기록이다.
- 동기화 후 현재 파일116개·이력 고유 파일202개 공개 검사 탐지0, Git 연결 무결성·diff 공백 검사 통과. 앱 변경 없이 이력과 문서만 정리했으므로 빌드·서비스 검증은 반복하지 않았다. 완료 기록4개 문서만 미커밋 상태이며 로컬에서 일반 커밋으로 후속 작업할 수 있다.
- Render Blueprint exs-dc8gljbrjlhs73f9ttag, My Workspace, 무료 Singapore 서비스 srv-dc8gmd6i0phs73cksm80(assetflow-api-glzs). DB 설정 형식 오류를 세 환경변수 병합 수정으로 해결했고 dep-dc8groec6qcc73f09n7g가 live다. BE 코드는 f6e1dbc, Blueprint 자동 동기화·BE 자동 배포는 off다. Neon DB에 V1~V4 적용과 인증서·호스트 검증 직접 JDBC 연결을 확인했다. 비밀 값은 파일·로그에 남기지 않았다.
- Vercel은 연결 도구의404가 계속돼 대시보드로 Git 연결·API_ORIGIN(운영/미리보기)·f6e1dbc 운영 배포를 완료했다. dpl_xLxXs47wr61GFLgcjkX78XxhGuFp가 Ready이며 무료 주소 assetflow-portfolio.vercel.app을 설정했다. 이전 임시 주소는307 연결로 보존했다. Chrome 화면 조작도 다시 정상 동작했다.
- 외부 FE/BE health200·UP, 공개 브라우저 데모·조회, 별도 가상 계정의 인증/CSRF/소유권/거래 저장·수정·멱등성·이체 등33항목과 공개 JS7개 키 표식 탐지를 통과했다. 쿠키는 HttpOnly/Secure/SameSite Strict다. 탈취된 쿠키의 로그아웃 후 재사용이 만료까지 가능한 한계는 실제로 확인했고 README에 명시했다. 외부 백업 복원·전체 침투·부하 검증은 하지 않았다.
- README·배포·아키텍처·결정·이력·검증 문서의 오래된 로컬 전용 문구를 갱신했다. FE 화면의 개발 환경 표기를 포트폴리오 문구로 바꾸고 기본 보안 헤더를 추가했다. typecheck/lint/production build 통과. API 계약과 Java 코드는 변경하지 않았다.
- 최종 공개 FE/README 커밋은7c5a6d72a82b5fae62b6ac99380bc862c3840099다. GitHub Verify 실행47053973146 success, Vercel assetflow-portfolio 배포 상태success를 확인했다. 공개 X-Frame-Options DENY/nosniff/CSP frame-ancestors·base-uri·object-src/참조자·기능 정책/HSTS 응답을 확인했다. 최종 JS7개 키 표식 탐지0, npm audit 전체0건이다.
- 최종 브라우저에서 공개 문구·로그인 복원과 가상 지출1.25 저장을 확인했다. 새로고침 후 거래/총자산4837498.25/저축1199998.75가 유지됐고 console error/warn은 없었다. API/계정 검증은 별도 가상 데이터로 수행했으며 실제 은행 연동이나 실제 금전 이동은 없다.
- 최종 결과를 기록한 이후 로컬 PLAN/verification만 추가 갱신했다. 배포 소스와 공개 README는7c5a6d7이다. 마지막 확인에서 로컬에8bea5cc(부모 d2f42d0) 커밋이 생긴 것을 발견했고 그대로 보존했다. 이 작업에서는 원본 reset이나 index 초기화를 하지 않았다. 원본116개 파일과 배포본을 대조해 앱/README는 동일하고 PLAN/verification만 최종 기록 차이임을 확인했다. 로컬과 원격 이력은 다르므로 원본에서 임의 pull/force push하지 않고 후속 작업 전에 보존 계획을 세워 대조한다.
- 남은 범위: 탈취 JWT 즉시 폐기·스크립트 nonce CSP·데모 자동 정리·외부 백업 복원·부하/침투시험. 현재 적용됐다고 주장하지 않는다. 기본 보안 검증이 전체 무결성이나 키 유출 부재의 보증은 아니다.

### 중단 시점의 최신 상태

- 사용자가 GitHub main 교체를 승인했다. 원격이 d2f42d090d55bf459b298183f976858e8d399c53인 것을 확인한 뒤, 별도 후보 저장소에서 force-with-lease로 c5c9580ac4ae3744be940fabc2975fa32c487cba를 반영했다. 원격 API로 같은 SHA를 확인했다. 원본 작업 폴더의 HEAD는 d2f42d0으로 유지했고 원본 index를 초기화하거나 사용자 변경사항을 되돌리지 않았다.
- 후속 일반 커밋 f6e1dbc3a0f57101b4c326fac19869faa0a0357b를 push했다. Render의 JWT_SECRET을 generateValue: true로 바꾸고 배포 안내를 맞췄다. 원본과 후보의 render.yaml, docs/deployment.md를 같은 내용으로 수정했으며 원본 index에는 손대지 않았다. 후보에서 공개 파일116개 탐지0·diff 공백 검사 통과 후 커밋했다. 앱 Java/TS 코드는 변경하지 않아 앱 검사를 반복하지 않았다.
- GitHub Verify 실행47042955565는 c5c9580에 대해 in_progress인 것을 확인했다. f6e1dbc의 CI 결과는 아직 확인하지 않았다. push 성공을 CI 성공이나 배포 성공으로 간주하지 않는다.
- 실제 push·후속 커밋은 `.local-tools/history-review/2026-12-03T05-20-12-958Z/candidate/`에서 수행했다. 원본 폴더는 아직 이전 이력과 staged 변경을 유지하므로 재개 시 원본에서 바로 pull/reset/push하지 않는다. 백업 bundle·patch·스냅샷과 승인 대상 검토본은 보존돼 있다.
- Render My Workspace 선택·연결과 기존 서비스0 확인까지 완료했다. Blueprint 생성·검토·적용, 백엔드 서비스 생성은 아직 하지 않았다. render.yaml의 현재 구조와 비밀 값 처리 방식은 최신 공식 문서와 대조했다. CLI는 미설치다.
- Neon Free DB는 준비 상태이며 schema migration·앱 연결은 아직 없다. 연결 문자열·비밀번호를 조회하지 않았고 JWT 서명키도 직접 생성하거나 기록하지 않았다.
- Vercel assetflow-portfolio 빈 프로젝트와 FE 빌드 설정은 준비돼 있다. Git 연결·API_ORIGIN·실제 앱 배포는 아직 없다. 연결 도구 조회404·Chrome 확장 업데이트 안내가 남아 있다. 기존 singglestack은 변경하지 않았다.
- 재개 후: 사용자 중단 해제 확인 → 원격 f6e1dbc 및 실제 CI 결과 확인 → My Workspace의 무료 Render Blueprint 계획 생성·검토와 도구가 요구하는 적용 승인 → Neon 비밀 연결 설정·migration → Vercel 접근 문제 해결 및 Git/API_ORIGIN 연결 → 공개 HTTPS 정상·오류 흐름과 백업/복구 검증. 이미 승인·완료한 Git 이력 교체 승인을 다시 요청하지 않는다.

사용자 요청에 따라 백엔드 직접 타이핑 학습에서 자동 구현으로 전환한다. 실제 은행·결제 연동은 제외한다. 아래 이전 기록은 당시 검증의 이력이다.

1. 거래 등록·수정·이체·잔액·월별 요약: 소유권, 소수 2자리, 잔액 부족, 동시 요청, 중복 요청 검증.
2. FE 거래·요약 API 연동과 독립 가상 계정·샘플 데이터를 제공하는 데모 구현.
3. 컨테이너, 환경변수, 상태 확인, CI, 배포·백업·복구 안내와 README 정리.
4. 로컬 검증 후 GitHub 대상과 배포 계정·예산 확인. 외부 업로드·유료 리소스 생성은 아직 수행하지 않는다.

정책: 금액은 문자열, KRW 소수 2자리, 초기 잔액+거래 합산. 모든 쓰기는 계좌 ID 오름차순 잠금. 수정 버전 검사, 이체 수정은 계좌 고정·금액/일시/메모만. requestId와 내용 해시·최초 응답을 저장하며 다른 내용으로 재사용하면 409. 기존 migration은 유지하고 V4부터 추가한다.

현재: 거래·FE·요약·데모 구현, H2 23개/실제 PostgreSQL 거래8개, FE 검사·금액2개, 컨테이너·브라우저 핵심 흐름 검증 완료. 문서·Dockerfile·CI 준비. 취약점 수정 lockfile로 컨테이너 최종 재빌드·교체 완료.

남은 외부 단계: 사용자는 기존 granen32/assetflow 유지·이력 검토 우선·완전 무료를 선택했다. Vercel Hobby + Render Free + Neon Free를 후보로 정리했고 render.yaml과 frontend/vercel.json을 준비했다. docs/git-history-review.md에 이력 처리안을 정리했다. 계정 연결 후 시험 배포, HTTPS 쿠키·백업/복구·실제 공개 URL 검증이 필요하다. 이력 재작성·force push·외부 배포는 아직 수행하지 않는다.

### 외부 준비 진행 (2026-12-03 후속)
- 검토용 복제본에서만 과거 개인 경로/참고 링크와 backend/bin27개를 제거했다. GitHub Settings/Emails에서 실제 noreply 주소를 확인해 후속 검토본의 작성자/커미터에 적용했다. 현재 파일116개·이력191개 검사 탐지0, 스냅샷 SHA256 일치, 원본 HEAD/index/status 보존을 확인했다. 이 기록을 포함한 최종 후보는 다시 생성해 확인한다.
- Neon 연결 및 Granen 조직 Free 플랜 확인 후 Singapore/PG16의 assetflow-portfolio 프로젝트를 생성했다. 기본 production 브랜치, assetflow DB, 0.25CU, 테이블0 상태를 확인했다. 무료 계정에서 휴면 시간 수정이 거절되어 기본 설정을 사용했다. 자격증명은 공개 파일에 저장하지 않았다.
- Render My Workspace 사용을 사용자가 확인했다. 명시적인 workspaceId로 서비스 목록을 읽었고 기존 서비스0을 확인했다. 서비스는 아직 만들지 않았다.
- Vercel 연결과 granen32's projects 팀의 Hobby 플랜을 확인했다. singglestack은 이 팀 안의 프로젝트이며 별도 GitHub 저장소 granen32/singglestack에 연결돼 있다. 사용자는 singglestack을 유지하고 AssetFlow용 프로젝트를 별도로 만드는 것을 선택했다. GitHub 조직 이전은 수행하지 않았다.
- Vercel 도구의 새 프로젝트 생성은403으로 거절됐고 설치된 CLI는 없었다. Vercel 화면에서 빈 프로젝트를 생성했다. assetflow 이름이 이미 사용 중이라 assetflow-portfolio로 저장했다. 프로젝트 ID는 비공개 배포 상태 파일에 기록했다. Next.js, Root Directory=frontend, npm ci, npm run build, Node22.x를 저장하고 새로고침 후 확인했다. Git 연결·API_ORIGIN·실제 앱 배포는 아직 없다.
- 연결 도구에서 새 Vercel 프로젝트 ID를 조회하면404인 반면 화면에서는 생성·설정 저장을 확인했다. 권한/조회 범위의 차이는 미해결이다. 마지막 화면 정리 시 Chrome 확장 업데이트 안내가 나와 이후 브라우저 조작은 중단했다. 반복 생성·재인증으로 해결됐다고 가정하지 않는다.
- Neon 연결 후 기존 assetflow-portfolio 프로젝트(Singapore/PG16/0.25CU)와 assetflow DB의 테이블0 상태를 다시 확인했다. 중복 프로젝트·스키마·자격증명 파일은 만들지 않았다. 현재 공개 파일 검사116개에서 탐지0, staged/unstaged diff 공백 검사 통과.
- 다음: 최종 후보 갱신·검사 → 원격 main 교체 범위와 Render My Workspace 선택 확인 → 명시적 동의 후 GitHub 반영 → CI 확인 → 무료 BE/DB·FE 연결과 공개 URL 검증. 유료 업그레이드·삭제·force push는 아직 수행하지 않았다.

### 인계 상태 (2026-12-03)

- 승인 요청한 최종 후보: c5c9580ac4ae3744be940fabc2975fa32c487cba, `.local-tools/history-review/2026-12-03T05-20-12-958Z/candidate/`. 원본13개를 정리하고 현재 기능 스냅샷1개를 추가한14개 커밋이다. report.json에 현재116개·이력191개 탐지0, 스냅샷 일치, 원본 HEAD/index/status 보존을 기록했다. 후보 fsck --strict 통과, push URL 비활성 상태다.
- GitHub main은 d2f42d090d55bf459b298183f976858e8d399c53으로 읽기 재확인했다. 원격이 이 SHA에서 바뀌지 않았을 때만 후보로 교체하는 force-with-lease 승인을 사용자에게 요청했고 아직 답변 전이다. 승인 전에는 push하지 않는다.
- 후보를 고정한 뒤 이 PLAN에 Render 선택 답변과 인계 상태만 반영했다. 앱 코드는 바꾸지 않았으며 승인 대상 후보는 변경하지 않았다. 비공개 배포 상태 파일에도 후보/리소스 ID를 기록했다.
- Git 승인 후 바로 할 일: 원격 SHA 재확인 → 후보에서만 지정한 main 반영 → 실제 CI 결과 확인 → My Workspace의 무료 BE 배포 계획 준비 → Neon 연결·migration → Vercel Git/API_ORIGIN 연결 → 공개 HTTPS 핵심 흐름 확인. Render 배포 계획을 생성했다면 도구가 요구하는 검토·적용 승인을 따른다.
- 접근 장애: Vercel 새 프로젝트는 화면에서 확인되지만 연결 도구 조회는404다. CLI는 미설치이며 Chrome 확장은 업데이트 안내를 반환했다. 인증 갱신이 해결한다고 가정하거나 같은 요청을 반복하지 않는다. 공개 배포와 백업/복구 검증은 미완료다.

## 공개용 정리 (2026-11-09)

현재 파일의 개인 PC 경로·개인 라이브러리 링크를 제거했다. 환경변수/개인 키/로그/DB/산출물 제외 규칙을 보완하고 backend/bin 27개를 로컬 보존한 채 Git 추적에서 제외했다. 공개 검사 명령과 이력 검사 명령은 `docs/public-release.md`에 있다.

사용자가 원격 저장소를 삭제·재생성한다. 이 작업에서는 커밋·푸시·로컬 Git 이력 초기화를 하지 않는다. 로컬 과거 이력과 커밋 이메일은 남아 있으므로 새 원격에 기존 main을 그대로 push하면 안 된다. 다음 업로드 전 깨끗한 로컬 이력 생성과 GitHub 본인 noreply 주소 설정을 별도로 확정해야 한다.

목표: 마스터 문서에 따라 로그인·JWT를 거래 기능보다 먼저 구현한다. 사용자 선택: 로그인·JWT 우선.

- [x] Spring Security, BCrypt 비밀번호 해시, JWT 서명·만료 검증
- [x] Flyway V2로 members.password_hash 추가. 기존 데이터 보존, 비밀번호 없는 회원 로그인 거절
- [x] 회원가입/로그인/로그아웃/현재 회원/CSRF API
- [x] 계좌 API의 memberId 입력 제거, JWT 주체로 소유권 검사
- [x] FE 회원가입·로그인·세션 복원·로그아웃, API 클라이언트 변경
- [x] 인증·CSRF·타인 계좌 접근 차단 테스트, FE 검증
- [x] API 계약·실행 안내·검증 결과 갱신

설계: JWT는 HttpOnly/SameSite=Strict 쿠키에 저장한다. 변경 요청은 CSRF 토큰을 함께 보낸다. JWT 만료는 30분이며 이번 범위에 refresh token은 없다. 로그아웃은 쿠키를 삭제하며 이미 유출된 JWT를 서버에서 즉시 폐기하는 기능은 후속 범위다. 기존 memberId 기반 공개 조회·생성 경로는 제거한다.

검증: BE 테스트 10개 통과(인증 통합 6개 포함), FE typecheck/lint/build 통과. 이후 사용자 요청으로 JDK 21을 사용자 공용 `.jdks/corretto-21.0.13_0`에 설치하고 사용자 JAVA_HOME/PATH를 등록했다. 기존 환경변수는 `.local-tools/java-env-backup.json`에 백업했다. Gradle 8.14.3 Wrapper를 생성했고 SHA256을 고정했다. 한글 경로의 인코딩은 gradle.properties의 COMPAT 설정으로 OS 기본값을 사용한다.

남은 검증: PostgreSQL 실DB 및 브라우저 FE↔BE 통합. 이전 검증 시 Docker가 없어 PostgreSQL을 실행하지 못했다. 이번 요청에서 Wrapper는 추가했으며 JAR 패키징은 수행하지 않았다. 다음에는 README의 환경변수를 설정하고 PostgreSQL을 준비한 뒤 가입 → 계좌 생성 → 로그아웃 → 다른 회원 접근 차단을 브라우저로 확인한다.

거래·카테고리·월별 통계는 이번 범위에 포함하지 않는다. 인증 구현 파일은 `backend/src/main/java/com/assetflow/auth/`, V2 migration, 회원·계좌 DTO/Controller/Service, `frontend/src/app/page.tsx`, `frontend/src/lib/api.ts` 및 관련 문서다.

## 닉네임 수정 — BE 학습 / FE 선구현

- FE: 프로필 수정 모달, CSRF API 함수, 개발용 `/dev/profile` 미리보기 구현.
- BE: 사용자 코드 보존. 개념 → 과제 → 사용자 구현 → 리뷰 순서.
- 완료: MemberService.update에 사용자가 쓰기 트랜잭션 적용.
- 다음 과제: MemberTest에 null, 80자, 81자 입력 테스트를 직접 작성한다.
- 이후: 테스트 전체 트랜잭션 없이 서비스 호출 후 별도 트랜잭션에서 재조회해 저장을 확인한다. 이메일·비밀번호 해시 불변, 본인 수정·미인증·CSRF 누락을 검증한다.
- 남은 검증: PostgreSQL 저장·재조회 및 브라우저 수정 후 새로고침 유지. 거래 설계는 후속 확정.
