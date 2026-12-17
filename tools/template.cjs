const fs=require("fs"),dir="FamilyMusic/";
const html=fs.readFileSync(dir+"popup.html","utf8").split("<body>")[1].split("</body>")[0]
 .replace(/<img [^>]+>/,'<svg width="35" height="35" viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="9" fill="#18483f"/><path fill="#aaf5be" d="M16 4 27 8v8q0 8-11 13Q5 24 5 16V8Z"/><path fill="#18483f" d="M15 18V11L22 9V13L18 14V19Q18 23 14 23C9 23 10 17 15 18"/></svg>');
const css=fs.readFileSync(dir+"popup.css","utf8").replaceAll("body",".panel");
fs.writeFileSync(dir+"panel-template.js","// Static copy of the popup markup for the isolated player panel.\nconst familyTemplate = "+JSON.stringify({html,css},null,2)+";\n");

