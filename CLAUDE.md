# CLAUDE.md — 이어서 작업하는 사람/AI를 위한 안내

이 저장소는 「둘레길 길벗」(이전 이름 「대한민국 걷기 여권」)을 **App Store / Google Play 정식 출시용 Capacitor 앱**으로 만드는 프로젝트입니다.
작업 전에 이 문서를 끝까지 읽고, 규칙을 지켜 주세요.

---

## 0. 절대 규칙 (깨면 안 되는 것)

1. **`../walking-trails-app/` (피클 미니앱 원본)은 읽기만 합니다. 절대 수정·삭제하지 마세요.**
   이 저장소의 `www/` 는 그 복사본에서 출발한 별도 사본입니다.
2. **서버 통신을 넣지 마세요.** 이 앱은 계정도 서버도 없는 로컬 앱입니다. `fetch`, `XMLHttpRequest`, 외부 API 호출을 추가하면 개인정보처리방침(`www/privacy.html`)과 스토어 데이터 보안 신고가 전부 어긋납니다. (예외: 사용자가 누른 길찾기·두루누비 버튼이 **외부 앱/브라우저로 이동**하는 링크는 서버 통신이 아닙니다. 위치도 받아서 기기 안에서만 계산하고 어디로도 보내지 않습니다.)
3. **모든 영구 저장은 `localStorage` + `STORE_NS`(`walking_passport_v1:`) 접두사**로만 합니다. `index.html` 의 `storeGet/storeSet/storeDel/storeKeys` 를 거치세요. `localStorage` 를 직접 부르는 코드를 새로 만들지 마세요.
4. **AdMob 코드는 네이티브에서만 동작해야 합니다.** `www/admob.js` 는 `window.Capacitor.isNativePlatform()` 가드 안에서만 배너를 띄우고, 웹·브라우저에서는 아무 것도 하지 않고 조용히 끝나야 합니다. 모든 호출은 try/catch로 감싸 앱 화면을 절대 막지 않습니다.
5. **AdMob ID는 플랫폼별로 다릅니다 — Android는 실제 ID 적용 완료(2026-12-18), iOS는 아직 테스트.** `www/admob.js` 의 `USE_TEST_ADS` 는 `{ ios: true, android: false }` 입니다. `android: false` 와 `REAL_BANNER.android`(`ca-app-pub-3077895235387863/8182362756`), `AndroidManifest.xml` 의 앱 ID(`ca-app-pub-3077895235387863~4052738028`)는 사용자가 발급받은 실제 값이니 테스트 값으로 되돌리지 마세요. 반대로 iOS 는 실제 ID 미발급이라 `USE_TEST_ADS.ios = true` + Google 테스트 ID(`Info.plist` `ca-app-pub-3940256099942544~1458002511`, `TEST_BANNER.ios`)가 정답입니다 — 임의로 `false` 로 바꾸지 마세요. Android 는 실제 광고이므로 본인 폰에서 배너를 누르면 계정 정지 위험이 있습니다(테스트 기기 등록 또는 테스트 빌드에서만 `USE_TEST_ADS.android = true` 후 원복).
6. **출처·면책 문구를 지우지 마세요.** `render()` 안의 `#foot`(두루누비·외씨버선길·제주올레·숲나들e·강릉바우길 + "공식 앱이 아님") 은 스토어 심사와 법적 고지에 필요합니다.

---

## 1. 파일 지도

