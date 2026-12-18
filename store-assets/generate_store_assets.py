#!/usr/bin/env python3
"""대한민국 걷기 여행권 — 앱 아이콘 · 스플래시 · 스토어 에셋 생성 스크립트

원본 아이콘: downloads/icon-v7-korea-stamp-duo.png (1024x1024, 사용자가 최종 선택한
             «한반도 + 두 사람 + 여권 스탬프 링» 아이콘)
실행 위치:   아무 곳에서나  `python3 store-assets/generate_store_assets.py`
필요 패키지: Pillow, numpy, opencv-python(cv2)

이 스크립트가 하는 일
  - store-assets/            : 원본 아이콘(1024), Google Play 512 아이콘, 스플래시 마스터(2732)
  - android/.../mipmap-*/    : ic_launcher.png (레거시 사각), ic_launcher_round.png (원형),
                               ic_launcher_foreground.png (어댑티브 전경 · 안전영역 66dp)
  - android/.../drawable*/   : splash.png (스플래시 마스터를 각 밀도 크기에 맞게 잘라 채움)
  - ios/.../Assets.xcassets  : AppIcon-512@2x.png (1024, 알파 없음 RGB),
                               Splash.imageset/splash-2732x2732*.png
  - www/favicon.png          : 192x192 파비콘

색 규칙
  - 아이콘 배경/모서리 색은 원본 가장자리(8px 띠) 픽셀 평균에서 잰 값
    (27.2, 100.1, 106.1) → #1B646A (27, 100, 106). 스플래시·전경 배경도 같은 단색.
  - 원본 그림(바깥 스탬프 링 포함)은 중심 (511.2, 511.3), 지름 약 808px(캔버스의 78.9%)의
    원 안에 들어간다. 원 밖은 배경 단색과 거의 같으므로, 바깥 스탬프 링 바깥쪽에서
    부드럽게 잘라내(원형 페더) 단색 배경 위에 정중앙 배치한다 → 사각 이음매 없음.
  - 어댑티브 아이콘: 캔버스 108dp 중 안전영역(지름 66dp 원) 안에 바깥 스탬프 링(최소 외접원)
    전체가 1픽셀도 잘리지 않도록 그림 지름을 64dp(66dp의 1dp 여유)로 축소·중앙 정렬.
  - 원형 아이콘(ic_launcher_round)도 같은 기준으로 그림 지름을 아이콘 지름의 88.9%(= 64/72)로.
  - 스플래시(2732x2732): 그림(최소 외접원) 지름을 캔버스의 35%로 중앙 배치.
"""
from pathlib import Path

import cv2
import numpy as np
from PIL import Image, ImageDraw

HERE = Path(__file__).resolve().parent          # walking-passport-capacitor/store-assets
ROOT = HERE.parent                              # walking-passport-capacitor
SRC_NAME = "icon-v7-korea-stamp-duo.png"
SRC = ROOT.parent / "downloads" / SRC_NAME
FALLBACK_SRC = HERE / "icon-1024.png"           # 워크스페이스 밖에서 돌릴 때는 함께 커밋된 원본을 쓴다

BG = (27, 100, 106)          # #1B646A — 원본 가장자리 픽셀 평균 (27.2, 100.1, 106.1) 반올림
BG_HEX = "#1B646A"

# 어댑티브 아이콘: 캔버스 108dp 중 그림(최소 외접원) 지름을 64dp로 → 안전영역(66dp) 안에 1dp 여유
ADAPTIVE_SAFE_DP = 66.0      # 안전영역 지름
ADAPTIVE_ART_DP = 64.0       # 그림 지름 (66dp 안에 들어가도록 1dp 여유)
ADAPTIVE_CANVAS_DP = 108.0
# 원형 아이콘: 그림 지름을 아이콘 지름의 88.9%(= 64/72, 어댑티브와 같은 비율)로
ROUND_ART_FRAC = 0.8889
# 스플래시(2732x2732): 그림 최소 외접원 지름을 캔버스의 35%로 (가운데 배치)
SPLASH_SIZE = 2732
SPLASH_ART_FRAC = 0.35

