/* ============================================================================
   admob.js — 둘레길 길벗 / AdMob 하단 배너
   ----------------------------------------------------------------------------
   · Capacitor 네이티브 앱(iOS·Android)에서만 동작한다.
   · 브라우저·일반 웹(GitHub Pages 등)에서는 아무 것도 하지 않고 조용히 넘어간다.
   · 광고가 뜨지 않거나 오류가 나도 앱 화면은 그대로 동작한다(모든 호출을 try/catch로 감쌈).

   ▶ 실제 광고로 바꾸는 곳은 아래 [광고 ID 설정] 한 군데뿐이다.
   ============================================================================ */
(function () {
  'use strict';

  /* ---------------- [광고 ID 설정] ---------------- */
  // 1) AdMob 콘솔(https://admob.google.com)에서 앱을 만들고 '배너' 광고 단위를 만든다.
  // 2) 아래 REAL_BANNER 의 iOS / Android 값을 발급받은 광고 단위 ID로 바꾼다.
  // 3) 해당 플랫폼의 USE_TEST_ADS 를 false 로 바꾼다.
  //    (실제 ID가 없는 플랫폼은 반드시 true 로 두세요. 내 광고를 계속 누르면 계정이 정지될 수 있습니다.)
  //
  // 현재 상태 (2026-12-18):
  //   · android — 실제 AdMob ID 적용 완료 → USE_TEST_ADS.android = false (실제 광고)
  //   · ios     — 아직 실제 ID 미발급 → USE_TEST_ADS.ios = true (Google 테스트 광고 유지)
  //               실제 iOS 앱 ID·배너 ID를 발급받으면 REAL_BANNER.ios 와 USE_TEST_ADS.ios 를 함께 바꾼다.
  var USE_TEST_ADS = {
    ios:     true,
    android: false
  };

  var REAL_BANNER = {
    ios:     'ca-app-pub-0000000000000000/0000000000',  // ← iOS 배너 광고 단위 ID (아직 미발급)
    android: 'ca-app-pub-3077895235387863/8182362756'   // ← Android 배너 광고 단위 ID (실제 발급분)
  };

  // Google 공식 테스트 배너 ID (앵커드 적응형) — 개발 중에는 절대 바꾸지 마세요.
  // 고정 크기 배너로 바꿀 경우: iOS …/2934735716, Android …/6300978111
  var TEST_BANNER = {
    ios:     'ca-app-pub-3940256099942544/2435281174',
    android: 'ca-app-pub-3940256099942544/9214589741'
  };
  /* ------------------------------------------------ */

  function isNative() {
    try {
      return !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());
    } catch (e) { return false; }
  }

  function platform() {
    try {
      if (window.Capacitor && window.Capacitor.getPlatform) return window.Capacitor.getPlatform();
      return 'web';
    } catch (e) { return 'web'; }
  }

  function useTestAds() {
    return platform() === 'ios' ? !!USE_TEST_ADS.ios : !!USE_TEST_ADS.android;
  }

  function bannerId() {
    if (useTestAds()) return platform() === 'ios' ? TEST_BANNER.ios : TEST_BANNER.android;
    return platform() === 'ios' ? REAL_BANNER.ios : REAL_BANNER.android;
  }

  /* 광고 높이만큼 화면 아래 여백을 비켜 준다(index.html 의 --adpad).
     탭바·토스트·바텀시트가 배너에 가리지 않는다. */
  function reserveSpace(px) {
    var v = Math.max(0, Math.round(px || 0));
    document.documentElement.style.setProperty('--adpad', v ? v + 'px' : '0px');
  }

  function getPlugin() {
    if (!isNative()) return null;
    try {
      // 플러그인을 번들러 없이(순수 HTML) 쓰는 경우: Capacitor 전역의 registerPlugin 사용
      if (window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.AdMob) {
        return window.Capacitor.Plugins.AdMob;
      }
      if (window.Capacitor && window.Capacitor.registerPlugin) {
        return window.Capacitor.registerPlugin('AdMob');
      }
    } catch (e) { /* 아래에서 null 반환 */ }
    return null;
  }

  var started = false;
  var attempts = 0;

  async function startAdMob() {
    if (started || !isNative()) return;
    var AdMob = getPlugin();
    if (!AdMob) return;
    started = true;

    try {
      // 1) (유럽 등) 동의가 필요한 지역이면 UMP 동의 화면을 띄운다. 한국에서는 보통 필요 없음.
      try {
        if (typeof AdMob.requestConsentInfo === 'function') {
          var info = await AdMob.requestConsentInfo();
          if (info && info.isConsentFormAvailable && info.status === 'REQUIRED' && typeof AdMob.showConsentForm === 'function') {
            info = await AdMob.showConsentForm();
          }
          if (info && info.canRequestAds === false) {
            started = false;
            return; // 동의가 준비되지 않았으면 광고를 띄우지 않는다
          }
        }
      } catch (e) { /* 동의 플러그인 미지원/오류 → 광고는 그대로 시도 */ }

      // 2) SDK 초기화
      await AdMob.initialize({ initializeForTesting: useTestAds() });

      // 3) 배너 크기 변화 → 하단 여백 반영
      try {
        AdMob.addListener('bannerAdSizeChanged', function (size) {
          var h = size && (size.height || (size.size && size.size.height)) || 0;
          reserveSpace(h);
        });
        AdMob.addListener('bannerAdLoaded', function () {
          if (typeof AdMob.getBannerSize === 'function') {
            AdMob.getBannerSize().then(function (s) { reserveSpace(s && s.height); }).catch(function () {});
          }
        });
        AdMob.addListener('bannerAdFailedToLoad', function () { reserveSpace(0); });
      } catch (e) {}

      // 4) 하단 고정 배너 표시
      await AdMob.showBanner({
        adId: bannerId(),
        adSize: 'ADAPTIVE_BANNER',
        position: 'BOTTOM_CENTER',
        margin: 0,
        isTesting: useTestAds()
      });
    } catch (e) {
      // 광고 실패는 앱 동작에 영향이 없어야 한다
      started = false;
      if (window.console && console.warn) console.warn('[admob] banner skipped:', e && e.message ? e.message : e);
      // 네트워크 순단 등으로 한 번 실패하면 20초 뒤 한 번만 다시 시도
      attempts++;
      if (attempts < 2) setTimeout(function () { startAdMob(); }, 20000);
    }
  }

  // 앱 화면이 그려진 뒤(=첫 탭 렌더 후) 조용히 시작
  function boot() {
    if (!isNative()) return; // 웹에서는 아무 동작도 하지 않는다
    setTimeout(function () { startAdMob(); }, 800);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot, { once: true });
  } else {
    boot();
  }

  // 필요할 때 직접 호출할 수 있게 남겨 둔다
  window.WalkingAdMob = { show: startAdMob, reserveSpace: reserveSpace };
})();
