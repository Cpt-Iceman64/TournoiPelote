(function () {
  var P = window.Pelote;
  function addDays(date, count) { var d = new Date(date + 'T12:00:00'); d.setDate(d.getDate() + count); return P.dateKey(d); }
  function bufferAfter(date) {
    // The following Monday starts the complete catch-up week.
    var delta = (8 - new Date(date + 'T12:00:00').getDay()) % 7;
    if (!delta) delta = 7;
    var start = addDays(date, delta);
    return {start:start, end:addDays(start,6), next:addDays(start,7)};
  }
  P.bufferForDate = function(date) { var plan=P.state().calendar.plan; return plan && [plan.allerBuffer,plan.retourBuffer].find(function(b){return date>=b.start && date<=b.end;}); };
  P.buildSeasonPlan = function(start, preserveLeague) {
    var st=P.state(), slots=st.calendar.slots.slice(0,st.calendar.plannedPerDay||2), cursor=start||st.calendar.start, plan={};
    if(!slots.length) throw Error('Configure au moins un créneau.');
    function assign(matches, from) {
      var queues=st.categories.map(function(c){return matches.filter(function(m){return m.categoryId===c.id;});}), turn=0, last=from;
      cursor=from;
      for(var guard=0;queues.some(function(q){return q.length;});guard++) {
        if(guard>2000) throw Error('Calendrier impossible.');
        if(P.isPlayableDay(cursor)) {
          slots.forEach(function(time,index){
            var available=queues.filter(function(q){return q.length;}); if(!available.length)return;
            var m=available[(turn+index)%available.length].shift();m.date=cursor;m.time=time;m.status='programmé';last=cursor;
          });turn++;
        }cursor=addDays(cursor,1);
      }return {start:matches.map(function(m){return m.date;}).sort()[0],end:last};
    }
    var league=st.matches.filter(function(m){return m.phase!=='playoff';});
    function existingRange(phase){var dates=league.filter(function(m){return m.phase===phase;}).map(function(m){return m.date;}).sort();return {start:dates[0],end:dates[dates.length-1]};}
    plan.aller=preserveLeague?existingRange('aller'):assign(league.filter(function(m){return m.phase==='aller';}),cursor);
    plan.allerBuffer=bufferAfter(plan.aller.end);
    plan.retour=preserveLeague?existingRange('retour'):assign(league.filter(function(m){return m.phase==='retour';}),plan.allerBuffer.next);
    plan.retourBuffer=bufferAfter(plan.retour.end);
    st.calendar.plan=plan;
    st.matches=league;
    var stages=[['Quart de finale',4],['Demi-finale',2],['Finale',1]], sourceRounds=[];
    stages.forEach(function(stage,stageIndex){
      var matches=[], currentSources={};
      st.categories.forEach(function(cat){
        var pools=league.filter(function(m){return m.categoryId===cat.id;}).map(function(m){return m.pool;}).filter(function(p,i,a){return a.indexOf(p)===i;}).sort();
        if(pools.length!==2) return;
        var codes=[['A1','B4'],['B2','A3'],['B1','A4'],['A2','B3']];
        currentSources[cat.id]=[];
        for(var i=0;i<stage[1];i++) {
          var homeSource=stageIndex===0?{pool:pools[codes[i][0][0]==='A'?0:1],rank:+codes[i][0][1]}:{matchId:sourceRounds[cat.id][i*2]};
          var awaySource=stageIndex===0?{pool:pools[codes[i][1][0]==='A'?0:1],rank:+codes[i][1][1]}:{matchId:sourceRounds[cat.id][i*2+1]};
          var m={id:P.id('m'),categoryId:cat.id,phase:'playoff',round:stage[0]+(stage[1]>1?' '+(i+1):''),home:null,away:null,homeSource:homeSource,awaySource:awaySource,pendingQualification:true,scoreHome:null,scoreAway:null};
          matches.push(m);currentSources[cat.id].push(m.id);
        }
      });
      var from=stageIndex===0?plan.retourBuffer.next:addDays(plan[stages[stageIndex-1][0]].end,1);
      if(matches.length) {plan[stage[0]]=assign(matches,from);st.matches=st.matches.concat(matches);}
      sourceRounds=currentSources;
    });
    P.resolvePlayoffs();P.save('planning.saison-complete');return st.matches.length;
  };
  var generate=P.generateTournament;
  function assertNotPublished(){if(P.state().calendar.publishedSchedule)throw Error('Le calendrier importé est déjà communiqué aux joueurs. Régénération bloquée : utilise Déplacer ou Échanger pour une modification ponctuelle.');}
  P.generateTournament=function(start){assertNotPublished();generate(start);return P.buildSeasonPlan(start);};
  var createLeague=P.createLeague;
  P.createLeague=function(cat){assertNotPublished();return createLeague(cat);};
  P.completeImportedSchedule=function(){
    var st=P.state(),league=st.matches.filter(function(m){return m.phase!=='playoff';});
    if(!league.length)return;
    st.calendar.publishedSchedule=true;
    var finals=st.matches.filter(function(m){return m.phase==='playoff';});
    // Never rebuild existing final rounds or change a single imported league fixture.
    if(finals.length||!league.some(function(m){return m.phase==='aller';})||!league.some(function(m){return m.phase==='retour';})||league.some(function(m){return !m.date||!m.time;}))return;
    var snapshot=JSON.stringify(league),pairs=JSON.stringify(st.pairs),categories=JSON.stringify(st.categories);
    P.buildSeasonPlan(st.calendar.start,true);
    if(snapshot!==JSON.stringify(st.matches.filter(function(m){return m.phase!=='playoff';}))||pairs!==JSON.stringify(st.pairs)||categories!==JSON.stringify(st.categories))throw Error('Le calendrier de référence ne doit jamais être modifié.');
  };
  var importJson=P.importJson;
  P.importJson=function(text){var previous=JSON.stringify(P.state());try{importJson(text);P.completeImportedSchedule();P.save('import.calendrier-preserve');}catch(error){P.data=JSON.parse(previous);P.save('import.annule');throw error;}};
  var load=P.load;
  P.load=function(){load();if(P.state().matches.length&&!P.state().calendar.plan){P.completeImportedSchedule();P.save('calendrier.existant-preserve');}return P.state();};
  var scheduleCategory=P.scheduleCategory;
  P.scheduleCategory=function(cat,start){if(P.state().calendar.plan)throw Error('Le planning complet est déjà établi. Utilise Déplacer ou Échanger pour conserver les semaines de rattrapage et les phases finales.');return scheduleCategory(cat,start);};
  P.resolvePlayoffs=function(){
    var st=P.state();
    function resolve(source,cat) {
      if(!source)return null;
      if(source.pool) {
        var league=st.matches.filter(function(m){return m.categoryId===cat&&m.phase!=='playoff';});
        if(!league.length||league.some(function(m){return ['validé','forfait'].indexOf(m.status)<0;}))return null;
        var row=P.ranking(cat,source.pool)[source.rank-1];return row?row.pair.id:null;
      }
      var match=st.matches.find(function(m){return m.id===source.matchId;});
      // Double forfait (0-0) : aucun vainqueur, le tour suivant reste en attente.
      if(match&&match.forfeitType==='double')return null;
      return match&&['validé','forfait'].indexOf(match.status)>=0?(match.scoreHome>match.scoreAway?match.home:match.away):null;
    }
    st.matches.filter(function(m){return m.homeSource;}).forEach(function(m){
      if(['validé','forfait'].indexOf(m.status)>=0)return;
      m.home=resolve(m.homeSource,m.categoryId);m.away=resolve(m.awaySource,m.categoryId);m.pendingQualification=!(m.home&&m.away);
    });
  };
  P.fixtureLabel=function(m,side){
    if(m[side])return P.pairLabel(m[side]);
    var source=m[side+'Source'];if(!source)return 'À déterminer';
    if(source.pool)return source.rank+(source.rank===1?'er':'e')+' '+source.pool;
    var previous=P.state().matches.find(function(x){return x.id===source.matchId;});return 'Vainqueur '+(previous?previous.round:'à déterminer');
  };
  var oldGeneratePlayoffs=P.generatePlayoffs;
  P.generatePlayoffs=function(cat,size){
    if(P.state().matches.some(function(m){return m.categoryId===cat&&m.homeSource;})){P.resolvePlayoffs();P.save('playoffs.qualifications');P.renderAll();P.notify('Les phases finales sont déjà planifiées ; les qualifiés se mettent à jour après validation des résultats.');return;}
    return oldGeneratePlayoffs(cat,size);
  };
  var result=P.resultMatch;
  P.resultMatch=function(id){var m=P.state().matches.find(function(x){return x.id===id;});if(m&&m.pendingQualification)return P.notify('Les deux participants doivent être qualifiés avant la saisie du résultat.','error');return result(id);};
  var save=P.save;
  P.save=function(action){P.resolvePlayoffs();return save(action);};
  document.addEventListener('DOMContentLoaded',function(){
    var render=P.renderAll;
    P.renderAll=function(){P.resolvePlayoffs();render();
      ['matches','playoffs'].forEach(function(view){
        var cat=document.getElementById(view==='matches'?'match-category':'playoff-category').value;
        var matches=P.state().matches.filter(function(m){return m.categoryId===cat&&(view==='matches'||m.phase==='playoff');});
        document.querySelectorAll('#'+view+'-table-body tr').forEach(function(row,i){var m=matches[i-1];if(!m||!m.homeSource)return;
          row.cells[view==='matches'?2:1].textContent=P.fixtureLabel(m,'home')+' / '+P.fixtureLabel(m,'away');
          if(m.pendingQualification){row.cells[3].textContent='Participants à déterminer';var button=row.querySelector('[data-result],[data-playoff-result]');if(button)button.disabled=true;}
        });
      });
      var plan=P.state().calendar.plan;
      if(plan){var box=document.getElementById('milestones-body');['allerBuffer','retourBuffer'].forEach(function(key){var b=plan[key],card=document.createElement('article');card.className='summary-card';card.innerHTML='<span>Rattrapage après '+(key==='allerBuffer'?'aller':'retour')+'</span><p>'+P.formatDateTime(b.start,'')+' → '+P.formatDateTime(b.end,'')+'</p><p>Créneaux disponibles pour les reports</p>';box.appendChild(card);});}
    };P.renderAll();
  });
}());