ANDROID_RES = ROOT / "android" / "app" / "src" / "main" / "res"
ANDROID_VALUES_BG = ANDROID_RES / "values" / "ic_launcher_background.xml"
IOS_ASSETS = ROOT / "ios" / "App" / "App" / "Assets.xcassets"
WWW = ROOT / "www"


def load_icon(src_path):
    src = Image.open(src_path).convert("RGB")
    if src.size != (1024, 1024):
        raise SystemExit(f"원본 아이콘은 1024x1024 이어야 합니다: {src.size}")
    return src


def measure_edge_color(src):
    """원본 가장자리 8px 띠의 평균 RGB — 배경 단색의 실제 측정값."""
    a = np.asarray(src).astype(np.float64)
    e = 8
    band = np.concatenate([
        a[:e].reshape(-1, 3), a[-e:].reshape(-1, 3),
        a[:, :e].reshape(-1, 3), a[:, -e:].reshape(-1, 3),
    ], axis=0)
    return band.mean(axis=0)


def art_circle(src):
    """그림(배경 제외: 스탬프 링·파도·한반도)의 최소 외접원 (cx, cy, r) — 안티에일리어싱 가장자리 포함."""
    arr = np.asarray(src).astype(np.int16)
    diff = np.abs(arr - np.array(BG, dtype=np.int16)).max(axis=2)
    mask = (diff > 18).astype(np.uint8)
    mask = cv2.dilate(mask, np.ones((5, 5), np.uint8))      # 부드러운 가장자리까지 포함
    ys, xs = np.nonzero(mask)
    pts = np.column_stack([xs, ys]).astype(np.float32)
    (cx, cy), r = cv2.minEnclosingCircle(pts)
    return float(cx), float(cy), float(r), mask


def make_emblem(src, cx, cy, r):
    """그림 원 주변을 부드럽게 잘라낸 RGBA 정사각 크롭(emb, ox, oy) 반환.

    ox, oy = 크롭 안에서 그림 원의 중심 위치(px). 크롭 테두리는 배경 단색과 거의 같은
    영역이라 페더가 단색 배경 위에서 이음매 없이 이어진다.
    """
    arr = np.asarray(src).astype(np.float32)
    h, w = arr.shape[:2]
    r_cut = r + 12.0            # 바깥 스탬프 링(외접원) 밖의 배경 영역
    feather = 8.0               # 배경 안에서의 부드러운 페더 폭
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    dist = np.hypot(xx - cx, yy - cy)
    alpha = np.clip((r_cut - dist) / feather, 0.0, 1.0)
    rgba = np.dstack([arr, np.rint(alpha * 255.0)]).astype(np.uint8)

    half = int(np.ceil(r_cut)) + 1
    x0, y0 = int(round(cx)) - half, int(round(cy)) - half
    x1, y1 = x0 + 2 * half, y0 + 2 * half
    if x0 < 0 or y0 < 0 or x1 > w or y1 > h:
        raise SystemExit(f"그림 원 크롭이 원본을 벗어납니다: ({x0},{y0})-({x1},{y1})")
    emb = Image.fromarray(rgba[y0:y1, x0:x1], "RGBA")
    return emb, cx - x0, cy - y0


def place_emblem(emb, ox, oy, art_r, size, art_diam_frac):
    """한 변이 size 인 정사각 캔버스(BG 단색) 정중앙에 그림 최소 외접원이 오도록 축소해 얹는다."""
    scale = art_diam_frac * size / (2.0 * art_r)
    ew, eh = emb.size
    sw, sh = max(1, int(round(ew * scale))), max(1, int(round(eh * scale)))
    art = emb.resize((sw, sh), Image.LANCZOS)

    left = int(round(size / 2.0 - ox * scale))
    top = int(round(size / 2.0 - oy * scale))
    pad = max(0, -left, -top, left + sw - size, top + sh - size) + 2
    big = Image.new("RGBA", (size + 2 * pad, size + 2 * pad), BG + (255,))
    big.alpha_composite(art, (pad + left, pad + top))
    return big.crop((pad, pad, pad + size, pad + size))


