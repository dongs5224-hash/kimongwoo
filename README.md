# 둘레길 길벗 — Capacitor 앱

피클(Pickle) 미니앱으로 만든 「둘레길 길벗」(이전 이름 「대한민국 걷기 여권」)을 **iOS App Store / Google Play Store 정식 출시**가 가능한 독립 앱으로 옮긴 프로젝트입니다.
웹 화면(`www/`)을 그대로 쓰고, Capacitor가 iOS·Android 껍데기를 씌웁니다. 광고는 Google AdMob 배너 하나.

| 항목 | 값 |
|---|---|
| 앱 이름 | 둘레길 길벗 (스토어 등록명: `둘레길 길벗 - 한국 둘레길 여권 · 같이 걷기`) |
| 앱 ID (bundle / applicationId) | `com.dongu.walkingpassport` |
| 웹 자산 폴더 | `www/` |
| Capacitor | 9.2.0 |
| AdMob 플러그인 | `@capacitor-community/admob` 9.1.0 |
| 수익 모델 | 무료 앱 + 하단 배너 광고 |
| 서버 | 없음 (모든 기록은 기기 로컬 저장) |
| 개인정보처리방침 | `www/privacy.html` → GitHub Pages로 공개 |

---

## 1. 지금 상태

**끝난 것**

- `www/index.html`, `www/map.js`, `www/regions.js`, `www/walks.js` — 원본 미니앱 4개 파일을 그대로 옮기고 서버 의존 없이 동작하도록 정리
- 상태 저장을 `localStorage`의 `walking_passport_v1:` 접두사 키로 통일 (스탬프·일정·메모·진행 표시)
- 홈 화면 하단에 **여권 관리** 카드: 백업 내보내기(JSON) / 가져오기 / 전체 초기화 / 개인정보처리방침
- 모바일 안전 영역(노치·홈 인디케이터) 처리, AdMob 배너 높이만큼 탭바를 자동으로 띄우는 `--adpad` 처리
- `www/admob.js`: 네이티브에서만 동작하고 웹에서는 조용히 넘어가는 배너 코드 — **Android 는 실제 AdMob 광고 적용 완료(2026-12-18), iOS 는 아직 Google 테스트 광고**
- `www/app-ads.txt`: AdMob 게시자 인증 파일 (`google.com, pub-3077895235387863, DIRECT, f08c47fec0942fa0`) → https://dongs5224-hash.github.io/kimongwoo/app-ads.txt
- `www/privacy.html`: 스토어 심사용 개인정보처리방침 (위치 정보·외부 지도 연결 항목 포함)
- `www/programs.js`: 두루누비 「같이 걷기 프로그램」 20개 데이터 (참가비용·참가혜택·운영 구간·운영일·공식 상세 URL, 2026.12 기준)
- `capacitor.config.json`, `package.json`, `.gitignore`, `codemagic.yaml`(iOS 클라우드 빌드 템플릿)
- **`android/` 와 `ios/` 네이티브 프로젝트까지 생성 완료** (Capacitor 9.2.0 템플릿, iOS 배포 타겟 16.0, AdMob 플러그인 연결 확인)
- **AdMob Android 실제 ID 적용 완료 (2026-12-18)** — 앱 ID `ca-app-pub-3077895235387863~4052738028`(`android/app/src/main/AndroidManifest.xml`), 배너 단위 `ca-app-pub-3077895235387863/8182362756`(`www/admob.js` 의 `REAL_BANNER.android`), 게시자 `pub-3077895235387863`
- iOS 는 아직 Google **테스트 앱 ID·테스트 배너** 그대로 (`Info.plist` `ca-app-pub-3940256099942544~1458002511`, `www/admob.js` `USE_TEST_ADS.ios = true`)
- `www/admob.js` 의 테스트 여부는 플랫폼별 `USE_TEST_ADS = { ios: true, android: false }` — Android 만 실제 광고, iOS 는 테스트 광고
- GitHub Pages 공개: 저장소 `dongs5224-hash/kimongwoo` 의 `gh-pages` 브랜치(`www/` 내용) → https://dongs5224-hash.github.io/kimongwoo/ (`.github/` 워크플로는 쓰지 않습니다)