```
www/index.html   ← 화면 전체(약 1,900줄). 구조:
                   1) <style> : 종이 여권 테마 CSS (변수 --paper, --seal, --navy ...)
                   2) <body>  : #header, #view-home|courses|plan|book|map|programs, #foot, .tabbar
                   3) <script>:
                      - const DATA = [...]  ← 376개 코스 원본 데이터(한 줄, 517행 부근). 수정 시 형식 유지
                      - state 계층: STORE_NS, storeGet/Set/Del/Keys, loadState, setStamp/setPlan/setNote...
                      - 백업 계층: snapshot, applyBackup, clearAll, openModal, exportBackup, importBackup, askReset
                      - derived: trailStats, totals, progressOf, courseState, nextCourse
                      - 위치·거리: nodeLatLon, haversineKm, nearestCourses, findNearbyCourses, renderNearby (위치는 메모리에만)
                      - 길찾기: dirLinks, dirBoxHtml, wireExternal
                      - 뱃지·이미지: BADGES, badgeState, drawPassportImage, openPassportImage
                      - 같이 걷기 프로그램: PROGRAMS(programs.js), renderPrograms, renderProgList, programCard
                      - render*: renderHeader, renderHome, renderCourses, renderPlan, renderBook, renderMap, renderPrograms
                      - boot: syncTheme(); loadState(); go('home');
www/map.js       ← 노선도 SVG 엔진. 상태를 직접 읽지 않고 콜백으로만 받음 (userPos 콜백 → 내 위치 마커, focusUser)
www/regions.js   ← 시·군 경계 path 데이터 (const REGIONS_DATA)
www/walks.js     ← 코스 노선/인증센터 좌표 (const WALK) + 인증센터 실제 위·경도 WALK.geo[길ID][번호]=[위도,경도]
www/programs.js  ← 두루누비 「같이 걷기 프로그램」 데이터 (const PROGRAMS, 2026.12 기준 20개)
www/admob.js     ← AdMob 배너. 플랫폼별 USE_TEST_ADS·REAL_BANNER 교체 지점은 파일 상단 한 곳 (Android 실제 ID 적용, iOS 테스트)
www/app-ads.txt  ← AdMob app-ads.txt (`google.com, pub-3077895235387863, DIRECT, f08c47fec0942fa0`) → gh-pages 루트로 공개
www/privacy.html ← 개인정보처리방침 (GitHub Pages로도 공개 · 위치 정보 2항, 외부 지도 10항)
android/ ios/    ← Capacitor 생성 네이티브 프로젝트 (Android는 AdMob 실제 앱 ID, iOS는 테스트 앱 ID, 위치 권한 문구 들어 있음)
gh-pages 브랜치 ← www/ 내용을 루트로 올려 GitHub Pages(웹 버전 · privacy.html)에 공개 (.github/ 워크플로는 쓰지 않음)
capacitor.config.json / package.json / codemagic.yaml
```

`www/index.html` 의 `DATA` 는 **한 줄에 376개 코스**가 들어 있어 절대 자동 포맷(Prettier 등)을 돌리지 마세요. 파일이 수십 배로 커지고 diff가 unusable해집니다.

---

## 2. 자주 쓰는 명령

```powershell
npm install              # 최초 1회 (Node 24 이상)
npx cap sync             # www/ 수정 후 반드시 (android·ios 모두 갱신)
npx cap open android     # Android Studio
npx cap open ios         # Xcode (맥)
python -m http.server 8080 --directory www   # 브라우저로 빠르게 확인
```

`android/`, `ios/` 네이티브 프로젝트는 **이미 생성되어 저장소에 들어 있습니다.** `npx cap add android|ios` 를 다시 실행하면 "platform already exists" 로 실패합니다. 지우고 싶을 때만 `rm -rf android && npx cap add android`.

`www/` 만 고쳤다면 브라우저 확인은 `cap sync` 없이 바로 됩니다. 네이티브 앱에서 확인하려면 `cap sync` → 재빌드.

---

## 3. 상태 저장 규약

| 키 | 값 | 의미 |
|---|---|---|
| `stamp:{tid}:{ci}` | `{"done":true,"date":"YYYY-MM-DD"}` | 스탬프 찍음 |
| `plan:{tid}:{ci}` | `{"day":2}` | 2일차에 이 코스 |
| `daynote:{n}` | `{"memo":"..."}` | n일차 메모 |
| `prog:{tid}:{ci}` | `{"on":true|false}` | 진행 구간 직접 지정/해제 |

- `tid`: `h n s d o j r b` (해파랑/남파랑/서해랑/DMZ/외씨버선/제주올레/지리산/바우길)
- `ci`: `t.courses` 배열 인덱스
- **위치(`USER_POS`)는 저장 키가 없습니다.** `navigator.geolocation` 결과는 화면을 쓰는 동안 메모리에만 두고 `localStorage`·백업·서버 어디에도 남기지 마세요.
- **같이 걷기 프로그램**은 읽기 전용 데이터(`www/programs.js`)라서 저장 키를 만들지 않습니다.
- 백업 파일 형식: `{format:"walking-passport-backup", version:1, appId, exportedAt, data:{ "<키>":"<JSON 문자열>" }}` — `data` 는 접두사를 뺀 키→값(문자열) 맵. 형식을 바꾸면 `version` 을 올리고 `applyBackup` 에서 이전 버전도 읽히게 하세요.

---

## 4. UI 규칙 (새 화면·버튼을 넣을 때)

