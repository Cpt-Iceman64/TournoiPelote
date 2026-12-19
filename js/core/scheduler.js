(function () {
  var P = window.Pelote = window.Pelote || {};
  var closed = new Set(['2026-11-11','2027-01-01','2027-04-05','2027-05-06','2027-05-17']);
  var holidays = [['2026-10-17','2026-11-01'],['2026-12-19','2027-01-03'],['2027-02-13','2027-02-28'],['2027-04-10','2027-04-25'],['2027-05-05','2027-05-09']];
  P.closedDates = closed;
  P.breaks = holidays;
  P.dateKey = function (d) { return new Date(d).toISOString().slice(0,10); };
  P.isPlayableDay = function (date) { var d=new Date(date+'T12:00:00'), day=d.getDay(), k=P.dateKey(d); return [1,2,4,5].indexOf(day)>-1 && !closed.has(k) && !holidays.some(function(r){return k>=r[0]&&k<=r[1];}); };
  P.playableDates = function (start, count) { var out=[], d=new Date(start+'T12:00:00'); while(out.length<count){if(P.isPlayableDay(P.dateKey(d))) out.push(P.dateKey(d)); d.setDate(d.getDate()+1);} return out; };
  P.roundRobin = function (ids) { var a=ids.slice(); if(a.length%2) a.push(null); var rounds=[]; for(var r=0;r<a.length-1;r++){var games=[];for(var i=0;i<a.length/2;i++){if(a[i]&&a[a.length-1-i]) games.push([a[i],a[a.length-1-i]]);} rounds.push(games); a.splice(1,0,a.pop());} return rounds; };
  P.feasibility = function (categoryId) { var st=P.state(), n=st.pairs.filter(function(x){return x.categoryId===categoryId&&x.active!==false;}).length; var games=n<2?0:n*(n-1); if(n>=12){var half=Math.ceil(n/2);games=2*(half*(half-1)+Math.floor(n/2)*(Math.floor(n/2)-1))+3;} else games+=3; var days=Math.ceil(games/(st.calendar.plannedPerDay||2)),reserves=Math.max(0,(st.calendar.slots||[]).length-(st.calendar.plannedPerDay||2)); return {pairs:n,matches:games,officialDays:days,reserveSlots:days*reserves}; };
  P.createLeague = function (categoryId) { var st=P.state(), category=st.categories.find(function(c){return c.id===categoryId;}),ps=st.pairs.filter(function(p){return p.categoryId===categoryId&&p.active!==false;}); if(ps.length<2) throw Error('Il faut au moins deux paires.'); if(st.matches.some(function(m){return m.categoryId===categoryId&&(m.status==='validé'||m.status==='forfait');})) throw Error('Impossible de recréer cette catégorie : elle contient déjà des résultats ou forfaits.'); st.matches=st.matches.filter(function(m){return m.categoryId!==categoryId||m.phase==='playoff';}); var pools=ps.length>=10?[ps.filter(function(_,i){return i%2===0;}),ps.filter(function(_,i){return i%2===1;})]:[ps], rounds=pools.map(function(pool){return P.roundRobin(pool.map(function(p){return p.id;}));}); ['aller','retour'].forEach(function(phase,pass){var maxRounds=Math.max.apply(null,rounds.map(function(rr){return rr.length;})); for(var ri=0;ri<maxRounds;ri++){rounds.forEach(function(rr,pi){(rr[ri]||[]).forEach(function(g){st.matches.push({id:P.id('m'),categoryId:categoryId,pool:pools.length===1?category.name:'Poule '+String.fromCharCode(65+pi),phase:phase,round:ri+1,home:pass?g[1]:g[0],away:pass?g[0]:g[1],status:'à programmer',scoreHome:null,scoreAway:null});});});}}); P.save('poules.generees'); return st.matches.filter(function(m){return m.categoryId===categoryId&&m.phase!=='playoff';}); };
  P.scheduleCategory = function (categoryId, start) {
    var st=P.state(), cfg=st.calendar, per=cfg.plannedPerDay||2;
    var todo=st.matches.filter(function(m){return m.categoryId===categoryId&&m.status!=='validé'&&m.status!=='forfait';});
    var occupied=new Set(st.matches.filter(function(m){return m.categoryId!==categoryId&&m.date&&m.time&&m.status!=='à programmer';}).map(function(m){return m.date+'|'+m.time;}));
    var slots=(cfg.slots||['12:15','12:40']).slice(0,per), cursor=new Date((start||cfg.start||cfg.startDate)+'T12:00:00'), available=[];
    while(available.length<todo.length){
      var date=P.dateKey(cursor);
      if(P.isPlayableDay(date)) slots.forEach(function(time){if(!occupied.has(date+'|'+time)) available.push({date:date,time:time});});
      cursor.setDate(cursor.getDate()+1);
    }
    todo.forEach(function(m,i){m.date=available[i].date;m.time=available[i].time;m.status='programmé';});
    P.save('calendrier.reprogramme'); return todo.length;
  };
  P.nextPhaseSlot = function(categoryId, phase) { var st=P.state(), last=st.matches.filter(function(m){return m.categoryId===categoryId&&m.phase===phase&&m.date;}).map(function(m){return m.date;}).sort().pop()||st.calendar.start||st.calendar.startDate; return P.playableDates(last,2).pop(); };
  P.generateTournament = function (start) {
    var st=P.state();
    if(st.matches.some(function(m){return m.status==='validé'||m.status==='forfait';})) throw Error('Impossible de régénérer : des résultats ou forfaits sont déjà enregistrés.');
    st.matches=[];
    st.categories.forEach(function(c){if(st.pairs.some(function(p){return p.categoryId===c.id&&p.active!==false;})) P.createLeague(c.id);});
    var queues=st.categories.map(function(c){return {id:c.id,matches:st.matches.filter(function(m){return m.categoryId===c.id&&m.status==='à programmer';})};}).filter(function(q){return q.matches.length;}),cursor=new Date((start||st.calendar.start)+'T12:00:00'),allSlots=st.calendar.slots||['12:15','12:40','13:05','13:30'],dailyTotal=Math.max(1,Math.min(+st.calendar.plannedPerDay||2,allSlots.length-1)),officialSlots=allSlots.slice(0,dailyTotal),dayTurn=0;
    while(queues.some(function(q){return q.matches.length;})){
      var date=P.dateKey(cursor);
      if(P.isPlayableDay(date)){
        for(var slotIndex=0;slotIndex<officialSlots.length;slotIndex++){
          var activeQueues=queues.filter(function(queue){return queue.matches.length;});if(!activeQueues.length)break;
          var queue=activeQueues[(dayTurn+slotIndex)%activeQueues.length],match=queue.matches.shift();match.date=date;match.time=officialSlots[slotIndex];match.status='programmé';
        }
        dayTurn++;
      }
      cursor.setDate(cursor.getDate()+1);
    }
    P.save('calendrier.intercale.par-categorie');
    P.save('championnat.genere.global');
    return st.matches.length;
  };
  P.formatDateTime = function(date,time){
    if(!date) return 'À programmer';
    var d=new Date(date+'T12:00:00'), days=['dimanche','lundi','mardi','mercredi','jeudi','vendredi','samedi'], months=['janvier','février','mars','avril','mai','juin','juillet','août','septembre','octobre','novembre','décembre'];
    return days[d.getDay()]+' '+String(d.getDate()).padStart(2,'0')+' '+months[d.getMonth()]+' '+(time||'').replace(':','h');
  };
  P.reportMatch = function(matchId,reason){
    var st=P.state(), match=st.matches.find(function(m){return m.id===matchId;});
    if(!match || match.status==='validé' || match.status==='forfait') throw Error('Ce match ne peut plus être reporté.');
    var phaseMatches=st.matches.filter(function(m){return m.categoryId===match.categoryId&&m.phase===match.phase&&m.id!==match.id&&m.date;});
    var phaseEnd=phaseMatches.map(function(m){return m.date;}).sort().pop()||match.date; var plan=st.calendar.plan,buffer=plan&&plan[match.phase==='aller'?'allerBuffer':'retourBuffer'];if(match.phase!=='playoff'&&buffer)phaseEnd=buffer.end;
    var occupied=new Set(st.matches.filter(function(m){return m.id!==match.id&&m.date&&m.time&&m.status!=='à programmer';}).map(function(m){return m.date+'|'+m.time;}));
    var reserve=(st.calendar.slots||['12:15','12:40','13:05','13:30']).slice(2);
    if(!reserve.length) reserve=['13:05','13:30'];
    var cursor=new Date((new Date()>new Date(match.date+'T23:59:59')?P.dateKey(new Date()):match.date)+'T12:00:00'), slot=null;
    while(P.dateKey(cursor)<=phaseEnd&&!slot){
      var day=P.dateKey(cursor);
      var reportSlots=buffer&&day>=buffer.start&&day<=buffer.end?st.calendar.slots:reserve; if(P.isPlayableDay(day)) reportSlots.some(function(time){if(!occupied.has(day+'|'+time)){slot={date:day,time:time};return true;}return false;});
      cursor.setDate(cursor.getDate()+1);
    }
    match.history=match.history||[];match.history.push({at:new Date().toISOString(),action:'report',reason:reason||''});match.reportReason=reason||'';
    if(slot){match.date=slot.date;match.time=slot.time;match.status='reporté';P.save('match.reporte.repli');return {type:'repli',date:slot.date,time:slot.time};}
    match.status='à arbitrer';P.save('match.reporte.sans-creneau');return {type:'arbitrage'};
  };
  P.forfeitMatch = function(matchId,loserId,reason){
    var st=P.state(),match=st.matches.find(function(m){return m.id===matchId;});
    if(!match || (loserId!==match.home&&loserId!==match.away)) throw Error('Forfait impossible.');
    match.scoreHome=loserId===match.home?0:10;match.scoreAway=loserId===match.away?0:10;match.status='forfait';match.forfeitReason=reason||'';match.history=match.history||[];match.history.push({at:new Date().toISOString(),action:'forfait',loserId:loserId,reason:reason||''});P.save('match.forfait');
  };
  P.nextFreeSlot=function(afterDate,excludeId){
    var st=P.state(),occupied=new Set(st.matches.filter(function(m){return m.id!==excludeId&&m.date&&m.time&&m.status!=='à programmer';}).map(function(m){return m.date+'|'+m.time;})),slots=st.calendar.slots||['12:15','12:40','13:05','13:30'],cursor=new Date(afterDate+'T12:00:00');
    for(var guard=0;guard<400;guard++){var date=P.dateKey(cursor);if(P.isPlayableDay(date)){for(var i=0;i<slots.length;i++)if(!occupied.has(date+'|'+slots[i]))return {date:date,time:slots[i]};}cursor.setDate(cursor.getDate()+1);}throw Error('Aucun créneau disponible sur la période.');
  };
  P.weekKey=function(date){var d=new Date(date+'T12:00:00'),offset=(d.getDay()+6)%7;d.setDate(d.getDate()-offset);return P.dateKey(d);};
  P.matchWeekConflicts=function(match,date,ignoreId){
    if(!match||!date)return [];
    var week=P.weekKey(date);
    return P.state().matches.filter(function(other){
      if(!other.date||other.id===match.id||other.id===ignoreId||other.status==='à programmer')return false;
      return P.weekKey(other.date)===week&&(other.home===match.home||other.home===match.away||other.away===match.home||other.away===match.away);
    });
  };
  P.assignExceptionalSlot=function(matchId){
    var st=P.state(),match=st.matches.find(function(m){return m.id===matchId;}),last=st.matches.filter(function(m){return m.categoryId===match.categoryId&&m.phase===match.phase&&m.date;}).map(function(m){return m.date;}).sort().pop()||P.dateKey(new Date()),slot=P.nextFreeSlot(last,matchId);
    match.date=slot.date;match.time=slot.time;match.status='programmé';match.history=match.history||[];match.history.push({at:new Date().toISOString(),action:'exception',date:slot.date,time:slot.time});P.save('match.creneau.exceptionnel');return slot;
  };
  P.delayDownstream=function(matchId){
    var st=P.state(),match=st.matches.find(function(m){return m.id===matchId;}),order={aller:1,retour:2,playoff:3},phaseOrder=order[match.phase]||1,last=st.matches.filter(function(m){return m.categoryId===match.categoryId&&m.phase===match.phase&&m.date;}).map(function(m){return m.date;}).sort().pop()||P.dateKey(new Date()),slot=P.nextFreeSlot(last,matchId);
    match.date=slot.date;match.time=slot.time;match.status='programmé';
    var cursor=slot.date,downstream=st.matches.filter(function(m){return m.categoryId===match.categoryId&&m.id!==matchId&&(order[m.phase]||1)>phaseOrder&&m.status!=='validé'&&m.status!=='forfait';}).sort(function(a,b){return (a.date+'|'+a.time).localeCompare(b.date+'|'+b.time);});
    downstream.forEach(function(m){var next=P.nextFreeSlot(cursor,m.id);m.date=next.date;m.time=next.time;m.status='programmé';cursor=next.date;});
    match.history=match.history||[];match.history.push({at:new Date().toISOString(),action:'phase-delay',date:slot.date,time:slot.time});P.save('phase.decalee');return {slot:slot,moved:downstream.length};
  };
  P.swapMatches=function(firstId,secondId){
    var st=P.state(),first=st.matches.find(function(m){return m.id===firstId;}),second=st.matches.find(function(m){return m.id===secondId;});
    if(!first||!second||first.id===second.id) throw Error('Choisis deux matchs différents.');
    if(['validé','forfait'].indexOf(first.status)>-1||['validé','forfait'].indexOf(second.status)>-1) throw Error('Un match validé ou forfait ne peut pas être échangé.');
    if(!first.date||!first.time||!second.date||!second.time) throw Error('Les deux matchs doivent déjà être programmés.');
    if(P.matchAvailabilityConflicts&&(P.matchAvailabilityConflicts(first,second.date).length||P.matchAvailabilityConflicts(second,first.date).length)) throw Error('Cet échange placerait au moins une paire sur une période d’indisponibilité.');
    if(P.matchWeekConflicts&&(P.matchWeekConflicts(first,second.date,second.id).length||P.matchWeekConflicts(second,first.date,first.id).length)) throw Error('Cet échange ferait rejouer une paire deux fois dans la même semaine.');
    var firstSlot={date:first.date,time:first.time},secondSlot={date:second.date,time:second.time},at=new Date().toISOString();
    first.date=secondSlot.date;first.time=secondSlot.time;second.date=firstSlot.date;second.time=firstSlot.time;
    first.status='programmé';second.status='programmé';
    first.history=first.history||[];second.history=second.history||[];
    first.history.push({at:at,action:'echange-creneau',with:second.id,from:firstSlot,to:secondSlot});
    second.history.push({at:at,action:'echange-creneau',with:first.id,from:secondSlot,to:firstSlot});
    P.save('matchs.creneaux.echanges');return {first:first,second:second};
  };
}());
