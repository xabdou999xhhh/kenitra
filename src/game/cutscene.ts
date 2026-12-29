/**
 * Fullscreen Cutscene Hook
 * Ready for <video playsinline> intro, chase, deep-hole, capture, and win cutscenes.
 * Calling playCutscene('', cb) immediately invokes onComplete().
 */

import type { DeathCause, EndReason } from './types';

export interface EndingCutsceneMeta {
  key: 'win' | 'deep' | 'catchup' | 'bwin' | 'bdie' | 'bdeep';
  src: string;
  title: string;
  accent: string;
}

export function getAliEndingCutscene(
  endReason: EndReason | null,
  deathCause: DeathCause | null,
): EndingCutsceneMeta {
  if (endReason === 'ali_won') {
    return {
      key: 'win',
      src: '/assets/cutscenes/win.mp4',
      title: 'نجا Ali!',
      accent: '#06B68B',
    };
  }
  if (deathCause === 'open_manhole') {
    return {
      key: 'deep',
      src: '/assets/cutscenes/deep.mp4',
      title: 'سقوط في الحفرة',
      accent: '#FFC21A',
    };
  }
  return {
    key: 'catchup',
    src: '/assets/cutscenes/catchup.mp4',
    title: 'أمسك به Blevarko',
    accent: '#E6002E',
  };
}

export function getBlevarkoEndingCutscene(
  endReason: EndReason | null,
  deathCause: DeathCause | null,
): EndingCutsceneMeta {
  if (endReason === 'caught_ali') {
    return {
      key: 'bwin',
      src: '/assets/cutscenes/bwin.mp4',
      title: 'قضى Blevarko على Ali!',
      accent: '#06B68B',
    };
  }
  if (deathCause === 'open_manhole') {
    return {
      key: 'bdeep',
      src: '/assets/cutscenes/bdeep.mp4',
      title: 'سقوط في الحفرة',
      accent: '#FFC21A',
    };
  }
  return {
    key: 'bdie',
    src: '/assets/cutscenes/bdie.mp4',
    title: 'سقط Blevarko',
    accent: '#E6002E',
  };
}

export function playCutscene(src: string, onComplete: () => void): () => void {
  if (!src || typeof document === 'undefined') {
    onComplete();
    return () => {};
  }

  const overlay = document.createElement('div');
  overlay.style.cssText =
    'position:fixed;inset:0;z-index:9999;background:#0D0D11;display:flex;align-items:center;justify-content:center;touch-action:none;';

  const video = document.createElement('video');
  video.src = src;
  video.playsInline = true;
  video.autoplay = true;
  video.muted = false;
  video.setAttribute('playsinline', '');
  video.setAttribute('webkit-playsinline', '');
  video.style.cssText = 'width:100%;height:100%;object-fit:cover;';

  const skipBtn = document.createElement('button');
  skipBtn.type = 'button';
  skipBtn.textContent = 'تخطي ◂';
  skipBtn.style.cssText =
    'position:absolute;bottom:28px;right:20px;padding:10px 18px;background:#D9142B;color:#FAFAFA;border:3px solid #0D0D11;font-family:Cairo,sans-serif;font-weight:900;font-size:14px;transform:skewX(-7deg);box-shadow:4px 4px 0 #0D0D11;cursor:pointer;';

  let finished = false;
  const finish = () => {
    if (finished) return;
    finished = true;
    video.pause();
    overlay.remove();
    onComplete();
  };

  video.addEventListener('ended', finish, { once: true });
  video.addEventListener('error', finish, { once: true });
  skipBtn.addEventListener('click', finish, { once: true });

  overlay.appendChild(video);
  overlay.appendChild(skipBtn);
  document.body.appendChild(overlay);

  video.play().catch(() => {
    video.muted = true;
    video.play().catch(finish);
  });

  return finish;
}