- 카드: `el('div','card')` + `<div class="card-h"><h2>제목</h2><small>설명</small></div>`
- 버튼: `.btn`, 주 동작은 `.btn.primary`, 보조는 `.btn`. 한 줄 배치는 `.brow`
- 바텀시트: 기존 `.scrim` + `.sheet` (스탬프 상세). 단순 안내/입력 모달은 `.mscrim` + `.msheet` + `openModal()`
- 색은 CSS 변수만 사용(`--paper`, `--ink`, `--seal`, `--line`, `--t-{tid}`). 다크 모드는 `html[data-dark]` 로 자동
- 하단 고정 요소는 **`var(--adpad, 0px)` 를 더해서** 만드세요. 광고 배너가 뜨면 그만큼 자동으로 올라갑니다.
- 안전 영역: `env(safe-area-inset-bottom)` 항상 함께 사용
- 카피 톤: 짧은 한국어, 존댓말 아님(앱 내부는 안내문체: "빈 칸을 눌러 날짜를 적고 스탬프를 찍으세요.")
- 큰 버튼·큰 칩 기준: 주요 동작 높이 50~58px, 필터 칩 최소 46px, 글자 15~17px (어르신·초보자도 누르기 쉽게)
- 두루누비 프로그램의 화면 이름은 **「같이 걷기 프로그램」** (하단 탭 라벨은 「같이 걷기」). 다른 문구에서도 「걷기 프로그램」이라고 줄여 쓰지 말 것
- 밖으로 나가는 링크(카카오맵·네이버지도·두루누비)는 `target="_blank" rel="noopener"` + `wireExternal()` — 앱(Capacitor)에서는 `window.location.href` 로 시스템 브라우저/지도 앱을 열게 한다
- 외부 데이터 갱신은 두루누비 공식 페이지(`walk-program.do`, `walk-program-detail.do?trpIdx=...`)에 적힌 내용만 옮긴다. 추측으로 비용·혜택을 채우지 말고, 페이지에 없으면 `feeKind:'unknown'` / `benefit:''` 로 둔다

---

## 5. 검증 방법 (수정 후 최소 확인)

1. `python -m http.server 8080 --directory www` → http://localhost:8080
2. 콘솔 에러 0개
3. 홈 → 스탬프 찍기 → 새로고침 → 스탬프 유지 (키가 `walking_passport_v1:stamp:...` 인지 개발자도구에서 확인)
4. 노선도 탭: 164개 시·군 지도 렌더 + 완료/진행 구간 강조
5. 여권 관리: 백업 내보내기 → JSON 받기 → 전체 초기화 → 가져오기 → 스탬프 복원
6. `www/privacy.html` 열림 + "앱으로 돌아가기" 동작 (위치 정보 2항·외부 지도 10항 확인)
7. 위치 기능: 권한 허용 시 「내 주변 가까운 코스」 TOP 5 + 지도 「내 위치」 마커, 권한 거부 시 한국어 안내 문구
8. 코스 검색·필터 칩(쉬움·초보 / 2시간 이내 / 미완주 / 완주), 0건일 때 「조건을 지우고 전체 보기」 버튼
9. 스탬프북 뱃지 획득 상태 + 「내 여권 이미지 저장」 PNG 다운로드/공유
10. 코스 상세 시트의 카카오맵·네이버지도 길찾기 링크
11. 「같이 걷기」 탭: 20개 카드, 필터 칩(전체/무료·인증/길동무/테마/길별), 「두루누비에서 자세히 보기」 링크, 기준일 2026.12 안내 문구

---

## 6. 남은 일 (우선순위)

1. 앱 아이콘·스플래시 이미지 (`@capacitor/assets`)
2. iOS AdMob 실제 앱 ID·광고 단위 ID (`Info.plist`, `www/admob.js` 의 `REAL_BANNER.ios`·`USE_TEST_ADS.ios`) — 사용자만 가능 (Android는 2026-12-18 실제 ID 적용 완료: `~4052738028` / `/8182362756`)
3. Android 서명 키 생성 → Play Console 내부 테스트
4. Codemagic에서 iOS TestFlight 업로드 (Apple Developer Program 필요)
5. 스토어 스크린샷·설명문·데이터 보안/App Privacy 양식
6. (선택) 앱 내 "코스 검색" 성능: `DATA` 가 커서 첫 렌더가 느리면 `walks.js` 처럼 외부 파일로 분리

---

## 7. 참고

- Capacitor 9 / CLI 9 / AdMob 9.1.0 (iOS 16+, Android API 26+, Xcode 27+, Node 24+)
- AdMob 플러그인 문서: https://docs.rdlabo.dev/projects/capacitor-admob
- 배너 API: `AdMob.initialize({initializeForTesting})` → `AdMob.showBanner({adId, adSize:'ADAPTIVE_BANNER', position:'BOTTOM_CENTER', margin:0, isTesting})`
- 이벤트: `bannerAdSizeChanged`, `bannerAdLoaded`, `bannerAdFailedToLoad`
