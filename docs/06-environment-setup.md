# 06. 개발 환경 셋업 및 PC 리셋 대비 인수인계 문서

> **작성일:** 2026-12-29
> **프로젝트:** 더치페이 가계부 (`C:\gsproject`)
> **GitHub 원격 저장소:** `https://github.com/ellagong0822/gsproject.git`

---

## 1. 핵심 Q&A: 구글 계정 로그인만으로 내일 작업 재개 가능한가요?

**아니요. 구글 계정 로그인만으로는 재개할 수 없습니다.**

| 구분 | PC 리셋 후 유지 여부 | 설명 |
| :--- | :--- | :--- |
| **로컬 프로젝트 파일** (`C:\gsproject`) | **사라짐** | GitHub에 `push`하지 않은 파일·브랜치·커밋은 복구 불가 |
| **`.env` 파일** | **사라짐** | `.gitignore`의 `.env*` 규칙으로 Git에서 제외되어 로컬에만 존재 |
| **설치된 CLI / 도구** | **사라짐** | `Claude Code CLI`, `Git`, `Node.js`, `pnpm`, `gh`, `node_modules` 모두 재설치 필요 |
| **Claude Code 로컬 설정/기록** (`%USERPROFILE%\.claude`) | **사라짐** | 로컬 대화 기록(`history.jsonl`), `settings.json`, 캐시, 인증 토큰 |
| **환경 변수 `PATH` 변경** | **사라짐** | `C:\Users\ajou\.local\bin` 등 레지스트리 설정 초기화 |
| **GitHub에 `push`한 코드·문서** | **유지됨** | `github.com/ellagong0822/gsproject` 원격 저장소 기준 |
| **Google 계정** | 유지됨 | IDE(Antigravity) 로그인, Chrome 동기화 데이터, Google Drive에 직접 올린 파일만 유지 |
| **Claude / Anthropic 계정** | 유지됨 | 유료 구독 상태 및 웹/데스크톱 대화 기록만 유지 (로컬 CLI 파일은 미포함) |

> 따라서 **PC 리셋 전에 반드시 로컬 변경사항을 GitHub에 `push`하고, `.env` 등 Git 제외 파일은 별도 백업**해야 내일 이어서 작업할 수 있습니다.

---

## 2. [필수] PC 리셋 전 백업 체크리스트

현재 원격(`origin`)과 로컬 상태를 비교해 확인한 **미백업 항목**입니다.

- [ ] **로컬 브랜치 `sprint-1` / `sprint-2` GitHub 미푸시 (최우선)**
  - 현재 원격 `origin`에는 **`main` (`66d5886`) 브랜치만** 올라가 있습니다.
  - 아래 **8개 커밋**이 아직 로컬에만 있습니다 (`sprint-2` 기준):
    ```text
    3cd9d02 Finish sprint 2 with categories, formatting and storage (S2-6 to S2-8b)
    3389251 Add month totals, settlement rules and validation (S2-3b to S2-5)
    b8ff4fa Calculate share, spend and receivable per expense (S2-3a)
    8604871 Split expenses with fixed amounts first (S2-2b)
    dbbf4b9 Add even split calculation (S2-2a)
    d181820 Add ledger record types (S2-1)
    64b43ed Apply the sage and beige theme and split sprint 2 into small steps
    9a59e1d Finish sprint 1 groundwork except deployment
    ```
- [ ] **미커밋 파일 정리**
  - `docs/05-sprint-plan.md` (수정됨: +29 / -10줄)
  - `docs/06-environment-setup.md` (신규 생성 — 본 문서)
- [ ] **`.env` 파일 별도 백업**
  - 위치: `C:\gsproject\.env` (53 bytes, 1줄, `.gitignore`의 `.env*` 규칙으로 Git 제외)
  - **주의:** 현재 GitHub 저장소(`ellagong0822/gsproject`)는 **공개(Public)** 저장소입니다. 절대 GitHub에 올리지 말고, 안전한 개인 저장소(비밀번호 관리자, 개인 메모, Google Drive 비공개 등)에 값을 따로 보관하세요.
