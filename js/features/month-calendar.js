(function () {
  var P = window.Pelote = window.Pelote || {};
  var cursor;
  var dayNames = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
  var monthNames = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];

  function key(date) { return P.dateKey(date); }
  function isBreak(date) {
    var value = key(date);
    return (P.breaks || []).some(function (range) { return value >= range[0] && value <= range[1]; });
  }
  function isHoliday(date) { return (P.closedDates || new Set()).has(key(date)); }
  function dayState(date) {
    var day = date.getDay();
    if (isBreak(date)) return 'break';
    if (isHoliday(date)) return 'holiday';
    if (day === 3) return 'wednesday';
    if (day === 0 || day === 6) return 'weekend';
    return 'playable';
  }
  function matchesFor(date) {
    var value = key(date);
    return P.state().matches.filter(function (match) {
      return match.date === value && match.time && match.status !== 'à programmer';
    });
  }
  function categoryName(id) {
    var category = P.state().categories.find(function (item) { return item.id === id; });
    return category ? category.name : 'Catégorie';
  }
  function esc(value) {
    return String(value || '').replace(/[&<>"']/g, function (char) {
      return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char];
    });
  }
  function dayLabel(state) {
    return {break:'Vacances scolaires', holiday:'Jour férié', wednesday:'Mercredi — pas de match', weekend:'Week-end — pas de match'}[state] || '';
  }

  P.renderMonthCalendar = function () {
    if (!cursor) {
      var first = P.state().matches.filter(function (match) { return match.date; }).map(function (match) { return match.date; }).sort()[0] || P.state().calendar.start;
      cursor = new Date(first + 'T12:00:00');
      cursor.setDate(1);
    }
    var title = document.getElementById('month-calendar-title');
    var grid = document.getElementById('month-calendar-grid');
    if (!title || !grid) return;
    title.textContent = monthNames[cursor.getMonth()] + ' ' + cursor.getFullYear();
    var firstDay = new Date(cursor.getFullYear(), cursor.getMonth(), 1, 12);
    var offset = (firstDay.getDay() + 6) % 7;
    var lastDate = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 0, 12).getDate();
    var slots = P.state().calendar.slots || ['12:15', '12:40', '13:05', '13:30'];
    var html = '';
    for (var blank = 0; blank < offset; blank++) html += '<article class="month-day is-outside" aria-hidden="true"></article>';
    for (var number = 1; number <= lastDate; number++) {
      var date = new Date(cursor.getFullYear(), cursor.getMonth(), number, 12);
      var state = dayState(date), matches = matchesFor(date), bySlot = {};
      matches.forEach(function (match) { bySlot[match.time] = match; });
      var slotsHtml = '';
      if (state === 'playable') {
        slotsHtml = slots.map(function (slot) {
          var match = bySlot[slot];
          return match
            ? '<li class="month-slot is-busy is-actionable" tabindex="0" data-calendar-match="' + esc(match.id) + '"><b>' + esc(slot) + '</b><span>' + esc(categoryName(match.categoryId)+' · '+(match.phase==='playoff'?match.round:match.phase)) + '</span></li>'
            : '<li class="month-slot is-free is-actionable" tabindex="0" data-calendar-free="' + esc(key(date)) + '|' + esc(slot) + '"><b>' + esc(slot) + '</b><span>Libre · cliquer</span></li>';
        }).join('');
      } else {
        slotsHtml = '<p class="month-closed-label">' + dayLabel(state) + '</p>';
      }
      html += '<article class="month-day is-' + state + '"><header><span>' + dayNames[date.getDay()] + '</span><strong>' + number + '</strong><em>' + (matches.length ? matches.length + ' match' + (matches.length > 1 ? 's' : '') : '') + '</em></header>' + (state === 'playable' ? (P.bufferForDate&&P.bufferForDate(key(date))?'<p class="month-closed-label">Rattrapage · ouvert</p>':'')+'<ul class="month-slots">' + slotsHtml + '</ul>' : slotsHtml) + '</article>';
    }
    grid.innerHTML = html;
    var empty = document.getElementById('month-calendar-empty');
    if (empty) empty.hidden = true;
  };

  document.addEventListener('DOMContentLoaded', function () {
    function ensureActionDialog(){
      if (document.getElementById('calendar-action-dialog')) return;
      document.body.insertAdjacentHTML('beforeend','<dialog id="calendar-action-dialog" class="dialog calendar-action-dialog"><div class="dialog-heading"><div><p class="eyebrow" id="calendar-action-eyebrow">Calendrier mensuel</p><h2 id="calendar-action-title"></h2></div></div><div id="calendar-action-content"></div><div class="dialog-actions"><button class="button button-secondary" type="button" id="calendar-action-close">Fermer</button></div></dialog>');
      document.getElementById('calendar-action-close').addEventListener('click',function(){P.closeDialog('calendar-action-dialog');});
      document.getElementById('calendar-action-content').addEventListener('click',function(event){var button=event.target.closest('button');if(!button)return;var action=button.dataset.calendarAction,id=button.dataset.matchId;if(action==='result'){P.closeDialog('calendar-action-dialog');P.resultMatch(id);}if(action==='schedule'){P.closeDialog('calendar-action-dialog');P.editSchedule(id);}if(action==='swap'){P.closeDialog('calendar-action-dialog');P.openSwap(id);}if(action==='sheet'){P.printMatchSheets(button.dataset.categoryId,id);}if(action==='place'){try{var match=P.state().matches.find(function(item){return item.id===id;}),date=button.dataset.date,time=button.dataset.time;if(!match)throw Error('Match introuvable.');if(P.slotConflict(id,date,time))throw Error('Ce créneau vient d’être occupé.');if(P.matchAvailabilityConflicts&&P.matchAvailabilityConflicts(match,date).length)throw Error('Une paire est indisponible à cette date.');if(P.matchWeekConflicts&&P.matchWeekConflicts(match,date).length)throw Error('Ce créneau ferait rejouer une paire deux fois dans la même semaine.');var previous={date:match.date,time:match.time};match.date=date;match.time=time;match.status='programmé';match.history=match.history||[];match.history.push({at:new Date().toISOString(),action:'placement-calendrier',from:previous,to:{date:date,time:time}});P.save('match.place.depuis.calendrier');P.closeDialog('calendar-action-dialog');P.renderAll();P.notify('Match placé au '+P.formatDateTime(date,time)+'.');}catch(error){P.notify(error.message,'error');}}});
    }
    P.openCalendarAction=function(matchId,date,time){
      ensureActionDialog();var dialog=document.getElementById('calendar-action-dialog'),title=document.getElementById('calendar-action-title'),eyebrow=document.getElementById('calendar-action-eyebrow'),content=document.getElementById('calendar-action-content'),st=P.state();
      if(matchId){var match=st.matches.find(function(item){return item.id===matchId;});if(!match)return;var category=st.categories.find(function(item){return item.id===match.categoryId;}),locked=['validé','forfait'].indexOf(match.status)>-1,phase=match.phase==='playoff'?match.round:match.phase;eyebrow.textContent=(category?category.name:'Catégorie')+' · '+(match.pool||'');title.textContent=P.formatDateTime(match.date,match.time);content.innerHTML='<section class="calendar-match-hero"><div><span class="calendar-status is-'+esc(match.status)+'">'+esc(match.status)+'</span><p>Match '+esc(phase)+' · '+esc(match.pool||'Sans poule')+'</p></div><strong>'+esc(match.time)+'</strong></section><section class="calendar-duel"><article><small>PAIRE RECEVANTE</small><strong>'+esc(P.pairLabel(match.home))+'</strong></article><div class="calendar-versus">VS</div><article><small>PAIRE ADVERSE</small><strong>'+esc(P.pairLabel(match.away))+'</strong></article></section><div class="calendar-match-info"><span>◷ '+esc(P.formatDateTime(match.date,match.time))+'</span><span>◉ '+esc(category?category.name:'Catégorie')+'</span></div><section class="calendar-action-section"><p class="eyebrow">Actions sur ce match</p><div class="calendar-action-grid">'+(locked?'':'<button class="calendar-action-card is-primary" type="button" data-calendar-action="result" data-match-id="'+match.id+'"><b>✓</b><span><strong>Résultat ou forfait</strong><small>Saisir le score et clôturer</small></span></button><button class="calendar-action-card" type="button" data-calendar-action="schedule" data-match-id="'+match.id+'"><b>◷</b><span><strong>Déplacer</strong><small>Choisir une nouvelle date</small></span></button><button class="calendar-action-card" type="button" data-calendar-action="swap" data-match-id="'+match.id+'"><b>↔</b><span><strong>Échanger</strong><small>Permuter avec un autre match</small></span></button>')+'<button class="calendar-action-card" type="button" data-calendar-action="sheet" data-match-id="'+match.id+'" data-category-id="'+match.categoryId+'"><b>▤</b><span><strong>Feuille de match</strong><small>Préparer l’impression</small></span></button></div></section>';
      }else{eyebrow.textContent='Créneau disponible';title.textContent=P.formatDateTime(date,time);var choices=st.matches.filter(function(match){return match.id&&['validé','forfait'].indexOf(match.status)===-1&&(!P.matchAvailabilityConflicts||!P.matchAvailabilityConflicts(match,date).length)&&(!P.matchWeekConflicts||!P.matchWeekConflicts(match,date).length);}).sort(function(a,b){return (a.date+'|'+a.time).localeCompare(b.date+'|'+b.time);});content.innerHTML='<section class="calendar-free-hero"><b>Créneau libre</b><span>'+esc(P.formatDateTime(date,time))+'</span><p>Seuls les matchs dont les quatre joueurs sont disponibles et qui ne rejouent pas cette semaine sont proposés.</p></section><p class="calendar-place-heading">Matchs compatibles <span>'+choices.length+'</span></p><div class="calendar-place-list">'+(choices.map(function(match){var cat=st.categories.find(function(item){return item.id===match.categoryId;});return '<button class="calendar-place-button" type="button" data-calendar-action="place" data-match-id="'+match.id+'" data-date="'+date+'" data-time="'+time+'"><span class="calendar-place-icon">＋</span><span class="calendar-place-match"><strong>'+esc(P.pairLabel(match.home))+' <i>VS</i> '+esc(P.pairLabel(match.away))+'</strong><small>'+esc(cat?cat.name:'Catégorie')+' · '+esc(match.pool||'')+' · actuellement '+esc(P.formatDateTime(match.date,match.time))+'</small></span><span class="calendar-place-arrow">›</span></button>';}).join('')||'<p class="empty-state">Aucun match compatible à placer.</p>')+'</div>';}
      P.openDialog('calendar-action-dialog');
    };
    ensureActionDialog();
    document.getElementById('month-calendar-grid').addEventListener('click',function(event){var target=event.target.closest('[data-calendar-match],[data-calendar-free]');if(!target)return;if(target.dataset.calendarMatch)P.openCalendarAction(target.dataset.calendarMatch);else{var parts=target.dataset.calendarFree.split('|');P.openCalendarAction('',parts[0],parts[1]);}});
    document.getElementById('month-calendar-previous').addEventListener('click', function () { cursor.setMonth(cursor.getMonth() - 1); P.renderMonthCalendar(); });
    document.getElementById('month-calendar-next').addEventListener('click', function () { cursor.setMonth(cursor.getMonth() + 1); P.renderMonthCalendar(); });
    document.querySelector('[data-view="month-calendar"]').addEventListener('click', P.renderMonthCalendar);
    var baseRenderAll = P.renderAll;
    P.renderAll = function () { baseRenderAll(); P.renderMonthCalendar(); };
  });
}());
