(function(){
  var P=window.Pelote=window.Pelote||{};
  function winner(match){if(match.forfeitType==='double')return null;return +match.scoreHome>+match.scoreAway?match.home:match.away;}
  function slotAfter(date){return P.nextFreeSlot(P.playableDates(date,2).pop());}
  function addMatch(state,categoryId,round,home,away,slot){state.matches.push({id:P.id('m'),categoryId:categoryId,phase:'playoff',round:round,home:home,away:away,status:'programmé',date:slot.date,time:slot.time,scoreHome:null,scoreAway:null});}
  function nextSlot(previous){return P.nextFreeSlot(previous.date);}
  P.generatePlayoffs=function(categoryId,format){
    var st=P.state(),league=st.matches.filter(function(m){return m.categoryId===categoryId&&m.phase!=='playoff';}),existing=st.matches.filter(function(m){return m.categoryId===categoryId&&m.phase==='playoff';}),formatField=document.getElementById('playoff-format'),size=Number(format)||(formatField&&Number(formatField.value))||4;
    if(!league.length)throw Error('Génère d’abord le championnat.');
    if(league.some(function(m){return m.status!=='validé'&&m.status!=='forfait';}))throw Error('Valide ou déclare forfait tous les matchs de championnat avant les play-offs.');
    if(existing.length){
      var quarters=existing.filter(function(m){return String(m.round).indexOf('Quart de finale')===0;}),semis=existing.filter(function(m){return String(m.round).indexOf('Demi-finale')===0;}),finale=existing.find(function(m){return m.round==='Finale';});
      if(finale)throw Error('La finale est déjà générée.');
      if(quarters.length&& !semis.length){
        if(quarters.length!==4)throw Error('Les quarts de finale existants sont incomplets.');
        if(quarters.some(function(m){return m.status!=='validé'&&m.status!=='forfait';}))throw Error('Valide les quatre quarts de finale avant de générer les demi-finales.');
        var quarterLast=quarters.map(function(m){return m.date;}).sort().pop(),quarterOne=slotAfter(quarterLast);
        if(quarters.some(function(m){return !winner(m);}))throw Error('Un double forfait en quart de finale ne désigne aucun vainqueur : corrige ce match avant de générer les demi-finales.');addMatch(st,categoryId,'Demi-finale 1',winner(quarters[0]),winner(quarters[1]),quarterOne);
        var quarterTwo=nextSlot(quarterOne);
        addMatch(st,categoryId,'Demi-finale 2',winner(quarters[2]),winner(quarters[3]),quarterTwo);
        P.save('demi-finales.generees');P.renderAll();P.notify('Demi-finales générées : valide-les puis clique à nouveau sur Générer pour créer la finale.');return;
      }
      if(semis.length!==2)throw Error('Les play-offs existants sont incomplets.');
      if(semis.some(function(m){return m.status!=='validé'&&m.status!=='forfait';}))throw Error('Valide les deux demi-finales avant de générer la finale.');
      var last=semis.map(function(m){return m.date;}).sort().pop(),slot=slotAfter(last);
      if(semis.some(function(m){return !winner(m);}))throw Error('Un double forfait en demi-finale ne désigne aucun vainqueur : corrige ce match avant de générer la finale.');addMatch(st,categoryId,'Finale',winner(semis[0]),winner(semis[1]),slot);
      P.save('finale.generee');P.renderAll();P.notify('Finale générée et programmée.');return;
    }
    var pools=league.map(function(m){return m.pool;}).filter(function(x,i,a){return a.indexOf(x)===i;}),qualified=[];
    if(size===8){
      if(pools.length!==2)throw Error('Le format « 4 premiers de chaque poule » nécessite exactement deux poules.');
      var firstPool=P.ranking(categoryId,pools[0]).slice(0,4).map(function(x){return x.pair.id;}),secondPool=P.ranking(categoryId,pools[1]).slice(0,4).map(function(x){return x.pair.id;});
      if(firstPool.length<4||secondPool.length<4)throw Error('Il faut au moins quatre paires classées dans chaque poule.');
      var quartersStart=league.map(function(m){return m.date;}).sort().pop(),q1=slotAfter(quartersStart);
      addMatch(st,categoryId,'Quart de finale 1',firstPool[0],secondPool[3],q1);
      var q2=nextSlot(q1);
      addMatch(st,categoryId,'Quart de finale 2',secondPool[1],firstPool[2],q2);
      var q3=nextSlot(q2);
      addMatch(st,categoryId,'Quart de finale 3',secondPool[0],firstPool[3],q3);
      var q4=nextSlot(q3);
      addMatch(st,categoryId,'Quart de finale 4',firstPool[1],secondPool[2],q4);
      P.save('quarts-de-finale.generes');P.renderAll();P.notify('Quarts de finale générés : les quatre premiers de chaque poule sont qualifiés.');return;
    }
    if(size===2&&pools.length>1){pools.forEach(function(pool){qualified=qualified.concat(P.ranking(categoryId,pool).slice(0,1).map(function(x){return x.pair.id;}));});}
    else if(pools.length>1){pools.forEach(function(pool){qualified=qualified.concat(P.ranking(categoryId,pool).slice(0,2).map(function(x){return x.pair.id;}));});}
    else qualified=P.ranking(categoryId).slice(0,size).map(function(x){return x.pair.id;});
    if(size===2){
      if(qualified.length<2)throw Error('Pas assez de paires classées pour une finale.');
      var directSlot=slotAfter(league.map(function(m){return m.date;}).sort().pop());
      addMatch(st,categoryId,'Finale',qualified[0],qualified[1],directSlot);
    }else{
      if(qualified.length<4)throw Error('Pas assez de paires classées pour des demi-finales.');
      var start=league.map(function(m){return m.date;}).sort().pop(),one=slotAfter(start);
      addMatch(st,categoryId,'Demi-finale 1',qualified[0],qualified[3],one);
      var two=P.nextFreeSlot(one.date);
      addMatch(st,categoryId,'Demi-finale 2',qualified[1],qualified[2],two);
    }
    P.save('playoffs.generes');P.renderAll();P.notify(size===2?'Finale générée et programmée.':'Demi-finales générées : valide-les puis clique à nouveau sur Générer pour créer la finale.');
  };
  document.addEventListener('DOMContentLoaded',function(){
    document.getElementById('playoffs-table-body').addEventListener('click',function(event){
      if(event.target.dataset.playoffResult)P.resultMatch(event.target.dataset.playoffResult);
      if(event.target.dataset.playoffSchedule)P.editSchedule(event.target.dataset.playoffSchedule);
      if(event.target.dataset.playoffSwap)P.openSwap(event.target.dataset.playoffSwap);
      if(event.target.dataset.playoffSheet)P.printMatchSheets(document.getElementById('playoff-category').value,event.target.dataset.playoffSheet);
    });
  });
}());