- [ ] **Claude Code 개인 설정 백업 (선택)**
  - 현재 `C:\Users\ajou\.claude\settings.json`:
    ```json
    {
      "autoUpdatesChannel": "latest",
      "theme": "auto",
      "skipDangerousModePermissionPrompt": true
    }
    ```

### 리셋 전 실행할 Git 백업 명령어

```powershell
cd C:\gsproject
git add docs/05-sprint-plan.md docs/06-environment-setup.md
git commit -m "Update sprint plan and add environment handoff doc"
git push -u origin sprint-1
git push -u origin sprint-2
```

> `main`까지 병합하거나 최신 상태를 유지할지는 작업 방식에 따라 선택하면 됩니다. 위 명령어만 실행해도 `sprint-1`, `sprint-2` 모든 커밋이 GitHub에 안전하게 백업됩니다.

---

## 3. 오늘 준비한 개발 환경 현황 (2026-12-29 기준)

### 3-1. OS 및 전역 도구

| 항목 | 버전 / 상태 | 경로 / 설치 방법 |
| :--- | :--- | :--- |
| **OS** | Windows 11 Enterprise (`10.0.22631`, 64비트, RAM 7.7 GB) | PowerShell `5.1.22621.4249` |
| **Claude Code CLI** | `2.1.358 (Claude Code)` | `C:\Users\ajou\.local\bin\claude.exe` (공식 네이티브 스크립트) |
| **Git for Windows** | `2.56.1.windows.2` | `C:\Program Files\Git\cmd\git.exe` (Git Bash `5.3.20(1)-release` 포함) |
| **Node.js LTS** | `v26.15.1` | `C:\Program Files\nodejs\node.exe` |
| **npm** | `11.21.3` | `C:\Program Files\nodejs\npm.cmd` |
| **pnpm** | `12.3.4` | `C:\Users\ajou\AppData\Roaming\npm\pnpm.cmd` |
| **GitHub CLI (`gh`)** | `2.108.0` | `C:\Program Files\GitHub CLI\gh.exe` |
| **WinGet** | `v1.8.1911` | `C:\Users\ajou\AppData\Local\Microsoft\WindowsApps\winget.exe` |
| **Claude Desktop** | `20.3155.2.0` (`Anthropic.Claude`) | 선택 사항 (CLI와 별개) |

### 3-2. Git 설정 (로컬 `.git/config`)

- `user.name`: `ellagong0822`
- `user.email`: `117705525+ellagong0822@users.noreply.github.com`
- `credential.https://github.com.helper`: `!'C:/Program Files/GitHub CLI/gh.exe' auth git-credential`
- `remote.origin.url`: `https://github.com/ellagong0822/gsproject.git`

### 3-3. 프로젝트 구성 (`C:\gsproject`)

- **프레임워크 / 주요 패키지** (`package.json`):
  - `next`: `16.4.6` / `react`, `react-dom`: `^19` / `typescript`: `5.7.3`
  - `tailwindcss`: `^4.3.3` / `@tailwindcss/postcss`: `^4.3.3`
  - `shadcn`: `^4.11.0` / `@base-ui/react`: `^1.5.0` / `lucide-react`: `^1.16.0`
  - `vitest`: `^5.1.2` (`vitest.config.mts`)
  - `packageManager`: `pnpm@12.3.4`
- **스크립트 (`package.json`)**:
  - `dev`: `next dev`
  - `build`: `next build`
  - `start`: `next start`
  - `test`: `vitest run`
  - `typecheck`: `next typegen && tsc --noEmit`
- **문서 (`docs/`)**:
  - `01-idea-brief.md`
  - `02-product-plan.md`
  - `03-screen-spec.md`
  - `04-prd.md`
  - `05-sprint-plan.md`
  - `06-environment-setup.md` (본 문서)
  - `archive/` (`02-product-plan-2026-12-28.md`, `03-screen-spec-2026-12-28.md`)
- **주요 코드 경로**:
  - `app/`, `components/`, `lib/` (`domain/`, `store/`, `sample-data.ts`, `screens.ts`, `screens.test.ts`, `utils.ts`), `public/`, `AGENTS.md`

---

## 4. 오늘 겪었던 트러블슈팅 메모 (내일 참고용)

