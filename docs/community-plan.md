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
- 2026-12-11 원격 main=2b28690 확인. Render 기존 live=f6e1dbc, 자동 배포 off. 수정 커밋을 push한 뒤 CI의 H2·PostgreSQL 원장·PostgreSQL 게시판·FE 결과를 확인하고 배포를 준비한다. 아직 새 BE 배포를 시작하지 않았다.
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
