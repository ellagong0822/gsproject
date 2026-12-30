# 08. 새 컴퓨터에서 이어서 하기

* 작성일: 2026-12-30
* 쓰는 때: PC가 리셋된 뒤, 압축 파일을 풀어서 작업을 다시 시작할 때
* `06-environment-setup.md`는 2026-12-29 기준이라 브랜치와 진행 상황이 지금과 다르다. 이 문서를 먼저 따른다.

## 1. 압축하기 (리셋 전)

PowerShell에서 실행한다. 다시 받을 수 있는 `node_modules`와 `.next`(합쳐서 700MB 이상)는 빼고, 숨은 폴더 `.git`과 `.env` 파일은 넣는다.

```powershell
cd C:\gsproject
tar.exe -a -c -f gsproject-backup.zip --exclude node_modules --exclude .next gsproject
```

만들어진 `C:\gsproject\gsproject-backup.zip`을 USB나 **비공개** 클라우드에 옮긴다.

**이 압축 파일에는 비밀값이 들어 있다.** `.env`(Gemini 키)와 `.env.local`(DB 접속 주소)이 있으므로 카카오톡 단체방, 공개 링크, GitHub에 올리지 않는다.

## 2. 새 컴퓨터 준비

1. 압축을 `C:\gsproject`에 푼다. 폴더 안에 `package.json`이 바로 보이는 곳이 프로젝트 폴더다. 보통 `C:\gsproject\gsproject`다.
2. PowerShell에서 도구를 설치한다.

   ```powershell
   winget install --id Git.Git -e --source winget
   winget install --id OpenJS.NodeJS.LTS -e --source winget
   winget install --id GitHub.cli -e --source winget
   irm https://claude.ai/install.ps1 | iex
   ```

3. **PowerShell을 닫고 새로 연 뒤** 프로젝트 폴더에서 Claude Code를 켜고 로그인한다. `claude`를 찾을 수 없다고 나오면 `06-environment-setup.md` 5장의 PATH 설정을 따른다.

   ```powershell
   cd C:\gsproject\gsproject
   claude
   ```

4. 아래 3장의 프롬프트를 붙여 넣는다.

## 3. Claude Code에 붙여 넣을 프롬프트

```text
새 컴퓨터에서 압축을 풀고 '더치페이 가계부' 작업을 이어서 하려고 해. 이전 대화 기록은 없어.

먼저 docs/08-resume-guide.md를 끝까지 읽고, docs/05-sprint-plan.md에서 진행 상황을 확인해 줘. 코드를 쓰기 전에는 AGENTS.md도 지켜 줘.

그다음 아래 순서로 환경을 복구해 줘.
1. 지금 폴더에 package.json과 .git이 있는지 보고, git status, 현재 브랜치, 최근 커밋을 확인해 줘. 작업 브랜치는 sprint-3-to-7이야. GitHub에 더 새로운 커밋이 있는지도 봐 줘. 내 변경을 덮어쓰거나 지우지는 마.
2. Node.js, pnpm, Git, GitHub CLI, Vercel CLI가 있는지 확인하고, 빠진 것만 설치해 줘. pnpm 버전은 package.json의 packageManager를 따라 줘.
3. .env에 GEMINI_API_KEY가, .env.local에 DATABASE_URL이 있는지 이름만 확인해 줘. 값은 화면, 문서, 커밋에 절대 적지 마. 없으면 내가 직접 넣게 알려 줘.
4. 패키지를 설치하고 test, typecheck, build가 통과하는지 확인해 줘.
5. GitHub나 Vercel 로그인이 필요하면 내가 실행할 명령을 하나씩 알려 줘.

끝나면 복구 결과, 문제가 있는 것, 남은 일을 짧게 보고하고 내 지시를 기다려 줘. 커밋, 푸시, 배포는 내가 말하기 전에는 하지 마.
```

## 4. 지금 상태 (2026-12-30)

| 항목 | 내용 |
| --- | --- |
| 공개 링크 | https://gsproject-five.vercel.app (방명록은 `/guestbook`) |
| GitHub | `ellagong0822/gsproject` (**공개** 저장소) |
| 작업 브랜치 | `sprint-3-to-7`. `main`에는 아직 합치지 않았다 |
| 마지막 기능 커밋 | `ef08d7d` 홈 화면 앱(PWA). GitHub에 올렸고 배포도 했다 |
| Vercel | 계정 `ellagong-2758`, 프로젝트 `gsproject` |
| DB | Neon Postgres. 방명록에만 쓰고, 테이블은 이미 만들었다 (`db/guestbook.sql`) |
| 가계부 기록 | DB가 아니라 각 기기의 브라우저에 저장된다. 압축 파일에는 들어 있지 않다 |
| 확인한 도구 버전 | Node.js 26.15.1, pnpm 12.3.4, Vercel CLI 69.11.1 |

끝난 것: 직접 입력, 캘린더, 정산, 리포트, 항목 관리, 방명록(S8), 홈 화면 앱(S9).

## 5. 남은 일

* \[ \] DB 비밀번호 바꾸기. 2026-12-30에 대화창에 붙여 넣은 적이 있다. Neon에서 재설정 → Vercel의 `DATABASE_URL`이 새 값인지 확인 → `.env.local`도 직접 수정 → 다시 배포
* \[ \] 아이폰 홈 화면에 추가해서 여백과 하단 탭 확인 (S9-3)
* \[ \] 휴대폰에서 방명록 글 남겨 보기 (S8-7)
* \[ \] 과제용 앱에 Gemini 무료 API를 써도 되는지 강사님께 확인 (D1)
* \[ \] 실제 Gemini로 확인할 문장 13개 돌려 보기 (S6-10)
* \[ \] `sprint-3-to-7`을 `main`에 합칠지 정하기
* \[ \] 잘못 만든 Vercel Blob 저장소를 지울지 정하기. 앱에서는 쓰지 않는다

## 6. 작업할 때 주의할 것

* **푸시해도 자동으로 배포되지 않는다.** 배포는 `vercel deploy --prod`로 하고, 지금 폴더의 내용이 그대로 올라가므로 커밋하지 않은 변경이 없는지 먼저 본다.
* **`vercel env pull`을 `.env.local`에 쓰지 않는다.** `DATABASE_URL` 줄이 사라진다.
* PowerShell에서 `pnpm`이나 `vercel`이 실행 정책 오류를 내면 `pnpm.cmd`, `vercel.cmd`로 실행한다.
* Git이 "dubious ownership" 오류를 내면, 알려 주는 `git config --global --add safe.directory ...` 명령을 실행한다.
* 참고 이미지 3개와 `korail.md`는 일부러 커밋하지 않았다. 저장소가 공개라서 다른 곳에서 가져온 자료는 올리지 않는다. 압축 파일에만 있다.

## 7. 압축 파일을 잃어버렸을 때

코드는 GitHub에서 다시 받을 수 있다. 비밀값과 참고 자료는 GitHub에 없으므로 `.env`와 `.env.local`은 직접 다시 만든다. Gemini 키는 Google AI Studio, DB 접속 주소는 Neon에서 확인한다.

```powershell
gh auth login
gh repo clone ellagong0822/gsproject C:\gsproject\gsproject
cd C:\gsproject\gsproject
git checkout sprint-3-to-7
npx.cmd vercel link
```