**v1.1 신규 기능 (2026-12-18)**

- 📍 **GPS 내 위치 & 가까운 코스 찾기** — 홈·코스 화면의 큰 「📍 내 주변 가까운 코스 찾기」 버튼. `navigator.geolocation`으로 현재 위치를 받아 376개 코스의 시점·종점 인증센터까지 직선거리를 계산해 가까운 TOP 5를 보여 줍니다. 노선도에 「내 위치」 마커 표시(지도 오른쪽 ⌖ 버튼), 위치 권한 거부/미지원 시 한국어 안내. 위치는 **기기 메모리에서만** 쓰고 저장·전송하지 않습니다. (Android `ACCESS_FINE_LOCATION`/`ACCESS_COARSE_LOCATION`, iOS `NSLocationWhenInUseUsageDescription` 추가)
- 🔍 **쉬운 코스 검색 & 원터치 조건 필터** — 큰 검색창(코스명·시/군 지역명·길 이름, 띄어쓰기로 여러 단어 검색)과 「전체 / 쉬움·초보 / 2시간 이내 / 미완주 / 완주」 칩 필터, 길 선택은 「모든 길」+8대 길 칩. 조건에 맞는 코스가 없으면 「조건을 지우고 전체 보기」·「모든 길에서 찾기」 버튼.
- 🏆 **완주 뱃지 & 여권 이미지 저장** — 스탬프북의 「여권 뱃지」 7종(첫 완주, 50/100/300/500km, 길 하나 완주, 길 3곳 완주 — 획득/미획득·진행도 표시). 「📸 내 여권 이미지 저장」은 Canvas로 1080×1350 PNG를 그려 저장하고, Web Share API를 지원하면 공유하기(사진첩 저장·전송)도 제공합니다.
- 🗺️ **인증센터 길찾기** — 코스 상세·인증센터 시트에 「카카오맵」·「네이버지도」 큰 버튼. `https://map.kakao.com/link/to/...`(위치를 알면 from 포함) · `https://map.naver.com/v5/search/...`를 새 창/외부 앱으로 엽니다.
- 🥾 **같이 걷기 프로그램 탭** — 하단 탭 「같이 걷기」(`programs.js` 20개). 참가비용(무료/유료/미정 색 구분)과 참가혜택을 카드 위쪽에 크게 표시, 필터 칩(전체·무료·인증·길동무·테마·길별), 「두루누비에서 자세히 보기」 공식 상세 링크, 기준일 2026.12 안내·전체 목록 링크.
- 노선도 좌표(`walks.js`)에 인증센터의 실제 위·경도(`WALK.geo`)를 추가해 거리 계산과 지도 링크에 사용합니다.

**아직 안 된 것 (사람이 해야 하는 일)**

- iOS AdMob 실제 앱 ID·광고 단위 ID 발급·교체 (Android 는 2026-12-18 완료)
- 스토어 스크린샷 촬영·업로드 (등록 문구 초안은 `store-assets/store-listing.md`, 아이콘·스플래시는 `store-assets/`)
- Apple Developer Program / Google Play 개발자 계정 등록과 서명 키 생성 (아래 7장)

---

## 2. 폴더 구조

```
walking-passport-capacitor/
├─ www/                     ← 앱 화면 (여기를 고치면 앱이 바뀝니다)
│  ├─ index.html            ← 화면 전체 + 376개 코스 데이터(DATA) + 상태/백업 로직
│  ├─ map.js                ← 노선도 SVG 렌더링(164개 시·군, 인증센터, 확대/이동)
│  ├─ regions.js            ← 시·군 경계 SVG 패스 164개
│  ├─ walks.js              ← 코스별 노선 좌표·인증센터 좌표(+ 실제 위·경도 WALK.geo)
│  ├─ programs.js           ← 두루누비 「같이 걷기 프로그램」 데이터(비용·혜택·상세 URL)
│  ├─ admob.js              ← AdMob 배너 (네이티브 전용 · Android 실제 광고 / iOS 테스트 광고)
│  ├─ app-ads.txt           ← AdMob app-ads.txt (게시자 인증 · gh-pages 루트로 공개)
│  └─ privacy.html          ← 개인정보처리방침
├─ android/                 ← Android Studio에서 바로 열 수 있는 네이티브 프로젝트
├─ ios/                     ← Xcode 프로젝트 (SPM 기반, Xcode 27 이상)
├─ capacitor.config.json
├─ package.json
├─ codemagic.yaml           ← iOS 클라우드 빌드(선택)
├─ README.md                ← 이 문서
└─ CLAUDE.md                ← Claude Code / Codex가 이어서 작업할 때 읽는 문서
```

