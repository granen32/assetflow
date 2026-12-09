# 기존 저장소 이력 검토

## 현재 로컬 상태 (2026-12-03 동기화 후)

사용자 진행 요청에 따라 로컬 main도 정리된 GitHub main(7c5a6d7)에 맞췄다. 동기화 전 로컬 커밋a50719b·8bea5cc와 이전 이력은 Git에서 제외된 `.local-tools/git-reconcile/`의 bundle로 보관했다. index/config·binary patch·작업 파일116개도 백업했고, mixed reset 전후 작업 파일의 바이트 일치를 확인했다. 원격 이력과 배포는 변경하지 않았다. 새 커밋에는 프로젝트 범위에서 확인된 GitHub noreply 이메일을 사용한다. 아래의 원본 HEAD/index 보존 내용은 원격 배포를 준비하던 당시의 기록이다.

사용자 선택: 기존 granen32/assetflow 저장소를 유지한다. 사용자 승인 후 원격 main이 검토한 SHA 그대로인지 확인하고 force-with-lease로 정리본 c5c9580을 반영했다. 이후 배포 설정 f6e1dbc는 일반 커밋으로 추가했다. 원본 로컬 HEAD/index/작업 파일과 비공개 백업은 보존했고 다른 브랜치·태그·공개 범위·GitHub 소유자는 변경하지 않았다. Vercel의 기존 singglestack도 유지했다.

## 검토용 복제본에서 확인한 정리 결과 (2026-12-03)

원본과 원격은 그대로 두고 Git에서 제외된 `.local-tools/history-review/` 안에서만 정리안을 만들었다. 실제 GitHub noreply 주소를 반영한 검토 결과는 `2026-12-03T05-16-05-039Z/report.json`에 보관했다. 최종 기록까지 포함한 후보는 별도로 갱신하며 그 경로는 `.local-tools/deployment-state.json`에 기록한다. 백업·후보 저장소를 공개 저장소에 올리지 않는다.

| 항목 | 확인 결과 |
|---|---|
| 원격 상태 | public, main, 원격/로컬 HEAD d2f42d090d55bf459b298183f976858e8d399c53 일치 |
| 원격 보호·태그 | main 보호 없음, ruleset 없음, 태그0. 이는 임의 force push 승인이 아님 |
| 백업 | 브랜치/태그 bundle 검증 완료, staged·unstaged binary patch, 현재 파일 스냅샷 보관 |
| 과거 문서 정리 | ASSETFLOW_PROJECT_MASTER.md, README.md, docs/verification.md의 개인 경로·개인 참고 링크 제거 |
| 과거 산출물 | backend/bin 하위27개 제거 |
| 후보 이력 | 기존13커밋의 연결·메시지·시각 유지, 정리로 해시 변경. 현재 검증 소스를 담은 스냅샷1개를 더해14커밋 |
| 코드 보존 | 현재 파일116개가 스냅샷과 바이트 단위로 동일, 후보 working tree clean |
| 원본 보존 | 준비 작업 전후 원본 HEAD·index 해시·변경 상태 동일 |
| 무결성 | 후보 git fsck --strict 통과, push URL을 DISABLED_REVIEW_ONLY로 설정 |
| 공개 검사 | 실제 noreply를 반영한 후보의 현재 파일116개·이력191개 검사에서 탐지0 |

초기 후보는 작성자 이메일을 유지했고, 후속 후보는 인증된 GitHub Settings/Emails 화면에 표시된 실제 noreply 주소를 사용해 검사를 통과했다. 원본 user.email 설정은 바꾸지 않았다. 후보 HEAD와 원본 보존 확인 결과는 각 검토 디렉터리의 report.json에서 확인한다. 이메일이나 최종 기록을 반영하면 후보 HEAD도 달라진다.

GitHub에 이미 공개된 과거 커밋은 브랜치를 정리해도 기존 복제본·캐시까지 회수되는 것은 아니다. 현재 점검은 알려진 패턴 검사이며 비밀 정보의 부재를 완전히 증명하는 것은 아니다.

## 확인한 사실

- 현재 로컬 브랜치 main, 원격 대상 granen32/assetflow.
- 현재 공개 대상 파일 검사: 탐지0.
- 정리 전 원본 이력 검사: 실패. 개인 Windows 경로, 개인 라이브러리 링크, 과거 backend/bin 산출물, GitHub noreply가 아닌 작성자/커미터 이메일을 탐지했다. 이후 정리해 승인·반영한 검토본의 파일·이력 검사는 탐지0이었다.
- 예시 대상: aab9fa4의 ASSETFLOW_PROJECT_MASTER.md와 docs/verification.md, a133754의 README.md와 backend/bin. 최근 커밋에도 이메일 규칙 탐지가 있다.
- 이메일이 noreply가 아니라는 사실만으로 비밀 값 유출을 뜻하지는 않는다. 공개해도 되는 작성자 정보인지 사용자가 결정해야 한다. 실제 이메일 값은 이 문서에 복사하지 않는다.

## 기존 저장소를 유지하는 처리안

1. 작업 트리와 staged 변경을 먼저 보존하고, 로컬 Git 전체 이력의 비공개 백업을 별도 보관한다.
2. 원격 브랜치·태그·협업자·보호 규칙과 원격에 이미 공개된 범위를 확인한다.
3. 사용자와 공개 가능한 이메일을 확정한다. 변경한다면 실제 GitHub noreply 주소를 사용하고 추측하지 않는다.
4. 별도 검토용 복제본에서만 대상 문서의 개인 경로/링크 치환, backend/bin 과거 추적 제거, 필요 시 이메일 치환안을 시험한다. 현재 작업 폴더에서 reset하지 않는다.
5. 전후 변경 요약·이력 검사·브랜치/태그 영향·앱 검증을 제시한다.
6. 기존 원격 이력을 바꿀 범위와 force-with-lease 적용을 사용자 승인 후 결정한다. 백업 refs를 공개 원격에 같이 올리지 않는다.

단순히 새 커밋에서 파일을 지워도 이전 커밋의 내용은 남는다. 반대로 개인 경로·공개 가능한 작성자 정보라면 사용자가 이력 보존을 선택할 수도 있다. 이 문서는 어느 쪽도 이미 승인된 것으로 취급하지 않는다.

## 배포 코드

포트폴리오 기능과 CI·배포 설정을 commit/push했고 f6e1dbc의 실제 GitHub Actions 성공을 확인했다. 해당 코드로 Render Free 백엔드와 Vercel 프런트를 배포했으며, 공개 HTTPS 상태와 가상 계정 기반 기능·보안 흐름을 점검했다. 비밀 환경변수와 .local-tools의 원본 백업은 공개하지 않았다.
