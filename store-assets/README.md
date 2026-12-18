# store-assets — 「둘레길 길벗」 앱 아이콘 · 스플래시 · 스토어 제출용 이미지

원본 아이콘: `downloads/icon-v7-korea-stamp-duo.png` (1024×1024, 사용자가 최종 선택한 «한반도 + 걷는 두 사람 + 여권 스탬프 링» 아이콘 — 앱 이름 「둘레길 길벗」)
배경/모서리 색: **`#1B646A`** (원본 가장자리 8px 띠 픽셀 평균 27.2, 100.1, 106.1 → 27, 100, 106)

| 파일 | 규격 | 쓰는 곳 |
|---|---|---|
| `icon-1024.png` | 1024×1024 RGB PNG (알파 없음) | iOS App Store 1024 아이콘 원본 |
| `playstore-icon-512.png` | 512×512 RGB PNG (알파 없음) | Google Play Console 등록용 아이콘 (`downloads/playstore-icon-512.png`에도 복사) |
| `splash-2732x2732.png` | 2732×2732 RGB PNG · `#1B646A` 단색 위 중앙에 스탬프 링(지름 35%) | iOS `Splash.imageset`, Android `drawable*/splash.png` 원본 |
| `generate_store_assets.py` | — | 위 파일과 Android/iOS/웹 에셋을 한 번에 다시 만드는 스크립트 |
| `store-listing.md` | — | Google Play Console 등록용 앱 이름·짧은 설명·자세한 설명 문구 초안 |

## 다시 만들기

```bash
python3 store-assets/generate_store_assets.py   # Pillow · numpy · opencv-python 필요
```

원본(`../../downloads/icon-v7-korea-stamp-duo.png`)이 없으면 함께 커밋된 `store-assets/icon-1024.png` 를 원본으로 씁니다.

## 적용 위치와 규격 메모

- **원본 그림의 범위**: 바깥 스탬프 링 전체(파도·해·한반도 포함)의 최소 외접원은 중심 (511, 511), 지름 약 813px(1024의 79.4%). 원 밖은 배경 단색과 거의 같아, 원 바깥쪽에서 부드럽게 잘라(원형 페더) 단색 배경 위에 정중앙 배치합니다 → 사각 이음매 없음.
- **Android 어댑티브 아이콘** (`mipmap-*/ic_launcher_foreground.png`, 108·162·216·324·432px = 108dp의 mdpi~xxxhdpi)
  - 캔버스 108dp 중 **안전영역(지름 66dp 원) 안에 바깥 스탬프 링 전체**가 1픽셀도 잘리지 않도록, 그림 최소 외접원 지름을 **64dp**(안전원 66dp 대비 1dp 여유)로 축소해 중앙 정렬했습니다.
  - 배경은 `values/ic_launcher_background.xml` = `#1B646A` (전경 PNG도 같은 색으로 꽉 채움, 알파 255).
- **Android 레거시** `mipmap-*/ic_launcher.png` (48~192px) — 원본 아이콘을 그대로 꽉 채운 사각형(RGBA, 불투명).
- **Android 원형** `mipmap-*/ic_launcher_round.png` — 그림 지름을 아이콘 지름의 88.9%(= 64/72)로 중앙 정렬한 뒤 원형 알파 마스크(4× 슈퍼샘플).
- **Android 스플래시** `drawable/splash.png`, `drawable-land-*/`, `drawable-port-*/` — 스플래시 원본을 각 밀도 크기에 비율 유지(cover)로 잘라 채움.
- **iOS** `Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png` — 1024×1024 **RGB(알파 없음)**. App Store는 알파 채널이 있는 아이콘을 거부합니다.
- **iOS** `Assets.xcassets/Splash.imageset/splash-2732x2732*.png` — 3개 파일 모두 같은 2732×2732 RGB.
- **웹** `www/favicon.png` — 192×192 RGB, `www/index.html`·`www/privacy.html` 의 `<link rel="icon">` 에 연결. `android/app/src/main/assets/public/`·`ios/App/App/public/` 에도 같은 파일 복사.