> ⚠️ 피클 미니앱 원본 `walking-trails-app/` 은 **절대 수정하지 않습니다.** 이 프로젝트는 그 복사본에서 출발한 별도 앱입니다.
> `android/`, `ios/` 는 Capacitor가 생성한 네이티브 프로젝트입니다. 손으로 고칠 일은 거의 없고, 고친 뒤에는 항상 `npx cap sync` 로 `www/` 를 밀어 넣으세요.

---

## 3. 준비물 (Windows PC 기준)

| 무엇 | 버전 / 비고 |
|---|---|
| Node.js | **24 이상** (Capacitor 9 필수). https://nodejs.org — LTS 설치 |
| VS Code | 최신. 확장: ESLint(선택), Claude Code(또는 Codex) |
| Android Studio | **2026.1.4 이상**. SDK Platform은 API 26 이상(최신 안정판 권장) |
| JDK | 따로 설치하지 않아도 됩니다 — Android Studio가 알아서 설치 |
| iOS 빌드 | **맥이 필요합니다.** 윈도우에서는 Codemagic(4-B 참고) 같은 macOS 클라우드 빌드 사용 |

> npm 12를 쓰면 일부 패키지의 설치 스크립트가 차단됩니다. `npm install` 후 화면이 안 뜨거나 빌드가 이상하면 `npx cap doctor` 로 차단된 패키지를 확인하고 `npm install-scripts approve <패키지>` → `npm rebuild` 하세요.

---

## 4. 순서대로 따라 하기

### 4-1. 설치하고 네이티브 폴더 맞추기

프로젝트 폴더에서 PowerShell(또는 cmd)을 열고:

```powershell
npm install                 # Capacitor + AdMob 설치
npx cap sync                # www/ 를 네이티브 프로젝트에 복사 (android·ios 모두)
```

> `android/`, `ios/` 는 **이미 생성되어 있습니다.** `npx cap add android` / `npx cap add ios` 를 다시 실행하면 "platform already exists" 오류가 납니다.
> **`www/`를 고친 뒤에는 항상 `npx cap sync` 를 다시 실행해야 앱에 반영됩니다.** (웹 브라우저에서 보기만 할 때는 필요 없음)

### 4-2. 웹으로 먼저 확인 (설치 없이)

```powershell
python -m http.server 8080 --directory www
```

브라우저에서 http://localhost:8080 → 스탬프를 찍고 새로고침해도 그대로 남아 있으면 정상입니다. (Python이 없으면 `npx serve www`)

### 4-3. Android 실행 · 스토어 등록

1. Android Studio에서 폴더 열기: `npx cap open android`
2. 상단에서 기기(또는 에뮬레이터) 선택 → ▶ Run
3. 앱 ID가 `com.dongu.walkingpassport` 인지 확인 (`android/app/build.gradle`)
4. **AdMob 앱 ID 확인** — `android/app/src/main/AndroidManifest.xml` 의 `com.google.android.gms.ads.APPLICATION_ID` 에 실제 Android 앱 ID(`ca-app-pub-3077895235387863~4052738028`)가 이미 들어 있음 (4-5 참고)
5. 서명 키 만들기 → `Build > Generate Signed Bundle / APK > Android App Bundle(.aab)`
   - 키스토어 파일(`.jks`)과 비밀번호는 반드시 따로 보관하세요. 잃으면 업데이트를 못 합니다.
