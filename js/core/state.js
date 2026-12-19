window.Pelote = window.Pelote || {};
window.Pelote.defaults = function () {
  return {
    schemaVersion: 1,
    tournament: { name: "Tournoi de pelote", schoolYear: "2026-2027" },
    categories: [
      { id: "cat-65", name: "6e / 5e", managers: [] },
      { id: "cat-43", name: "4e / 3e", managers: [] }
    ],
    pairs: [],
    matches: [],
    unavailabilities: [],
    calendar: { start: "2026-10-05", slots: ["12:15", "12:40", "13:05", "13:30"], plannedPerDay: 2 },
    audit: []
  };
};
window.Pelote.data = window.Pelote.defaults();
window.Pelote.state = function () { return window.Pelote.data; };
