"use strict";
function familyControls(container, embedded) {
const $ = selector => container.querySelector(selector);
const toggle = $("#toggle");
const messages = {
  off:["Режим выключен", "Все треки будут играть как обычно."],
  outside:["Режим включён", "Откройте music.yandex.ru, чтобы проверить работу фильтра."],
  reload:["Обновите вкладку с музыкой", "Расширение пока не подключилось к плееру."],
  waiting:["Фильтр включён", "Ждём трек в веб-плеере."],
  ready:["Фильтр работает", "У текущего трека нет пометки «Не для детей»."],
  allowed:["Трек в исключениях", "Эта запись разрешена. Для остальных песен фильтр работает."],
  checking:["Проверяем трек", "Звук вернётся, когда плеер покажет трек без пометки."],
  skipping:["Пропускаем трек", "Звук вкладки временно выключен."],
  stopped:["Трек заблокирован", "Не удалось переключить трек. Выберите другую песню без пометки."],
  error:["Проверьте звук вкладки", "Браузер не подтвердил отключение звука. Поставьте музыку на паузу."]
};
let sequence = 0, lastView = "", feedbackTimer;
function notify(message, error=false) {
  clearTimeout(feedbackTimer);
  $("#feedback").textContent = message;
  $("#feedback").className = error ? "error" : "";
  feedbackTimer = setTimeout(() => { $("#feedback").textContent = ""; }, 4500);
}
async function change(entry, remove=false) {
  const key = "allow:" + entry.code;
  try {
    if (remove) {
      await chrome.storage.local.remove(key);
      notify("Для трека снова действует обычный фильтр.");
    } else {
      const old = (await chrome.storage.local.get(key))[key];
      if (!old || old.blocked || (!old.title && entry.title))
        await chrome.storage.local.set({[key]:{...(old||entry),...(entry.title ? entry : {}),blocked:false}});
      notify(old && !old.blocked ? "Этот трек уже разрешён." : "Трек разрешён. Его можно включить снова.");
    }
    await refresh();
    return true;
  } catch {
    notify("Не удалось сохранить изменения. Попробуйте ещё раз.", true);
    return false;
  }
}
function row(entry, remove=false) {
  const item = document.createElement("div");
  item.className = "row";
  const id = /^track:([1-9]\d*)$/.exec(entry.code)?.[1];
  const meta = document.createElement("div");
  const title = document.createElement(id ? "a" : "strong");
  title.textContent = entry.title || (id ? "Трек №" + id : "Моя волна");
  if (id) {
    title.href = "https://music.yandex.ru/track/" + id;
    title.target = "_blank";
    title.rel = "noopener noreferrer";
  }
  const subtitle = document.createElement("small");
  subtitle.textContent = [entry.artist, id ? "№" + id : "Моя волна"].filter(Boolean).join(" · ");
  meta.title = title.textContent + " · " + subtitle.textContent;
  meta.append(title,subtitle);
  if (!entry.code) {
    item.append(meta);
    meta.title += " · Недостаточно данных для точного исключения";
    return item;
  }
  const button = document.createElement("button");
  button.textContent = remove ? "Убрать" : "Разрешить";
  button.className = remove ? "remove" : "allow";
  button.setAttribute("aria-label",button.textContent + " · " + title.textContent);
  button.onclick = () => change(entry,remove);
  item.append(meta,button);
  return item;
}
function render(info, saved) {
  const {current,recent=[],unknown} = info;
  const all = Object.keys(saved).filter(k=>k.startsWith("allow:")).map(k=>saved[k]);
  const entries = all.filter(e=>!e.blocked), blocked = all.filter(e=>e.blocked);
  const view = JSON.stringify([current,recent,unknown,all]);
  if (view === lastView) return;
  lastView = view;
  $("#now").hidden = !current && !unknown;
  $("#current").replaceChildren();
  if (current) $("#current").append(row(current,!!saved["allow:"+current.code]));
  else if (unknown) $("#current").textContent = "Не удалось определить запись. Добавьте её по ссылке в исключениях.";
  const pending = recent.filter(e=>!e.code || e.code!==current?.code);
  $("#history").hidden = !pending.length;
  $("#recent").replaceChildren(...pending.map(e=>row(e,!!saved["allow:"+e.code])));
  $("#total").textContent = entries.length;
  $("#list").replaceChildren(...entries.map(e=>row(e,true)));
  $("#blockedTotal").textContent = blocked.length;
  $("#blockedList").replaceChildren(...blocked.map(e=>row(e,true)));
}
$("form").onsubmit = async ev => {
  ev.preventDefault();
  let id;
  try {
    const url = new URL($("#url").value.trim());
    if (url.origin === "https://music.yandex.ru")
      id = url.pathname.match(/^\/(?:album\/\d+\/)?track\/([1-9]\d*)\/?$/)?.[1];
  } catch {}
  if (!id) {
    notify("Нужна полная ссылка вида https://music.yandex.ru/track/123",true);
    return;
  }
  if (await change({code:"track:"+id,title:"",artist:""})) $("#url").value = "";
};
async function refresh() {
  const request = ++sequence;
  const saved = await chrome.storage.local.get(null);
  const enabled = saved.enabled !== false;
  let state = enabled ? "outside" : "off";
  let info = {};
  const [tab] = embedded ? [] : await chrome.tabs.query({active:true,currentWindow:true});
  if (embedded) {
    info = embedded.info();
    if (enabled) state = info.status;
  } else if (tab?.url?.startsWith("https://music.yandex.ru/")) {
    try {
      info = await chrome.tabs.sendMessage(tab.id,{type:"status"});
      if (enabled) state = info.status;
    } catch { if (enabled) state = "reload"; }
  }
  if (request !== sequence) return;
  const dark = saved.dark !== false, compact = !!saved.compact;
  container.classList.toggle("dark",dark);
  container.classList.toggle("mini",compact);
  $("#theme").setAttribute("aria-pressed",String(dark));
  $("#theme").firstChild.nodeValue = dark ? "☀" : "☾";
  const themeIcon=$("#theme path");
  if(themeIcon) themeIcon.setAttribute("d",dark ?
    "M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5" :
    "M20.5 14A9 9 0 0 1 10 3.5 9 9 0 1 0 20.5 14Z");
  $("#theme").title = dark ? "Светлая тема" : "Тёмная тема";
  $("#compact").setAttribute("aria-pressed",String(compact));
  $("#compact").textContent = compact ? "↗" : "↙";
  $("#compact").title = compact ? "Полный вид" : "Компактный вид";
  embedded?.resize(compact);
  render(info,saved);
  toggle.checked = enabled;
  toggle.disabled = false;
  container.dataset.mode = ["error","stopped","reload"].includes(state) ? "warning" : state;
  const pinned = !!saved.pinned;
  $("#pin").setAttribute("aria-pressed", String(pinned));
  $("#pin em").textContent = compact ? (pinned?"Открепить":"Закрепить") : (pinned ? "Открепить от плеера" : "Закрепить в плеере");
  const [title, detail] = messages[state] || messages.waiting;
  if ($("#state").textContent !== title) $("#state").textContent = title;
  if ($("#detail").textContent !== detail) $("#detail").textContent = detail;
}
for (const [id,key] of [["theme","dark"],["compact","compact"]]) {
  $("#"+id).onclick = async () => {
    await chrome.storage.local.set({[key]:$("#"+id).getAttribute("aria-pressed") !== "true"});
    refresh();
  };
}
$("#pin").onclick = async () => {
  const pinned = $("#pin").getAttribute("aria-pressed") !== "true";
  await chrome.storage.local.set({pinned});
  if (!embedded && pinned) notify("Панель закреплена на странице Яндекс Музыки.");
  refresh();
};
if (embedded) {
  $("#hide").hidden = false;
  $("#hide").onclick = embedded.hide;
}
toggle.onchange = async () => {
  toggle.disabled = true;
  await chrome.storage.local.set({enabled:toggle.checked});
  refresh();
};
return refresh;
}
if (location.protocol === "chrome-extension:") {
  const refresh = familyControls(document.body);
  refresh();
  setInterval(refresh,800);
}
