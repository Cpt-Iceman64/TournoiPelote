window.Pelote = window.Pelote || {};
window.Pelote.id = function (prefix) {
  return prefix + "_" + (window.crypto && crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2));
};
