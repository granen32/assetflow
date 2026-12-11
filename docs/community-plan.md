# 비밀번호 변경·내부 게시판·배포 (2026-12-10)

## 설계 확인 범위
- 비밀번호: 현재 비밀번호 확인, 새 비밀번호 12자 이상·UTF-8 72바이트 이하, 동일 비밀번호 거절. 회원 auth_version 증가로 기존 JWT를 무효화하고 재로그인한다. 기존 회원·자산 데이터는 보존한다.
- 게시판: 로그인 회원에게 목록·상세·작성 제공. 작성자 또는 DB ADMIN만 수정·삭제 가능. 제목 120자, 본문 10000자, 일반 텍스트로 표시한다.
- 삭제는 소프트 삭제이며 일반 목록·상세에서는 숨긴다. 수정 충돌은 버전으로 검사한다. 작성·수정·삭제의 시각, 작업자, 제목·본문 스냅샷을 변경 이력으로 저장한다. 이력은 작성자·관리자만 확인한다.
- V7: members.auth_version 기본 0, board_posts와 board_post_history 추가. 기존 테이블 데이터 삭제·비밀번호 변경 없음.
- API 계약과 FE를 함께 수정하고 정상·오류·CSRF·타인 수정·이력·동시 수정·기존 세션 무효화를 검증한다.
- 검증 후 현재 Git·공개 검사 확인, 필요한 커밋·push, Render BE와 Vercel FE 배포, 공개 서비스 정상·예외 흐름 확인. 유료 리소스 추가 없음.

## 상태
- 사용자의 설계 확인 후 V7·게시판·세션 무효화를 구현했다. API 계약 v0.4와 아키텍처 문서를 갱신했다.
- 기존 사용자 변경: .env.example, frontend/next-env.d.ts 보존.
- 로컬 BE 42개 테스트와 bootJar를 UTC 환경에서 통과했다(2026-12-11). FE typecheck/lint/build 통과. Next 프록시를 통한 회원·계좌·게시판 CRUD·권한·삭제 이력·비밀번호·다른 기기 차단 HTTP 검증도 통과했다.
- 기존 CI(2b28690)는 KST 날짜 경계 집계 테스트가 UTC에서 실패했다. DB/JVM 시간대와 무관한 epoch day 집계로 수정하고 같은 테스트를 유지했다. CI에는 별도 PostgreSQL 게시판 DB 검증을 추가했다.
- 배포 커밋 fc20ad36608cd25d7f5e9a76861b618a784695fa을 원격 main에 반영했다. GitHub Verify 48680297301에서 H2 전체·PostgreSQL 원장·별도 PostgreSQL 게시판·FE가 모두 통과했다. Vercel assetflow-portfolio 배포 DuQNfn82pZBz8eX2CwtRPcNBcTTk도 success다.
- Render BE dep-dcdk53ek1f9s738t10gg가 fc20ad3으로 live(2026-12-11T00:27:41Z)임을 확인했다. 자동 배포 설정과 무료 플랜은 유지했다. Vercel FE도 같은 커밋으로 success다.
- 운영 DB 배포 전 확인: PostgreSQL 16 assetflow, Flyway V4, 회원7·계좌14·거래19건. master@assetflow.local은 운영에 없으며 계정 생성 여부는 별도로 확인 중이다. 로컬 계정·비밀번호를 자동 복제하지 않는다.
- 운영 DB V7 적용 직후 회원7·계좌14·거래19건 그대로 유지됨을 확인했다. 이후 공개 FE→Next 프록시→BE→PostgreSQL에서 별도 검증용 계정 2개·가상 계좌 1개로 HTTP 검증을 통과했다. 검증 후 회원9·계좌15·거래19, 삭제 글1·이력3건이며 기존 거래 수는 유지됐다.
- 공개 검증: 가입 role 입력으로 ADMIN 승격 불가, 계좌 생성·조회, CSRF 누락403, 게시글 작성/조회/수정/삭제, 타인 수정·이력403, 버전 충돌409, 삭제 상세404·본인 삭제 이력만 노출, 현재 비밀번호 오류400, 비밀번호 변경204, 다른 기기401, 이전 비밀번호401·새 비밀번호 로그인200, 게시판 HTML200. 운영 관리자 권한은 별도 계정을 만들지 않아 CI/로컬 검증 결과와 구분한다.
- 배포 준비·반영 완료. 운영 마스터 신규 생성은 사용자 답변 대기이며 배포 완료와 별개다. 실제 화면의 모달·포커스·모바일 육안 검증은 도구 입력 충돌로 미완료다. 쿠키·비밀번호·서명키는 보고서에 남기지 않았다.
- 브라우저 도구의 입력 충돌·창 위치 변경 오류로 최종 육안 확인은 완료하지 못했다. 실제 HTTP 흐름과 렌더링 빌드를 검증했다. 로컬 Docker 데몬 미실행으로 실제 PostgreSQL 검증은 CI에서 진행한다.
- Render의 기존 My Workspace/assetflow-api-glzs 무료 서비스와 main 연결 확인. Vercel 연결 도구에는 대상 프로젝트가 없어 Git 연동 배포 상태와 실제 공개 URL을 대조해야 한다.

## 예정 API
| 메서드 | 경로 | 동작 |
|---|---|---|
| PATCH | /api/v1/auth/password | {currentPassword,newPassword}, 성공 204·인증 쿠키 만료 |
| GET | /api/v1/board/posts?page=0 | 최근순 목록, 20개 페이지·본문 제외 |
| POST | /api/v1/board/posts | {title,body}, 작성자 JWT, 성공 201 |
| GET | /api/v1/board/posts/{id} | 본문·버전·수정 권한 포함 |
| PATCH | /api/v1/board/posts/{id} | {title,body,version}, 충돌 409 |
| DELETE | /api/v1/board/posts/{id}?version=0 | 소프트 삭제, 성공 204 |
| GET | /api/v1/board/posts/{id}/history | 작성자·관리자만 최신순 이력 페이지 조회 |

비밀번호·게시판의 변경 요청은 기존 CSRF 규칙을 적용한다. 없는/삭제 글 404, 타인 수정·이력 조회 403, 미인증 401. 게시글 원문은 HTML로 실행하지 않는다. 배포 시 V7 이전 JWT의 버전은 0으로 취급해 기존 회원 로그인을 보존하고, 비밀번호 변경 후 증가한 버전과 맞지 않는 모든 JWT를 거절한다.
# 운영 마스터 후속 확인 (2026-12-11)

- 사용자 명시 요청으로 운영 `master@assetflow.local`(id=10, ADMIN) 생성 완료. DB 재조회와 공개 로그인·현재 회원·관리자 오류 API 200을 확인했다. 아래 운영 계정 미생성·답변 대기 기록은 이 결과로 대체한다. 비밀번호는 문서에 남기지 않는다.
