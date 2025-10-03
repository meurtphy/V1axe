// public/js/bot_normalize.js
window.BotNormalize = (() => {
  const BAD = ["con","merde","fdp","pute","batard"];
  const isToxic = s => BAD.some(w => (s||"").toLowerCase().includes(w));
  const normalizeText = raw => {
    if (!raw || typeof raw !== "string") return "";
    let s = raw.trim().replace(/\s+/g, " ");
    s = s.replace(/[\p{Extended_Pictographic}\u0000-\u001F]/gu, "");
    s = s.replace(/[“”«»]/g, '"').replace(/[–—]/g, "-");
    if (s.length > 200) s = s.slice(0, 200) + "...";
    return s;
  };
  return { isToxic, normalizeText };
})();
