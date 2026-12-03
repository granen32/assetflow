# 포트폴리오 완성 계획

## 현재 목표 (2026-12-03)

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
- Render 연결 확인. 배포할 My Workspace를 사용자에게 선택 요청했으며 서비스는 만들지 않았다.
- Vercel 연결과 granen32's projects 팀의 Hobby 플랜을 확인했다. singglestack은 이 팀 안의 프로젝트이며 별도 GitHub 저장소 granen32/singglestack에 연결돼 있다. 사용자는 singglestack을 유지하고 AssetFlow용 프로젝트를 별도로 만드는 것을 선택했다. GitHub 조직 이전은 수행하지 않았다.
- Vercel 도구의 새 프로젝트 생성은403으로 거절됐고 설치된 CLI는 없었다. Vercel 화면에서 빈 프로젝트를 생성했다. assetflow 이름이 이미 사용 중이라 assetflow-portfolio로 저장했다. 프로젝트 ID는 비공개 배포 상태 파일에 기록했다. Next.js, Root Directory=frontend, npm ci, npm run build, Node22.x를 저장하고 새로고침 후 확인했다. Git 연결·API_ORIGIN·실제 앱 배포는 아직 없다.
- 연결 도구에서 새 Vercel 프로젝트 ID를 조회하면404인 반면 화면에서는 생성·설정 저장을 확인했다. 권한/조회 범위의 차이는 미해결이다. 마지막 화면 정리 시 Chrome 확장 업데이트 안내가 나와 이후 브라우저 조작은 중단했다. 반복 생성·재인증으로 해결됐다고 가정하지 않는다.
- Neon 연결 후 기존 assetflow-portfolio 프로젝트(Singapore/PG16/0.25CU)와 assetflow DB의 테이블0 상태를 다시 확인했다. 중복 프로젝트·스키마·자격증명 파일은 만들지 않았다. 현재 공개 파일 검사116개에서 탐지0, staged/unstaged diff 공백 검사 통과.
- 다음: 최종 후보 갱신·검사 → 원격 main 교체 범위와 Render My Workspace 선택 확인 → 명시적 동의 후 GitHub 반영 → CI 확인 → 무료 BE/DB·FE 연결과 공개 URL 검증. 유료 업그레이드·삭제·force push는 아직 수행하지 않았다.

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
