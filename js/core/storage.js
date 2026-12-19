window.Pelote = window.Pelote || {};
window.Pelote.storageKey = "tournoi-pelote-local-v1";
window.Pelote.load = function () {
  try {
    var saved = JSON.parse(localStorage.getItem(window.Pelote.storageKey));
    if (saved) window.Pelote.data = Object.assign(window.Pelote.defaults(), saved);
  } catch (error) {
    window.Pelote.data = window.Pelote.defaults();
  }
  return window.Pelote.data;
};
window.Pelote.save = function (action) {
  window.Pelote.data.audit.push({ at: new Date().toISOString(), action: action });
  localStorage.setItem(window.Pelote.storageKey, JSON.stringify(window.Pelote.data));
};
window.Pelote.exportJson = function () {
  return JSON.stringify(window.Pelote.data, null, 2);
};
window.Pelote.importJson = function (text) {
  var imported = JSON.parse(text);
  if (!Array.isArray(imported.categories) || !Array.isArray(imported.pairs) || !Array.isArray(imported.matches)) throw new Error("Fichier de tournoi non reconnu.");
  window.Pelote.data = Object.assign(window.Pelote.defaults(), imported);
  window.Pelote.save("tournoi.importe");
};