def save_png(img, path, mode=None):
    path.parent.mkdir(parents=True, exist_ok=True)
    if mode is not None:
        img = img.convert(mode)
    img.save(path, "PNG", optimize=True)
    return path


def cover_resize(img, w, h):
    """비율 유지하며 꽉 채우고(cover) 가운데를 w x h 로 잘라낸다 — 늘어남 없음."""
    sw, sh = img.size
    s = max(w / sw, h / sh)
    nw, nh = max(w, int(round(sw * s))), max(h, int(round(sh * s)))
    r = img.resize((nw, nh), Image.LANCZOS)
    l, t = (nw - w) // 2, (nh - h) // 2
    return r.crop((l, t, l + w, t + h))


def round_icon(emb, ox, oy, art_r, size):
    """원형 아이콘: 정사각(size)으로 가운데 정렬해 그린 뒤 원형 알파 마스크(4x 슈퍼샘플)."""
    ss = 4
    big = size * ss
    icon = place_emblem(emb, ox, oy, art_r, big, ROUND_ART_FRAC)
    mask = Image.new("L", (big, big), 0)
    ImageDraw.Draw(mask).ellipse((0, 0, big - 1, big - 1), fill=255)
    icon.putalpha(mask)
    return icon.resize((size, size), Image.LANCZOS)


def update_android_bg_xml():
    """values/ic_launcher_background.xml 의 색을 측정된 배경 HEX 로 맞춘다."""
    if not ANDROID_VALUES_BG.exists():
        print("  (values/ic_launcher_background.xml 없음 — 건너뜀)")
        return
    import re
    text = ANDROID_VALUES_BG.read_text(encoding="utf-8")
    new = re.sub(r'(<color name="ic_launcher_background">)#[0-9A-Fa-f]{6,8}(</color>)',
                 rf'\g<1>{BG_HEX}\g<2>', text)
    if new != text:
        ANDROID_VALUES_BG.write_text(new, encoding="utf-8")
        print(f"  values/ic_launcher_background.xml → {BG_HEX}")
    else:
        print(f"  values/ic_launcher_background.xml 이미 {BG_HEX}")


