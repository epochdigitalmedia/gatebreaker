// =========================================================================
// CRAZYGAMES SDK v3 ADAPTER — Midgame, Rewarded, Responsive Banners & QA
// =========================================================================

const PREVIEW_ADS = new URLSearchParams(window.location.search).get('preview_ads') === '1';

export class CrazyGamesBridge {
  constructor() {
    this.sdk = null;
    this.initialized = false;
    this.env = 'disabled'; // 'crazygames' | 'local' | 'disabled'
    this.gameplayActive = false;
    this.adInProgress = false;
    this.onMuteChange = null;
  }

  get isLiveOrLocalSDK() {
    return this.initialized && this.sdk && (this.env === 'crazygames' || this.env === 'local');
  }

  get shouldShowBannerSlots() {
    return PREVIEW_ADS || (this.initialized && (this.env === 'crazygames' || this.env === 'local'));
  }

  async init(onMuteChange = null) {
    this.onMuteChange = onMuteChange;
    if (typeof window === 'undefined' || !window.CrazyGames || !window.CrazyGames.SDK) {
      this.env = 'disabled';
      this._applyBannerVisibility();
      return;
    }
    try {
      this.sdk = window.CrazyGames.SDK;
      await this.sdk.init();
      this.initialized = true;
      this.env = this.sdk.environment || 'local';

      // Sync CrazyGames platform muteAudio setting
      try {
        const settings = this.sdk.game && this.sdk.game.settings;
        if (settings && typeof settings.muteAudio === 'boolean' && this.onMuteChange) {
          this.onMuteChange(settings.muteAudio);
        }
        if (this.sdk.game && typeof this.sdk.game.addSettingsChangeListener === 'function') {
          this.sdk.game.addSettingsChangeListener((newSettings) => {
            if (typeof newSettings.muteAudio === 'boolean' && this.onMuteChange) {
              this.onMuteChange(newSettings.muteAudio);
            }
          });
        }
      } catch (_) {}
    } catch (err) {
      console.warn('[CrazyGames] SDK init skipped (outside portal):', err);
      this.env = 'disabled';
    }
    this._applyBannerVisibility();
  }

  _applyBannerVisibility() {
    const show = this.shouldShowBannerSlots;
    document.documentElement.classList.toggle('cg-ads-active', show);
    // Only draw fallback preview cards when CrazyGames SDK itself isn't rendering banners!
    if (PREVIEW_ADS && this.env === 'disabled') {
      document.querySelectorAll('.ad-slot').forEach((el) => {
        if (!el.dataset.previewRendered) {
          el.dataset.previewRendered = '1';
          const label = el.dataset.label || 'CRAZYGAMES BANNER';
          el.innerHTML = `<div class="ad-preview-box"><span>AD SLOT</span><b>${label}</b><small>CrazyGames SDK v3</small></div>`;
        }
      });
    }
  }

  loadingStart() {
    try {
      if (this.initialized && this.sdk?.game?.loadingStart) {
        this.sdk.game.loadingStart();
      }
    } catch (_) {}
  }

  loadingStop() {
    try {
      if (this.initialized && this.sdk?.game?.loadingStop) {
        this.sdk.game.loadingStop();
      }
    } catch (_) {}
  }

  gameplayStart() {
    if (this.gameplayActive) return;
    this.gameplayActive = true;
    try {
      if (this.initialized && this.sdk?.game?.gameplayStart) {
        this.sdk.game.gameplayStart();
      }
    } catch (_) {}
  }

  gameplayStop() {
    if (!this.gameplayActive) return;
    this.gameplayActive = false;
    try {
      if (this.initialized && this.sdk?.game?.gameplayStop) {
        this.sdk.game.gameplayStop();
      }
    } catch (_) {}
  }

  happytime() {
    try {
      if (this.initialized && this.sdk?.game?.happytime) {
        this.sdk.game.happytime();
      }
    } catch (_) {}
  }

  async requestBanners(containerIds = []) {
    this._applyBannerVisibility();
    if (!this.initialized || !this.sdk?.banner?.requestResponsiveBanner) return;
    if (this.env === 'disabled') return;

    for (const id of containerIds) {
      const el = document.getElementById(id);
      if (!el) continue;
      const rect = el.getBoundingClientRect();
      if (rect.width < 100 || rect.height < 45) continue; // Only request when container is visibly sized!
      try {
        await this.sdk.banner.requestResponsiveBanner(id);
      } catch (err) {
        console.warn(`[CrazyGames] Banner ${id} unfilled:`, err);
      }
    }
  }

  clearBanners() {
    try {
      if (this.initialized && this.sdk?.banner?.clearAllBanners) {
        this.sdk.banner.clearAllBanners();
      }
    } catch (_) {}
  }

