"use strict";

const origin = "https://music.yandex.ru";
const isMusic = url => url?.startsWith(origin + "/");
const owned = info => info?.muted && info.extensionId === chrome.runtime.id;

// Serialize mute and restore, including fast changes of track or mode.
const jobs = new Map();
function enqueue(id, run) {
  const job = (jobs.get(id) || Promise.resolve()).then(run).catch(() => false);
  jobs.set(id, job);
  job.then(() => { if (jobs.get(id) === job) jobs.delete(id); });
  return job;
}

async function restore(tab) {
  if (owned(tab.mutedInfo)) await chrome.tabs.update(tab.id, { muted: false });
  return true;
}

chrome.runtime.onMessage.addListener((message, sender, reply) => {
  const id = sender.tab?.id;
  if (id == null || sender.frameId !== 0 || !isMusic(sender.url) ||
      message?.type !== "sound" || typeof message.mute !== "boolean") return;
  enqueue(id, async () => {
    const tab = await chrome.tabs.get(id);
    if (!isMusic(tab.url)) return false;
    if (!message.mute) return restore(tab);
    if (!(await chrome.storage.local.get({enabled:true})).enabled) return false;
    if (!tab.mutedInfo?.muted) await chrome.tabs.update(id, {muted:true});
    const result = await chrome.tabs.get(id);
    return isMusic(result.url) && result.mutedInfo?.muted === true;
  }).then(ok => reply({ok}));
  return true;
});

// A tab can be reused for a different site. Never unmute a user-muted tab.
chrome.tabs.onUpdated.addListener((id, change, tab) => {
  if (owned(tab.mutedInfo) && !isMusic(tab.url) && change.status) {
    enqueue(id, async () => {
      const current = await chrome.tabs.get(id);
      if (!isMusic(current.url)) await restore(current);
    });
  }
});
chrome.storage.onChanged.addListener((changes, area) => {
  if (area !== "local" || changes.enabled?.newValue !== false) return;
  chrome.tabs.query({muted:true}).then(tabs => {
    for (const tab of tabs) if (owned(tab.mutedInfo)) {
      enqueue(tab.id, async () => {
        if (!(await chrome.storage.local.get({enabled:true})).enabled)
          await restore(await chrome.tabs.get(tab.id));
      });
    }
  });
});