1. **`claude` / `git` / `node` 명령어가 인식되지 않을 때**
   - 설치 직후 이미 열려 있던 터미널이나 IDE 내 새 탭은 **예전 `PATH`**를 물고 있어서 명령어를 못 찾습니다.
   - 해결:
     - **현재 터미널에서 즉시 반영:**
       ```powershell
       $env:Path = [Environment]::GetEnvironmentVariable('Path', 'Machine') + ';' + [Environment]::GetEnvironmentVariable('Path', 'User')
       ```
     - **영구 반영:** IDE를 완전히 종료 후 재실행하거나, Windows 시작 메뉴에서 PowerShell을 새로 실행.
2. **PowerShell에서 `npm` / `pnpm` 실행 정책 오류 발생 시**
   - Windows 기본 `ExecutionPolicy`가 `Undefined`(제한) 상태라 `npm.ps1` / `pnpm.ps1` 로드 오류가 납니다.
   - 해결: **`npm.cmd` / `pnpm.cmd`** 로 실행하거나(권장), 필요 시 아래 명령으로 현재 사용자만 허용:
     ```powershell
     Set-ExecutionPolicy RemoteSigned -Scope CurrentUser
     ```
   - `claude`는 네이티브 `.exe`이므로 실행 정책 영향을 받지 않습니다.
3. **사용자 `PATH`에 `C:\Users\ajou\.local\bin` 수동 추가**
   - Claude Code 네이티브 설치 스크립트가 `PATH`를 자동 추가하지 못하는 경우, 환경 변수 → 사용자 변수 `Path`에 `%USERPROFILE%\.local\bin`을 추가해야 합니다.

---

## 5. 내일 PC 리셋 후 재셋업 절차 (복사해서 순서대로 실행)

### Step 1. 필수 도구 설치 (PowerShell)

```powershell
# Git, Node.js LTS, GitHub CLI 설치
winget install --id Git.Git -e --source winget
winget install --id OpenJS.NodeJS.LTS -e --source winget
winget install --id GitHub.cli -e --source winget

# Claude Code CLI 공식 네이티브 설치 (자동 업데이트 지원)
irm https://claude.ai/install.ps1 | iex
```

설치가 끝나면 **터미널을 닫고 새로 엽니다.** (또는 `PATH`를 수동으로 갱신합니다.)

```powershell
# PATH에 .local\bin 이 없으면 사용자 PATH에 추가 (ExpandString 유지)
$target = "$env:USERPROFILE\.local\bin"
$raw = (Get-Item 'HKCU:\Environment').GetValue('Path', '', 'DoNotExpandEnvironmentNames')
if (($raw -split ';') -notcontains $target) {
  Set-ItemProperty -Path 'HKCU:\Environment' -Name 'Path' -Value "$raw;$target" -Type ExpandString
}

# pnpm 전역 설치 (프로젝트 지정 버전)
npm.cmd install -g pnpm@12.3.4

# 버전 확인
claude --version
git --version
node --version
pnpm.cmd --version
gh --version
```

### Step 2. GitHub 로그인 및 프로젝트 복원

```powershell
gh auth login
gh auth setup-git

cd C:\
git clone https://github.com/ellagong0822/gsproject.git
cd C:\gsproject
git checkout sprint-2

git config user.name "ellagong0822"
git config user.email "117705525+ellagong0822@users.noreply.github.com"
```

### Step 3. `.env` 복원 및 의존성 설치

1. 따로 백업해 둔 `.env` 파일을 `package.json`이 있는 폴더에 복원합니다. 내용은 값만 적지 말고 `GEMINI_API_KEY=값` 형식이어야 앱이 읽습니다.
2. 패키지를 설치하고 프로젝트 상태를 검증합니다.

```powershell
cd C:\gsproject
pnpm.cmd install
pnpm.cmd typecheck
pnpm.cmd test
pnpm.cmd dev
```

### Step 4. Claude Code 실행 및 로그인

```powershell
cd C:\gsproject
claude
```

- 유료 Claude 계정(Pro/Max/Team/Enterprise) 브라우저 로그인 또는 API 키로 인증 후, `docs/05-sprint-plan.md` 기준으로 다음 작업을 재개하면 됩니다.