  requestMidgameAd({ onPause, onResume, onDone }) {
    if (this.adInProgress) {
      if (onDone) onDone();
      return;
    }

    // Preview mode (?preview_ads=1) lets you test the Stage Cleared 10s skippable ad UX locally!
    if (PREVIEW_ADS && this.env !== 'crazygames') {
      this._runPreviewVideoAd('STAGE CLEARED · SPONSORED VIDEO', 10, { onPause, onResume, onDone });
      return;
    }

    if (!this.isLiveOrLocalSDK || !this.sdk?.ad?.requestAd) {
      if (onDone) onDone();
      return;
    }

    this.adInProgress = true;
    this.gameplayStop();
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      this.adInProgress = false;
      if (onResume) onResume();
      if (onDone) onDone();
    };

    try {
      this.sdk.ad.requestAd('midgame', {
        adStarted: () => {
          if (onPause) onPause();
        },
        adFinished: () => finish(),
        adError: () => finish()
      });
    } catch (_) {
      finish();
    }
  }

  requestRewardedAd({ onPause, onResume, onReward, onFail }) {
    if (this.adInProgress) return;

    if (PREVIEW_ADS && this.env !== 'crazygames') {
      this._runPreviewVideoAd('REWARDED VIDEO AD', 10, {
        onPause,
        onResume,
        onDone: onReward
      });
      return;
    }

    if (!this.isLiveOrLocalSDK || !this.sdk?.ad?.requestAd) {
      if (onFail) onFail('Ad unavailable outside CrazyGames');
      return;
    }

    this.adInProgress = true;
    this.gameplayStop();
    let settled = false;
    const finish = (granted, reason = '') => {
      if (settled) return;
      settled = true;
      this.adInProgress = false;
      if (onResume) onResume();
      if (granted) {
        if (onReward) onReward();
      } else if (onFail) {
        onFail(reason || 'No ad available right now');
      }
    };

    try {
      this.sdk.ad.requestAd('rewarded', {
        adStarted: () => {
          if (onPause) onPause();
        },
        adFinished: () => finish(true),
        adError: (_err, data) => finish(false, data?.message || 'No ad available right now')
      });
    } catch (_) {
      finish(false, 'Ad failed to load');
    }
  }

  // Local preview modal (?preview_ads=1) simulating CrazyGames' 10-second video ad + Skip button!
  _runPreviewVideoAd(title, seconds, { onPause, onResume, onDone }) {
    this.adInProgress = true;
    this.gameplayStop();
    if (onPause) onPause();

    const overlay = document.createElement('div');
    overlay.id = 'cgPreviewAdOverlay';
    overlay.style.cssText =
      'position:fixed;inset:0;z-index:999;background:rgba(4,8,18,0.94);display:flex;align-items:center;justify-content:center;padding:16px;font-family:system-ui,sans-serif;color:#fff;';
    overlay.innerHTML = `
      <div style="width:min(560px,94vw);background:#0f172a;border:2px solid #38e8ff;border-radius:20px;padding:24px;text-align:center;box-shadow:0 24px 60px rgba(0,0,0,0.7);">
        <div style="font-size:11px;font-weight:900;letter-spacing:0.14em;color:#fde047;margin-bottom:8px;">CRAZYGAMES SDK v3 · AD BREAK PREVIEW</div>
        <div style="font-size:20px;font-weight:950;margin-bottom:14px;">${title}</div>
        <div style="height:210px;border-radius:14px;background:linear-gradient(135deg,#1e293b,#0b1325);border:1px dashed rgba(56,232,255,0.45);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;margin-bottom:16px;">
          <div style="font-size:38px;">🎬</div>
          <div style="font-size:14px;font-weight:800;color:#7be8ff;">CrazyGames Skippable Video Player</div>
          <div style="font-size:12px;color:#94a3b8;max-width:340px;">On CrazyGames, this plays a live 10–20s video ad &amp; auto-mutes game SFX.</div>
        </div>
        <button id="cgPreviewSkipBtn" disabled style="padding:12px 28px;border-radius:12px;border:none;font-size:14px;font-weight:900;background:#334155;color:#cbd5e1;cursor:not-allowed;">
          SKIP IN ${seconds}s
        </button>
      </div>
    `;
    document.body.appendChild(overlay);

    let left = seconds;
    const btn = overlay.querySelector('#cgPreviewSkipBtn');
    const iv = setInterval(() => {
      left--;
      if (left <= 0) {
        clearInterval(iv);
        btn.disabled = false;
        btn.textContent = 'SKIP / CONTINUE TO UPGRADE ▶';
        btn.style.background = 'linear-gradient(135deg,#38e8ff,#2589ff)';
        btn.style.color = '#061529';
        btn.style.cursor = 'pointer';
      } else {
        btn.textContent = `SKIP IN ${left}s`;
      }
    }, 1000);

    btn.onclick = () => {
      if (btn.disabled) return;
      clearInterval(iv);
      overlay.remove();
      this.adInProgress = false;
      if (onResume) onResume();
      if (onDone) onDone();
    };
  }
}
