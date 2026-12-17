// The site may play detached Audio objects. Mute synchronously before play()
// on a fresh start, while the player updates its title and age badge.
(() => {
  "use strict";
  const held = new Map();
  const ask = type => !document.dispatchEvent(new Event(type, {cancelable:true}));
  const probe = () => ask("fm:enabled");
  const blocked = () => ask("fm:blocked");
  function release(media) {
    const item = held.get(media);
    if (!item) return;
    clearTimeout(item.timer);
    held.delete(media);
    if (media.muted && !item.wasMuted) media.muted = false;
  }
  function hold(media, delay = 0) {
    let item = held.get(media);
    if (!item) {
      item = {wasMuted:media.muted};
      held.set(media, item);
    }
    media.muted = true;
    clearTimeout(item.timer);
    item.timer = setTimeout(function check() {
      if (blocked()) item.timer = setTimeout(check, 1200);
      else release(media);
    }, delay || 1200);
  }
  document.addEventListener("fm:hold", () => {
    if (!blocked()) return;
    for (const media of document.querySelectorAll("audio,video")) hold(media);
  });
  document.addEventListener("fm:free", () => {
    if (!blocked()) for (const media of held.keys()) release(media);
  });
  function protect(media) {
    if (!probe()) return;
    if (blocked()) hold(media);
    else if (media.currentTime < 0.7 && !held.has(media)) hold(media, 180);
  }
  const play = HTMLMediaElement.prototype.play;
  HTMLMediaElement.prototype.play = function playWithFilter(...args) {
    if (this instanceof HTMLMediaElement) protect(this);
    return Reflect.apply(play, this, args);
  };
  document.addEventListener("play", e => {
    if (e.target instanceof HTMLMediaElement) protect(e.target);
  }, true);
})();