6. Google Play Console(https://play.google.com/console) → 앱 만들기 → 내부 테스트 → `.aab` 업로드
7. 스토어 등록 정보(스크린샷, 설명, 개인정보처리방침 URL, 데이터 보안 양식) 채우고 심사 요청

### 4-4. iOS 실행 · App Store 등록 (윈도우에서는 클라우드 빌드)

**맥이 있다면**

```bash
npx cap sync ios && npx cap open ios
```

Xcode에서 Team(개발자 계정) 지정 → 시뮬레이터 실행. 배포는 `Product > Archive > Distribute App > App Store Connect`.

**윈도우라면 — Codemagic 사용 (권장)**

1. https://codemagic.io 가입 → GitHub 계정으로 로그인 → 이 저장소 연결
2. `codemagic.yaml` 이 자동으로 인식됩니다 (이 저장소에 들어 있음)
3. Codemagic의 **Teams > Integrations** 에서 App Store Connect API 키를 등록 (Apple Developer Program 가입 후 발급)
4. 워크플로 `ios-release` 실행 → TestFlight 업로드까지 자동
5. App Store Connect에서 TestFlight 확인 → 심사 제출

> Apple Developer Program은 연 $99이며, 개인(개인 개발자)으로 등록하면 앱 이름 아래에 판매자 이름(실명)이 표시됩니다.
> GitHub Actions로 하려면 macOS 러너 + 시크릿(인증서, 프로비저닝 프로파일) 설정이 필요해 손이 더 갑니다. 처음에는 Codemagic이 빠릅니다.

**Xcode 설정 주의**

- iOS 최소 버전: **16.0** (AdMob 9.1.0 요구). Xcode > App 타겟 > Minimum Deployments 에서 16.0
- Capacitor 9는 Xcode 27 이상이 필요합니다.

### 4-5. AdMob 실제 광고로 바꾸기

> **2026-12-18 현재 상태**
>
> | 항목 | Android (적용 완료) | iOS (아직 테스트) |
> |---|---|---|
> | 앱 ID (`~`) | `ca-app-pub-3077895235387863~4052738028` (`AndroidManifest.xml`) | `ca-app-pub-3940256099942544~1458002511` (Google 테스트, `Info.plist`) |
> | 배너 단위 ID (`/`) | `ca-app-pub-3077895235387863/8182362756` (`www/admob.js`) | Google 테스트 배너 (`USE_TEST_ADS.ios = true`) |
> | 테스트 여부 | `USE_TEST_ADS.android = false` (실제 광고) | `USE_TEST_ADS.ios = true` |
>
> 게시자 ID: `pub-3077895235387863` · app-ads.txt: https://dongs5224-hash.github.io/kimongwoo/app-ads.txt

1. https://admob.google.com 에서 **앱 추가** — Android는 Play 스토어에 앱을 먼저 올린 뒤 "스토어에 있음"으로 연결, iOS도 마찬가지. (스토어 등록 전에는 "스토어에 없음"으로 만들 수 있습니다)
2. 앱마다 **배너 광고 단위**를 만듭니다 → 광고 단위 ID 2개(iOS용, Android용) 발급
3. `www/admob.js` 위쪽만 고치면 됩니다:

```js
// 플랫폼별 테스트 여부 — 실제 ID가 있는 플랫폼만 false
var USE_TEST_ADS = {
  ios:     true,                                        // ← iOS는 실제 ID 발급 후 false (지금은 테스트 광고)
  android: false                                        // ← Android는 실제 광고
};
var REAL_BANNER = {
  ios:     'ca-app-pub-0000000000000000/0000000000',   // ← iOS 실제 배너 ID (아직 미발급)
  android: 'ca-app-pub-3077895235387863/8182362756'    // ← Android 실제 배너 ID (적용됨)
};
```

4. **앱 ID**도 네이티브 설정에 넣어야 합니다 (광고 단위 ID와 다릅니다. `~` 가 들어갑니다)

   Android `android/app/src/main/AndroidManifest.xml`:
   ```xml
   <meta-data
       android:name="com.google.android.gms.ads.APPLICATION_ID"
       android:value="ca-app-pub-1234567890123456~3333333333"/>
   ```

   iOS `ios/App/App/Info.plist`:
   ```xml
   <key>GADApplicationIdentifier</key>
   <string>ca-app-pub-1234567890123456~4444444444</string>
   <key>NSUserTrackingUsageDescription</key>
   <string>관련 있는 광고를 보여 드리기 위해 사용됩니다.</string>
   ```

   > 테스트만 해 볼 때는 Google 샘플 앱 ID를 쓰면 됩니다 —
   > Android `ca-app-pub-3940256099942544~3347511713`, iOS `ca-app-pub-3940256099942544~1458002511`.

5. 고친 뒤 `npx cap sync` → 다시 빌드.
6. **내 광고를 직접 누르지 마세요 — Android 는 이제 실제 광고입니다.** 본인 폰에서 앱을 켜고 배너를 누르면 AdMob 정책 위반으로 계정이 정지될 수 있습니다. 본인 폰으로 Android 빌드를 시험할 때는 ① AdMob 콘솔 → 앱 → 광고 단위 → **테스트 기기 등록**(기기 ID는 빌드 logcat 의 `Use RequestConfiguration.Builder().setTestDeviceIds(...)` 줄에서 확인)으로 테스트 기기에 넣거나, ② 테스트 빌드에서만 잠깐 `www/admob.js` 의 `USE_TEST_ADS.android` 를 `true` 로 바꿔 쓰고 **출시 전 반드시 `false` 로 되돌리세요**(그 상태로 gh-pages·배포 금지). iOS 는 아직 Google 테스트 광고라 그대로 두면 안전합니다.
7. **app-ads.txt** — `www/app-ads.txt` 에 `google.com, pub-3077895235387863, DIRECT, f08c47fec0942fa0` 한 줄이 들어 있고, `gh-pages` 에 올리면 https://dongs5224-hash.github.io/kimongwoo/app-ads.txt 로 공개됩니다. AdMob 콘솔의 app-ads.txt 확인은 스토어 등록정보의 **개발자 웹사이트 도메인 루트**에서 파일을 읽으므로, 저장소 하위 경로(`/kimongwoo/`)만으로는 「확인됨」이 안 될 수 있습니다. 그 경우 커스텀 도메인 루트나 루트 사이트에 같은 한 줄을 두면 됩니다.

### 4-6. 개인정보처리방침 URL

파일은 `www/privacy.html` 에 이미 있습니다. 스토어는 **인터넷에 열리는 URL**을 요구하므로 GitHub Pages를 씁니다.

- 저장소: `https://github.com/dongs5224-hash/kimongwoo` (Public)
- 개인정보처리방침 주소: `https://dongs5224-hash.github.io/kimongwoo/privacy.html`
- 앱 안에서는 홈 → 여권 관리 → **개인정보처리방침** 버튼으로 열립니다.
- 같은 주소의 웹 버전(`https://dongs5224-hash.github.io/kimongwoo/`)에서 앱을 바로 체험할 수도 있습니다. (광고 없이 동작)

**배포 방법 (이미 설정되어 있음)**

GitHub Pages는 `gh-pages` 브랜치의 루트를 그대로 공개합니다. `.github/` 워크플로는 저장소 권한 제한 때문에 쓰지 않습니다.
`www/` 를 고친 뒤 `main` 에 커밋하고 나면:

```powershell
git push origin main
git branch -D gh-pages                    # 있으면 지우고
git subtree split --prefix=www -b gh-pages # www/ 내용만 새 gh-pages 브랜치로
git push -f origin gh-pages                # 몇 분 뒤 Pages에 반영
```

> 방침·`app-ads.txt` 를 고치면 같은 방법으로 `gh-pages` 를 다시 만들어야 개인정보처리방침·app-ads.txt 주소에도 반영됩니다.
> 처음 이 저장소에 올릴 때는 GitHub에서 저장소(Public)를 만들고 `git remote add origin https://github.com/dongs5224-hash/kimongwoo.git` → `git push -u origin main` → **Settings → Pages → Source: Deploy from a branch → `gh-pages` / (root)** 로 한 번 지정했습니다.

> 방침 안의 연락처 이메일은 `dongs5224@gmail.com` 으로 넣어 두었습니다. 바꾸려면 `www/privacy.html` 의 `mailto:` 두 곳만 고치면 됩니다.
> AdMob을 켠 뒤에는 방침 4항(광고)이 그대로 유효한지 한 번 읽어 보세요.

### 4-7. 스토어 심사에서 자주 걸리는 것 — 미리 체크

- [ ] **개인정보처리방침 URL** (Apple·Google 모두 필수)
- [ ] Apple **App Privacy**: "Data Not Collected"가 아닙니다. 광고 때문에 `Identifiers(광고 ID)`, `Usage Data(광고 상호작용)` 를 **Third-Party Advertising** 목적으로 체크
- [ ] Google **데이터 보안**: 앱이 직접 수집하는 데이터 없음 / 광고는 "앱 외부로 전송됨"으로 Google SDK 기준 기재. **위치**는 「내 주변 가까운 코스 찾기」에만 기기 안에서 쓰고 수집·전송하지 않는다고 기재(privacy.html 2항)
- [ ] **위치 권한 문구**: Android `AndroidManifest.xml` 의 `ACCESS_FINE_LOCATION`·`ACCESS_COARSE_LOCATION`, iOS `Info.plist` 의 `NSLocationWhenInUseUsageDescription` 이 들어 있음(앱 내 표시용으로만 쓰이고 서버 전송 없음)
- [ ] **앱 추적 투명성(ATT)** 문구 — iOS에서 맞춤 광고를 쓰려면 `NSUserTrackingUsageDescription` 필요
- [ ] 스크린샷: 6.9형(iPhone), 13형(iPad 선택), Android 휴대폰·태블릿
- [ ] 앱 설명에 **"각 지자체·기관의 공식 앱이 아님"** 문구 유지 (footer 에도 표기되어 있음)
- [ ] 콘텐츠 등급 설문: 광고 포함 → "예"
- [ ] 심사용 계정: **없음** (로그인 없는 앱) — 심사 메모에 "로그인·계정 없음, 서버 없음"이라고 적어 주면 빨리 통과합니다
- [ ] **Apple 4.2 (Minimum Functionality) 대비**: 웹 화면을 그대로 감싼 앱은 "웹사이트 재포장"으로 반려될 수 있습니다. 이미 오프라인 동작·자체 UI·로컬 기록이 있어 대부분 통과하지만, 반려되면 아래 같은 **네이티브 기능**을 하나 더 붙이면 좋습니다 — 햅틱(`@capacitor/haptics`, 스탬프 찍을 때 진동), 공유(`@capacitor/share`, 스탬프북 공유), 상태 알림(`@capacitor/local-notifications`, 일정 알림), 오프라인 안내 화면

---

## 5. 코드 수정 가이드

### 상태 저장 키

모든 기록은 `walking_passport_v1:` 접두사 + 아래 키로 저장됩니다.

| 키 | 내용 | 예 |
|---|---|---|
| `stamp:{길ID}:{코스번호}` | 스탬프 | `{"done":true,"date":"2026-12-17"}` |
| `plan:{길ID}:{코스번호}` | 일정 배정 | `{"day":2}` |
| `daynote:{일차}` | 일차 메모 | `{"memo":"숙소"}` |
| `prog:{길ID}:{코스번호}` | 진행 구간 표시 | `{"on":true}` |

길ID는 `h`(해파랑) `n`(남파랑) `s`(서해랑) `d`(DMZ) `o`(외씨버선) `j`(제주올레) `r`(지리산) `b`(바우길).

### 코스 정보 고치기

`www/index.html` 안 `const DATA = [...]` 한 줄에 376개 코스가 들어 있습니다. 형식:

```
["코스 이름", 거리km, "소요시간", 분, "난이도", "지역", "시작점", "종점", "비고"]
```

노선도 좌표는 `walks.js`, 시·군 경계는 `regions.js` 입니다. 코스를 추가하면 `walks.js` 의 노선/인증센터 좌표도 함께 넣어야 지도에 그려집니다.

`walks.js` 의 `WALK.geo[길ID][인증센터번호] = [위도, 경도]` 는 인증센터의 실제 좌표입니다(거리 계산·길찾기 링크용). 값이 없으면 노선도 좌표를 역투영해 대신 계산합니다. `WALK.geo` 의 항목이 빠지면 "내 주변 가까운 코스" 정확도가 1~3km 정도 떨어집니다.

### 같이 걷기 프로그램 데이터

`www/programs.js` 의 `PROGRAMS` 배열을 고치면 「같이 걷기」 탭에 바로 반영됩니다. 항목 형식:

```
{idx: 두루누비 trpIdx, title, sub, type: '길동무형'|'인증형'|'테마형'|'체류형'|'축제이벤트형',
 trails: ['해파랑길'|'남파랑길'|'서해랑길'|'DMZ 평화의 길'], region, section, days, hours, duration, people,
 fee: '표시용 참가비용', feeNote, feeKind: 'free'|'paid'|'unknown', benefit, note}
```

상세 링크는 `https://www.durunubi.kr/walk-program-detail.do?trpIdx={idx}` 로 자동 조립합니다. **두루누비 페이지에 실제로 적힌 내용만** 옮겨 적고, 최신 모집·일정은 공식 페이지에서 확인하라는 안내 문구를 화면에 유지하세요.

### 앱 이름·아이콘·스플래시

- 앱 이름: `capacitor.config.json` 의 `appName` + 네이티브 프로젝트의 표시 이름
- 아이콘/스플래시: `@capacitor/assets` 사용 권장
  ```powershell
  npm i -D @capacitor/assets
  # resources/icon.png(1024x1024), resources/splash.png(2732x2732) 준비 후
  npx capacitor-assets generate
  ```

---

## 6. 문제 해결

| 증상 | 원인 / 해결 |
|---|---|
| 앱을 열면 흰 화면 | `npx cap sync` 안 함 / `webDir` 불일치. `capacitor.config.json` 의 `webDir` 은 `www` |
| 고친 화면이 앱에 안 보임 | `npx cap sync` 후 재빌드. 그래도 안 되면 앱 삭제 후 재설치(캐시) |
| 광고가 안 나옴 | ① 실제 기기인지(에뮬레이터는 테스트 광고) ② `admob.js` 의 `USE_TEST_ADS` ③ 네이티브 앱 ID(`~`) 누락 ④ 앱을 새로 만든 직후엔 광고 게재까지 몇 시간 걸릴 수 있음 |
| 배너가 탭바를 가림 | `--adpad` 는 자동입니다. 크기 이벤트가 안 오는 기기면 `AdMob.getBannerSize()` 값을 `reserveSpace()` 로 직접 넣어 보세요 |
| 스탬프가 사라짐 | 앱 데이터를 지웠거나 재설치한 경우입니다. **여권 관리 → 가져오기** 로 백업 JSON을 복원하세요 |
| iOS 빌드에서 `Google-Mobile-Ads-SDK` 해석 실패 | Xcode > File > Packages > Reset Package Caches, 또는 `npx cap sync ios` 재실행 |

---

## 7. 계정·비용 정리

| 항목 | 비용 | 비고 |
|---|---|---|
| Google Play 개발자 등록 | 1회 $25 | 평생 |
| Apple Developer Program | 연 $99 | 매년 갱신 |
| AdMob | 무료 | 수익은 광고 실적에 따라 |
| Codemagic | 무료 티어 있음(월 빌드 시간 제한) | iOS 클라우드 빌드 |
| GitHub Pages | 무료 | 개인정보처리방침 호스팅 |

---

## 8. 원본과의 관계

- 원본 피클 미니앱: `walking-trails-app/` (읽기 전용, 손대지 않음)
- 이 프로젝트: `walking-passport-capacitor/` — 원본의 복사본에서 출발해 독립 앱으로 정리한 것
- 원본 미니앱을 고치면 이 앱에는 자동 반영되지 않습니다. 옮길 때는 `www/` 로 다시 복사하고 **상태 저장 부분(`STORE_NS`)** 과 admob 스크립트 태그만 다시 확인하세요.
