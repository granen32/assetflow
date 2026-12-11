# Git 브랜치와 환경 전략

2026-12-11 운영 연결 전환 완료: 실제 Vercel Production Branch와 Render 서비스 Branch를 `prod`로 저장하고 재조회했다. Render 자동 배포는 off 유지. 운영 BE 직접·FE 프록시 health 모두 200. 아래 전환 체크는 재설정 안내이며 말미의 미완료 기록은 이전 시도다. 별도 dev/staging 서버·DB 프로비저닝은 아직 수행하지 않았다.

`feature/* → dev → staging → prod` 순서로 PR을 통해 승격한다.

| 브랜치 | 목적 | 검증 / 배포 |
|---|---|---|
| `dev` | 기본 브랜치, 기능 통합 | FE/BE CI, 로컬 또는 격리된 개발 환경 |
| `staging` | 운영 후보 검증 | 전체 CI, 격리된 테스트 API 연결 후 Vercel Preview |
| `prod` | 운영 릴리스 | 전체 CI 통과 후 운영 FE/BE 배포 |
| `feature/*`, `fix/*`, `chore/*`, `docs/*` | 개별 작업 | `dev`를 기준으로 생성, `dev`에 PR |
| `hotfix/*` | 긴급 운영 수정 | `prod`에서 생성, `prod`에 PR 후 역동기화 |
| `main` | 이전 이력 보존 | 신규 개발과 승격에 사용하지 않음 |

## 일상 작업

```powershell
git switch dev
git pull --ff-only
git switch -c feature/board-search
# 구현과 검증 후 커밋
git push -u origin feature/board-search
```

GitHub에서 `feature/board-search → dev`, 기능 통합 후 `dev → staging`, 검증 완료 후 `staging → prod` PR을 연다. 장기 브랜치 간 승격은 **merge commit**을 사용해 공통 조상을 유지한다. squash는 개별 기능 PR에만 사용한다. 운영 승격 후 `prod → staging → dev`도 merge PR로 동기화한다. 브랜치를 강제로 덮어쓰지 않는다.

`branch-policy`는 승격 순서 생략과 외부 저장소의 장기 브랜치 이름 위장을 거절한다. `backend`, `frontend`와 함께 GitHub 필수 검사로 지정한다. 1인 개발이므로 다른 사람의 승인 수는 0이며, PR과 검사 통과는 요구한다. Actions 성공만으로 직접 push가 차단되는 것은 아니므로 원격 보호 설정 적용 여부를 아래 상태에서 확인한다.

## 환경 분리

- 운영: 기존 Vercel `assetflow-portfolio`, Render `assetflow-api-glzs`, Neon `assetflow`를 사용한다. 마스터 계정은 운영 DB에만 존재한다.
- `render.yaml`의 서비스 브랜치는 `prod`, 자동 배포는 기존처럼 `off`다. YAML 수정만으로 실제 서비스 설정이 변경되지는 않는다.
- Vercel Production Branch를 `prod`로 변경해야 한다. 이 설정은 `vercel.json`으로 지정할 수 없다.
- 현재 Preview의 `API_ORIGIN`이 운영 API이므로 `ASSETFLOW_PREVIEW_API_ORIGIN`을 별도 설정하기 전 Preview 빌드는 건너뛴다. Preview에서 운영 API 호스트를 지정하면 빌드도 거절한다.
- 격리된 dev/staging BE·DB는 아직 프로비저닝하지 않았다. 브랜치 생성 자체로 서버·DB가 분리되지는 않는다. 테스트 API에는 운영과 다른 DB·DB 자격증명·JWT 키를 사용하고 운영 마스터 비밀번호를 복제하지 않는다.
- CI는 임시 PostgreSQL과 H2를 사용하며 운영 DB에 접속하지 않는다.

## 운영 설정 전환 체크

1. Vercel: 프로젝트 Settings → Environments → Production의 추적 Git 브랜치를 `prod`로 설정한다.
2. Render: 기존 서비스 Settings의 Branch를 `prod`로 설정하고 자동 배포 `off`를 유지한다.
3. GitHub: 기본 브랜치 `dev`, `dev/staging/prod`에 PR 및 `branch-policy`, `backend`, `frontend` 필수 검사와 force push·삭제 방지를 적용한다.
4. 격리 API/DB 준비 후 Vercel Preview에 브랜치별 `ASSETFLOW_PREVIEW_API_ORIGIN`을 설정하고 해당 브랜치를 재배포한다.

실제 적용 결과는 `docs/PLAN.md`의 최신 브랜치 구성 기록을 기준으로 한다.

2026-12-11 적용: `dev`, `staging`, `prod` 원격 생성 완료(b5b409e), 기본 브랜치 `dev`. 세 브랜치의 PR·필수 검사·관리자 포함 보호와 강제 push·삭제 방지 적용을 API로 확인했다. 실제 Vercel/Render 서비스의 `main → prod` 전환은 접근 도구 제약으로 미완료이며 위 1·2번 설정이 남아 있다.
