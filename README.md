# jungbbang
중계동 빵빵한 기저귀 프로젝트

# 중빵귀 가계부

월별 고정지출을 기록하는 개인 가계부입니다. Mac에서는 Python과 SQLite로, GitHub Pages에서는 공개용 항목명과 월별 합계를 누구나 조회할 수 있습니다. 소유자는 로그인 후 실제 항목명과 상세 내역을 확인하고 편집할 수 있습니다.

## Mac에서 열기

`가계부 열기.command`를 실행하거나 프로젝트 폴더에서 `python3 ledger.py`를 실행한 뒤 [로컬 가계부](http://localhost:8765)를 여세요. 로컬 데이터는 `.private/ledger.sqlite3`에 저장됩니다.

## GitHub Pages 배포

1. Supabase 프로젝트에서 [데이터베이스 마이그레이션](supabase/migrations)을 순서대로 적용하고 관리자가 공개할 장부의 소유자 UUID를 `chagok_private.publication`에 등록합니다. 테이블의 행 보안 정책은 로그인한 사용자의 UUID를 확인합니다.
2. Supabase Authentication에서 이메일/비밀번호 로그인을 활성화하고 개인 사용자 계정을 생성합니다. 개인 사용만 허용하려면 신규 가입을 끕니다.
3. GitHub 저장소의 Settings → Secrets and variables → Actions → Variables에 `SUPABASE_URL`과 `SUPABASE_PUBLISHABLE_KEY`를 추가합니다. 키는 해당 프로젝트의 `sb_publishable_` 공개 키입니다.
4. Settings → Pages → Source에서 GitHub Actions를 선택합니다. Actions → Publish ledger to GitHub Pages에서 배포를 실행합니다. 이후 기본 브랜치(main 또는 master)의 화면 및 빌드 파일 변경 시 자동 배포됩니다.
5. 배포된 사이트에서 개인 계정으로 로그인합니다. Mac과 휴대폰에서 같은 계정을 사용하면 같은 기록을 읽습니다. 다른 기기의 최신 변경은 새로고침으로 조회합니다.

## 기존 장부 옮기기

로컬 가계부의 **가져온 기록 → 장부 백업**에서 JSON을 내려받습니다. 배포된 사이트에 로그인한 뒤 빈 장부에서 **가져온 기록 → 기존 장부 가져오기**로 파일을 선택합니다. 이 파일에는 실제 거래 기록이 있으므로 개인 보관하세요. 같은 장부를 두 번 가져오는 것은 차단됩니다. 이후 Mac에서도 배포된 사이트에서 입력하면 휴대폰과 같은 장부에 반영됩니다.

## 빌드

Node.js 22 환경에서 `npm ci` 후 위 두 환경 변수를 설정하고 `npm run build:pages`를 실행합니다. 워크플로는 `dist/`의 화면 파일만 배포합니다.
