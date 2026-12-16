// Both the window and XR advance the same story. Media events never seek the camera.
export function createStory(audio, onChange) {
  const end = 248;
  let time = 0, playing = false, last = null, suspended = false;
  let track, blobURL, pending, denied = false, retryAt = 0, syncedAt = -Infinity;

  function cue() {
    if (audio.readyState < 1 || !Number.isFinite(audio.duration)) return;
    audio.currentTime = Math.min(time, audio.duration);
  }
  function follow() {
    if (denied || !playing || suspended || audio.readyState < 1 || time >= audio.duration) return;
    if (audio.paused && !pending) {
      cue();
      pending = audio.play().catch(error => {
        if (error.name === 'NotAllowedError') denied = true;
        if (error.name !== 'AbortError') console.warn('Narration unavailable', error.name);
      }).finally(() => { pending = null; });
    }
  }
  audio.addEventListener('loadedmetadata', () => { cue(); follow(); });

  return {
    get currentTime() { return time; },
    get paused() { return !playing; },
    get ended() { return time >= end; },
    get suspended() { return suspended; },
    async load(url) {
      if (track?.url === url) return;
      track?.controller.abort();
      const controller = new AbortController();
      track = {url, controller};
      denied = false;
      audio.pause();
      audio.removeAttribute('src');
      audio.load();
      if (blobURL) URL.revokeObjectURL(blobURL);
      blobURL = null;
      try {
        // The CDN may reply 200 to Range requests. A complete blob is seekable locally.
        if (location.protocol === 'file:') { audio.src = url; return; }
        const r = await fetch(url, {signal:controller.signal});
        if (!r.ok) throw Error('HTTP ' + r.status);
        const blob = await r.blob();
        if (track?.controller !== controller) return;
        audio.src = blobURL = URL.createObjectURL(blob.slice(0, blob.size, 'audio/mp4'));
      } catch (error) {
        if (!controller.signal.aborted) {
          track = null;
          console.warn('Narration unavailable', error.message);
        }
      }
    },
    play() {
      if (playing || this.ended) return;
      playing = true;
      denied = false;
      last = null;
      follow();
      onChange();
    },
    pause() {
      if (!playing) return;
      playing = false;
      last = null;
      audio.pause();
      onChange();
    },
    seek(t) {
      time = Math.min(end, Math.max(0, Number(t) || 0));
      last = null;
      cue();
      if (this.ended) this.pause();
      else follow();
    },
    suspend() {
      if (suspended) return;
      suspended = true;
      last = null;
      audio.pause();
    },
    resume() {
      if (!suspended) return;
      suspended = false;
      denied = false;
      last = null;
      follow();
    },
    tick(now) {
      if (!playing || suspended) return time;
      if (last !== null) time = Math.min(end, time + Math.min(.1, Math.max(0, (now - last) / 1000)));
      last = now;
      if (this.ended) this.pause();
      else if (audio.paused && now >= retryAt) {
        retryAt = now + 1500;
        follow();
      } else if (!audio.paused && !audio.seeking && now - syncedAt > 1000) {
        if (Math.abs(audio.currentTime - time) > .18) cue();
        syncedAt = now;
      }
      return time;
    }
  };
}

// Only physical controllers have playback shortcuts outside the panel. A held
// control must return to neutral after tracking loss, a menu or a mode switch.
export function controllerShortcuts(toggle, skip) {
  let gripArmed = false, stickArmed = false;
  return v => {
    if (!v || v.menu || v.source !== 'controller' || !v.controlsFree) {
      gripArmed = stickArmed = false;
      return;
    }
    if (!v.grip) gripArmed = true;
    else if (gripArmed) { gripArmed = false; toggle(); }
    if (Math.abs(v.steer) < .4) stickArmed = true;
    else if (stickArmed && Math.abs(v.steer) > .7) {
      stickArmed = false;
      skip(Math.sign(v.steer));
    }
  };
}