def main():
    src_path = SRC if SRC.exists() else FALLBACK_SRC
    src = load_icon(src_path)
    measured = measure_edge_color(src)
    print(f"원본 아이콘: {src_path}")
    print(f"가장자리 8px 띠 평균: ({measured[0]:.2f}, {measured[1]:.2f}, {measured[2]:.2f})"
          f"  → 배경 {BG} = {BG_HEX}")
    if np.abs(measured - np.array(BG, dtype=np.float64)).max() > 3.0:
        print("  경고: 측정값이 스크립트 BG 상수와 3 이상 차이 — BG/BG_HEX 를 다시 확인할 것")

    cx, cy, art_r, _ = art_circle(src)
    print(f"그림 최소 외접원: 중심 ({cx:.1f}, {cy:.1f}) 지름 {2*art_r:.1f}px "
          f"({2*art_r/1024*100:.1f}% of 1024)")
    emb, ox, oy = make_emblem(src, cx, cy, art_r)

    # ---------------------------------------------------------------- store-assets
    store = HERE
    save_png(src, store / "icon-1024.png", "RGB")
    save_png(src.resize((512, 512), Image.LANCZOS), store / "playstore-icon-512.png", "RGB")
    splash = place_emblem(emb, ox, oy, art_r, SPLASH_SIZE, SPLASH_ART_FRAC).convert("RGB")
    save_png(splash, store / "splash-2732x2732.png", "RGB")
    print("\n[store-assets]")
    for n in ("icon-1024.png", "playstore-icon-512.png", "splash-2732x2732.png"):
        p = store / n
        im = Image.open(p)
        print(f"  {n}: {im.size} {im.mode} {p.stat().st_size:,}B  배경 {BG_HEX}")

    # ---------------------------------------------------------------- Android mipmap
    print("\n[Android mipmap]")
    mipmap_dirs = []
    for d in sorted(ANDROID_RES.iterdir()):
        if d.is_dir() and d.name.startswith("mipmap-") and d.name != "mipmap-anydpi-v26":
            mipmap_dirs.append(d)
    for d in mipmap_dirs:
        # 기존 파일 크기를 그대로 기준으로 삼는다 (mdpi 48/108 ... xxxhdpi 192/432)
        fg_path = d / "ic_launcher_foreground.png"
        sq_path = d / "ic_launcher.png"
        rd_path = d / "ic_launcher_round.png"
        sizes = {}
        for p in (fg_path, sq_path, rd_path):
            if p.exists():
                sizes[p.name] = Image.open(p).size[0]
        if "ic_launcher.png" in sizes:
            n = sizes["ic_launcher.png"]
            icon_sq = src.resize((n, n), Image.LANCZOS).convert("RGBA")
            save_png(icon_sq, sq_path)
            print(f"  {d.name}/ic_launcher.png: {n}x{n} {icon_sq.mode} (원본 꽉 채움)")
        if "ic_launcher_round.png" in sizes:
            n = sizes["ic_launcher_round.png"]
            icon_rd = round_icon(emb, ox, oy, art_r, n)
            save_png(icon_rd, rd_path)
            print(f"  {d.name}/ic_launcher_round.png: {n}x{n} {icon_rd.mode} "
                  f"(원형 · 그림 지름 {ROUND_ART_FRAC:.1%})")
        if "ic_launcher_foreground.png" in sizes:
            n = sizes["ic_launcher_foreground.png"]
            frac = ADAPTIVE_ART_DP / ADAPTIVE_CANVAS_DP
            fg = place_emblem(emb, ox, oy, art_r, n, frac)   # RGBA, 불투명
            save_png(fg, fg_path)
            # 검증: 그림 원 반지름(px)과 66dp 안전원 반지름(px) 비교
            art_px = ADAPTIVE_ART_DP / ADAPTIVE_CANVAS_DP * n / 2.0
            safe_px = ADAPTIVE_SAFE_DP / ADAPTIVE_CANVAS_DP * n / 2.0
            print(f"  {d.name}/ic_launcher_foreground.png: {n}x{n} {fg.mode} "
                  f"(그림 지름 {ADAPTIVE_ART_DP:.0f}dp ≤ 안전원 {ADAPTIVE_SAFE_DP:.0f}dp · "
                  f"그림 반지름 {art_px:.1f}px / 안전원 반지름 {safe_px:.1f}px → 여유 {safe_px-art_px:.1f}px)")
    update_android_bg_xml()

    # ---------------------------------------------------------------- Android splash
    print("\n[Android splash]")
    for p in sorted(ANDROID_RES.glob("drawable*/splash.png")):
        w, h = Image.open(p).size
        img = cover_resize(splash, w, h)
        save_png(img, p, "RGB")
        print(f"  {p.relative_to(ANDROID_RES)}: {w}x{h} RGB")

    # ---------------------------------------------------------------- iOS
    print("\n[iOS]")
    appicon = IOS_ASSETS / "AppIcon.appiconset" / "AppIcon-512@2x.png"
    save_png(src, appicon, "RGB")             # 알파 없음(RGB) — App Store 필수
    print(f"  AppIcon.appiconset/AppIcon-512@2x.png: {Image.open(appicon).size} {Image.open(appicon).mode}")
    for name in ("splash-2732x2732.png", "splash-2732x2732-1.png", "splash-2732x2732-2.png"):
        p = IOS_ASSETS / "Splash.imageset" / name
        save_png(splash, p, "RGB")
        print(f"  Splash.imageset/{name}: {Image.open(p).size} {Image.open(p).mode}")

    # ---------------------------------------------------------------- Web favicon
    fav = WWW / "favicon.png"
    save_png(src.resize((192, 192), Image.LANCZOS), fav, "RGB")
    print(f"\n[Web] www/favicon.png: {Image.open(fav).size} {Image.open(fav).mode} {fav.stat().st_size:,}B")


if __name__ == "__main__":
    main()
