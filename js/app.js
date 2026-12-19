(function(){
  var P=window.Pelote;
  function q(id){return document.getElementById(id);}
  function on(id,event,fn){var element=q(id);if(element)element.addEventListener(event,fn);}
  function printView(name){document.querySelector('[data-view="'+name+'"]').click();setTimeout(P.printPage,0);}
  document.addEventListener('DOMContentLoaded',function(){
    P.load();P.renderAll();
    document.querySelectorAll('.tab').forEach(function(button){button.addEventListener('click',function(){document.querySelectorAll('.tab,.view').forEach(function(item){item.classList.remove('is-active');});button.classList.add('is-active');q('view-'+button.dataset.view).classList.add('is-active');});});
    on('new-pair-button','click',function(){P.openPair();});
    on('pair-form','submit',function(event){event.preventDefault();P.savePair();});
    on('cancel-pair-button','click',function(){P.closeDialog('pair-dialog');});
    on('category-filter','change',P.renderPairs);on('pair-search','input',P.renderPairs);on('match-category','change',P.renderMatches);on('ranking-category','change',P.renderRanking);on('playoff-category','change',P.renderPlayoffs);
    on('pairs-table-body','click',function(event){if(event.target.dataset.editPair)P.openPair(event.target.dataset.editPair);});
    on('matches-table-body','click',function(event){if(event.target.dataset.result)P.resultMatch(event.target.dataset.result);if(event.target.dataset.schedule)P.editSchedule(event.target.dataset.schedule);if(event.target.dataset.swap)P.openSwap(event.target.dataset.swap);});
    on('generate-matches-button','click',function(){try{var category=q('match-category').value,feasibility=P.feasibility(category);if(!confirm(feasibility.matches+' matchs à prévoir, soit '+feasibility.officialDays+' jours officiels et '+feasibility.reserveSlots+' créneaux de repli. Générer ?'))return;P.createLeague(category);P.renderAll();}catch(error){P.notify(error.message,'error');}});
    on('auto-schedule-button','click',function(){q('auto-start-date').value=P.state().calendar.start;P.openDialog('auto-schedule-dialog');});
    on('auto-schedule-form','submit',function(event){event.preventDefault();var state=P.state();state.calendar.start=q('auto-start-date').value;state.calendar.plannedPerDay=+q('auto-matches-per-day').value;state.calendar.slots=[q('auto-time-one').value,q('auto-time-two').value,q('auto-time-three').value,'13:30'];P.scheduleCategory(q('match-category').value,state.calendar.start);P.closeDialog('auto-schedule-dialog');P.renderAll();});
    on('schedule-form','submit',function(event){event.preventDefault();P.saveSchedule();});
    on('generate-playoffs-button','click',function(){try{P.generatePlayoffs(q('playoff-category').value);}catch(error){P.notify(error.message,'error');}});
    on('export-button','click',P.downloadBackup);on('import-button','click',function(){q('import-file').click();});on('import-file','change',function(event){if(event.target.files[0])P.readBackup(event.target.files[0]);});
    on('print-pairs-button','click',P.printPage);on('print-matches-button','click',P.printPage);on('print-pairs-from-tab','click',function(){printView('pairs');});on('print-month-calendar-button','click',function(){printView('month-calendar');});on('print-category-sheets-button','click',function(){P.printMatchSheets(q('print-category').value);});on('print-global-from-tab','click',function(){q('global-calendar-button').click();});
    on('category-form','submit',function(event){event.preventDefault();P.saveCategory();});
    on('admin-category','change',function(){var category=P.state().categories.find(function(item){return item.id===q('admin-category').value;});q('category-name').value=category.name;});
    on('reset-tournament-button','click',function(){if(confirm('Réinitialiser toutes les données locales ?')){localStorage.removeItem(P.storageKey);P.load();P.renderAll();}});
  });
}());
