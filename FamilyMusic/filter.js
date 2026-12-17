(() => {
  "use strict";
  const ROOT = [
    '[class*="PlayerBarDesktopWithBackgroundProgressBar_root__"]',
    '[class*="PlayerBarDesktop_root__"]', '[class*="PlayerBarMobile_root__"]',
    '[class*="VibePlayerBar_root__"]', 'section[aria-label="Плеер"]',
    'section[aria-label="Player"]', '[class*="PlayerBar_root__"]'
  ].join(",");
  const TITLE = [
    '[class*="Meta_title__"]', '[class*="VibePlayerbarTrackName_trackNameText"]',
    '[class*="VibePlayerbarTimecodeContent_trackName"]', 'a[href*="/track/"]',
    '[data-test-id*="track-title" i]', '[class*="Meta_albumLink__"]'
  ].join(",");
  const MARK = [
    '[class*="ExplicitMarkIcon_explicitMark"]', '[class*="_explicitMark__"]',
    '[data-test-id*="explicit" i]', '[aria-label*="18+"]', '[title*="18+"]',
    '[aria-label*="explicit" i]', '[aria-label*="ненорматив" i]', 'svg use'
  ].join(",");
  const icon = node => {
    const use = node.localName === "use" ? node : node.querySelector("use");
    return (use?.getAttribute("href") || use?.getAttribute("xlink:href") || "").split("#").pop();
  };
  function restricted(area) {
    for (let node of area.querySelectorAll(MARK)) {
      const symbol = icon(node);
      if (node.localName === "use") node = node.closest("svg") || node;
      const label = [node.getAttribute("aria-label"), node.getAttribute("title"),
        node.textContent].filter(Boolean).join(" ").trim();
      if (/^(explicit|age18)(_|$)/i.test(symbol) ||
          /18\s*\+|от 18 лет|старше 18|ненорматив|нецензур|explicit|^E$/i.test(label)) return true;
      if (/(12|16)\s*\+|(?:от|старше) (12|16) лет/i.test(label)) continue;
      if (/не подходит для детей|не для детей|not suitable for children/i.test(label)) return true;
      if (/^exclamation(_|$)/i.test(symbol) &&
          node.matches('[class*="ExplicitMarkIcon_"],[class*="_explicitMark__"]')) return true;
      // The service reuses the "adult" sprite for several age ratings.
      if (/^(adult|age)(_|$)/i.test(symbol)) return true;
    }
    return false;
  }
  function button(root, action) {
    const labels = action === "next" ? /^(следующ|далее|next|skip forward)/i : /^(пауза|приостановить|pause)/i;
    return Array.from(root.querySelectorAll("button")).find(el =>
      !el.disabled && el.getAttribute("aria-disabled") !== "true" &&
      el.getAttribute("data-disabled") !== "true" &&
      (labels.test(el.getAttribute("aria-label") || el.title) ||
       icon(el).split("_")[0] === action));
  }
  let root, enabled = true, locked = false, confirmed = false, attempt = 0;
  let status = "waiting", pending = false, key = "", skipped = "", stable = "";
  let releaseTimer, retryTimer, stuckTimer, lastClick = 0, count = 0;
  const allowed = new Set();
  const denied = new Set();
  let loaded = false, recent = [];
  const signal = type => document.dispatchEvent(new Event(type));
  document.addEventListener("fm:enabled", e => { if (chrome.runtime?.id && enabled) e.preventDefault(); });
  document.addEventListener("fm:blocked", e => { if (chrome.runtime?.id && locked) e.preventDefault(); });

  function read() {
    if (!root?.isConnected) return null;
    const area = root.querySelector('[class*="_description__"], [class*="VibePlayerbarTimecodeContent_root__"]') || root;
    const link = area.querySelector('a[href*="/track/"]');
    const wave = root.matches('[class*="VibePlayerBar_root__"]') || !!area.querySelector('[class*="VibePlayerbar"]');
    const names = Array.from(area.querySelectorAll('[class*="VibePlayerbarTrackName_trackNameText"]'))
      .filter(el=>el.textContent.trim());
    const name = names.find(el=>el.getAttribute("aria-hidden")!=="true") || names[0] ||
      link || area.querySelector(TITLE);
    const id = link?.getAttribute("href")?.match(/\/track\/([1-9]\d*)(?=[/?#]|$)/)?.[1];
    let title = name?.textContent.trim() || "";
    let artist = area.querySelector('[class*="Meta_artists__"]')?.textContent.trim() || "";
    let code = id ? "track:" + id : "";
    // The compact Wave player sometimes supplies only text and a duration.
    // Never allow a track by title alone, or apply a textual match over a known ID.
    if (!id && wave) {
      const by = name?.querySelector('[class*="_artists"]')?.textContent.trim() || "";
      if (by && title.startsWith(by)) {
        artist = by.replace(/\s*—\s*$/, "");
        title = title.slice(by.length).trim().replace(/^—\s*/, "");
      }
      // On wide screens Wave renders the artist above the player bar.
      const details = root.closest('[class*="VibePage_meta__"],[class*="VibePage_root__"]')
        ?.querySelector('[class*="VibePage_entityMetaBody__"]');
      const artists = [...(details?.querySelectorAll('a[href*="/artist/"]') || [])]
        .map(el=>el.textContent.trim()).filter(Boolean);
      const media = navigator.mediaSession?.metadata;
      if (!artist && title && media?.title?.trim()===title) artist=media.artist?.trim() || "";
      if (!artist && artists.length) artist=[...new Set(artists)].join(", ");
      if (!artist) {
        const label=details?.querySelector('[class*="VibePage_dynamicArtists__"]')?.textContent.trim();
        if (label && label!==title && !/^(моя волна|my wave)$/i.test(label)) artist=label;
      }
      let seconds = Number(area.querySelector('input[type="range"][max]')?.max);
      if (!seconds) {
        const time=area.querySelector('[class*="TimecodeWithOverlay_timecode"]')?.textContent.match(/\/\s*(\d+):(\d{2})/);
        if(time) seconds=Number(time[1])*60+Number(time[2]);
      }
      if (artist && title && seconds > 0 && Number.isFinite(seconds)) {
        code = "wave:" + JSON.stringify([artist,title,seconds]);
      }
    }
    // Display and history don't need the stronger identity used to grant exceptions.
    const entry = code || title ? {code,title:title.slice(0,200),artist:artist.slice(0,160)} : null;
    const exempt = !!code && allowed.has(code);
    return {key:id ? code : title, entry, exempt, bad:denied.has(code) || (!exempt && restricted(area))};
  }
  function sound(mute) {
    return chrome.runtime.sendMessage({type:"sound", mute}).then(r => !!r?.ok).catch(() => false);
  }
  function free() {
    ++attempt;
    clearTimeout(retryTimer);
    clearTimeout(stuckTimer);
    clearTimeout(releaseTimer);
    stable = skipped = key = "";
    confirmed = pending = locked = false;
    signal("fm:free");
    sound(false);
  }
  function pause() {
    button(root, "pause")?.click();
    for (const m of document.querySelectorAll("audio,video")) if (!m.paused) m.pause();
  }
  function block(track) {
    const newKey = track.key || key || "?";
    if (!locked || key !== newKey) {
      key = newKey;
      skipped = "";
      locked = true;
      status = "checking";
      signal("fm:hold");
      clearTimeout(stuckTimer);
      stuckTimer = setTimeout(() => {
        if (locked && read()?.bad) { status = "stopped"; pause(); }
      }, 2400);
    }
    if (pending || skipped === key) return;
    const next = button(root, "next");
    if (confirmed && !next) { status = "stopped"; return; }
    const wait = lastClick + 200 - Date.now();
    clearTimeout(retryTimer);
    if (wait > 0) { retryTimer = setTimeout(scan, wait + 1); return; }
    pending = true;
    const token = ++attempt;
    // Confirm the tab is silent before every click, including consecutive skips.
    sound(true).then(ok => {
      if (token !== attempt) return;
      pending = false;
      if (!ok) {
        status = "error";
        if (read()?.bad) pause();
        retryTimer = setTimeout(scan, 1000);
        return;
      }
      confirmed = true;
      const now = read();
      if (!now?.bad || (now.key && now.key !== key)) return scan();
      const target = button(root, "next");
      if (!target) { status = "stopped"; return; }
      skipped = key;
      lastClick = Date.now();
      status = "skipping";
      count++;
      const item=now.entry || track.entry || {code:"",title:"Название не загрузилось",artist:""};
      recent = [item, ...recent.filter(e => !item.code || e.code !== item.code)].slice(0,5);
      target.click();
    });
  }
  function scan() {
    if (!chrome.runtime?.id || !enabled || !loaded) return;
    const track = read();
    if (locked && (!track?.key || track.bad || stable !== track.key)) {
      clearTimeout(releaseTimer);
      stable = "";
    }
    if (track?.bad) return block(track);
    if (!locked) { status = track?.exempt ? "allowed" : track?.key ? "ready" : "waiting"; return; }
    if (!track?.key || stable) return;
    status = "checking";
    stable = track.key;
    releaseTimer = setTimeout(() => {
      const current = read();
      if (current?.key === stable && !current.bad) { free(); status = current.exempt ? "allowed" : "ready"; }
      else { stable = ""; scan(); }
    }, 350);
  }

  const observer = new MutationObserver(scan);
  function locate() {
    const candidates = Array.from(document.querySelectorAll(ROOT));
    const active = candidates.filter(el => el.getClientRects().length && el.querySelector(TITLE)?.textContent.trim());
    const player = active.find(el => el.querySelector("button") && restricted(el)) ||
      active[0] || candidates.find(el => el.getClientRects().length) || candidates[0];
    if (player !== root) {
      observer.disconnect();
      root = player;
      if (root) observer.observe(root.closest('[class*="VibePage_meta__"]') || root, {subtree:true, childList:true, characterData:true,
        attributes:true, attributeFilter:["aria-label","title","disabled","aria-disabled","data-disabled","href","xlink:href","max"]});
    }
    scan();
  }
  function setMode(value) {
    enabled = value;
    if (!enabled) { free(); status = "off"; }
    else locate();
  }
  function info() {
    const track = read();
    return {status,count,current:track?.entry,recent,unknown:!!track?.key && !track.entry};
  }
  chrome.runtime.onMessage.addListener((msg, sender, respond) => {
    if (msg?.type === "status") {
      locate();
      respond(info());
    }
  });
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== "local") return;
    for (const [k,v] of Object.entries(changes)) {
      if (!k.startsWith("allow:")) continue;
      const code = k.slice(6);
      allowed.delete(code);
      denied.delete(code);
      if (v.newValue) (v.newValue.blocked ? denied : allowed).add(code);
    }
    if (changes.enabled) setMode(changes.enabled.newValue !== false);
    else scan();
  });
  chrome.storage.local.get(null).then(pref => {
    for (const k of Object.keys(pref)) if (k.startsWith("allow:"))
      (pref[k].blocked ? denied : allowed).add(k.slice(6));
    loaded = true;
    setMode(pref.enabled !== false);
    if (enabled && !locked) sound(false);
  });
  new MutationObserver(() => {
    if (enabled && !root?.isConnected) locate();
  }).observe(document, {subtree:true, childList:true});
  window.addEventListener("pageshow", locate);
  window.addEventListener("resize", locate);
  setInterval(() => { if (chrome.runtime?.id) locate(); }, 1200);
  function startControls() {
    locate();
    familyPlayer(() => root,info);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded",startControls,{once:true});
  else startControls();
})();
