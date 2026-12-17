(() => {
  "use strict";
  const selector='[class*="CommonTrack_root__"],[class*="HorizontalCardContainer_root__"],[class*="PlaylistTrack_root__"],[class*="TrackRow_root__"]';
  const cards = new Map(), rules = new Map();
  const sheet = new CSSStyleSheet();
  sheet.replaceSync(`
    div{display:flex;align-items:center;gap:4px}
    button{display:grid;place-items:center;cursor:pointer;padding:0;width:27px;height:27px;border:none;border-radius:50%;background:#20b87824;color:#159563}
    button+button{background:#ff526322;color:#ef5360}
    button:hover{box-shadow:inset 0 0 0 1px currentColor}
    button[aria-pressed=true]{color:white;background:#178c57}
    button+button[aria-pressed=true]{background:#df3447}
    @media(max-width:650px){button{width:22px;height:22px}div{gap:2px}}
  `);
  function paint(card) {
    const rule = rules.get(card.entry.code);
    card.buttons.forEach((b,i)=>{
      const active=!!rule && !!rule.blocked===!!i;
      const title=active?(i?"Снять блокировку":"Убрать из исключений"):(i?"Заблокировать":"Разрешить");
      b.title=title;
      b.setAttribute("aria-label",title+" · "+card.entry.title);
      b.setAttribute("aria-pressed",String(active));
    });
  }
  function make(row,entry) {
    const host=document.createElement("div");
    host.className="family-music-actions";
    host.style.cssText="all:initial;display:flex;align-items:center;flex:none;margin-inline:4px;position:relative;z-index:2;pointer-events:auto";
    const shadow=host.attachShadow({mode:"closed"});
    shadow.adoptedStyleSheets=[sheet];
    const group=document.createElement("div");
    shadow.append(group);
    const card={host,entry,buttons:[]};
    for (const blocked of [false,true]) {
      const b=document.createElement("button");
      b.type="button";
      const svg=document.createElementNS("http://www.w3.org/2000/svg","svg");
      for(const [k,v] of Object.entries({width:17,height:17,viewBox:"0 0 24 24",stroke:"currentColor",fill:"none","stroke-width":2.4,"stroke-linecap":"round","stroke-linejoin":"round"}))svg.setAttribute(k,v);
      const path=document.createElementNS(svg.namespaceURI,"path");
      path.setAttribute("d",blocked?"M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M6 6l12 12":"M4 12l5 5L20 6");
      svg.append(path); b.append(svg);
      b.onclick=async e=>{
        e.preventDefault();e.stopPropagation();
        if (!e.isTrusted || !row.contains(host) || getEntry(row)?.code!==card.entry.code) return;
        const key="allow:"+card.entry.code;
        const rule=rules.get(card.entry.code);
        if (rule && !!rule.blocked===blocked) await chrome.storage.local.remove(key);
        else await chrome.storage.local.set({[key]:{...card.entry,blocked}});
      };
      card.buttons.push(b);group.append(b);
    }
    for (const type of ["pointerdown","mousedown","mouseup","dblclick","keydown","keyup","pointerup"])
      group.addEventListener(type,e=>e.stopPropagation());
    paint(card);
    return card;
  }
  function getEntry(row) {
    const a=row.querySelector('a[href*="/track/"]');
    const id=a?.getAttribute("href")?.match(/\/track\/([1-9]\d*)(?=[/?#]|$)/)?.[1];
    if(!id || a.closest(selector)!==row) return null;
    return {code:"track:"+id,title:a.textContent.trim().slice(0,200),
      artist:row.querySelector('[class*="Meta_artists__"]')?.textContent.trim().slice(0,160)||""};
  }
  function sync(row) {
    const entry=getEntry(row);
    let card=cards.get(row);
    if(!entry) { card?.host.remove();cards.delete(row);return; }
    if(!card) {card=make(row,entry);cards.set(row,card);}
    if (JSON.stringify(card.entry)!==JSON.stringify(entry)) {card.entry=entry;paint(card);}
    if(card.host.parentNode!==row) {
      const controls=Array.from(row.children).find(c=>c.className?.toString().includes("ControlsBar_root"));
      row.insertBefore(card.host,controls||null);
    }
  }
  const dirty=new Set();
  let queued=false;
  function flush() {
    queued=false;
    for(const row of cards.keys())if(!row.isConnected)cards.delete(row);
    for(const row of dirty)if(row.isConnected)sync(row);
    dirty.clear();
  }
  const observer=new MutationObserver(records=>{
    for(const rec of records) {
      const row=rec.target.closest?.(selector);
      if(row)dirty.add(row);
      for(const el of rec.addedNodes)if(el.nodeType===1) {
        if(el.matches(selector))dirty.add(el);
        for(const item of el.querySelectorAll(selector))dirty.add(item);
      }
    }
    if(!queued && (dirty.size || cards.size)) {queued=true;requestAnimationFrame(flush);}
  });
  chrome.storage.onChanged.addListener((changes,area)=>{
    if(area!=="local")return;
    for(const [key,change] of Object.entries(changes))if(key.startsWith("allow:")){
      const code=key.slice(6);
      if(change.newValue)rules.set(code,change.newValue);else rules.delete(code);
      for(const card of cards.values())if(card.entry.code===code)paint(card);
    }
  });
  async function start(){
    const saved=await chrome.storage.local.get(null);
    for(const key of Object.keys(saved))if(key.startsWith("allow:"))rules.set(key.slice(6),saved[key]);
    document.querySelectorAll(selector).forEach(sync);
    observer.observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:["href"]});
  }
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",start,{once:true});
  else start();
})();
