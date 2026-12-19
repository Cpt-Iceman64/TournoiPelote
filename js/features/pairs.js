(function(){
  var P=window.Pelote=window.Pelote||{};
  function byId(id){return document.getElementById(id);}
  P.openPair=function(id){
    var pair=id&&P.state().pairs.find(function(item){return item.id===id;}),form=byId('pair-form');
    form.reset();byId('pair-id').value=pair?pair.id:'';
    if(pair){
      byId('pair-category').value=pair.categoryId;
      byId('player-one-first-name').value=pair.players[0].firstName;
      byId('player-one-last-name').value=pair.players[0].lastName;
      byId('player-two-first-name').value=pair.players[1].firstName;
      byId('player-two-last-name').value=pair.players[1].lastName;
      byId('pair-class-name').value=pair.className||'';
    }
    P.openDialog('pair-dialog');
  };
  P.savePair=function(){
    var st=P.state(),id=byId('pair-id').value,pair=id&&st.pairs.find(function(item){return item.id===id;}),data={categoryId:byId('pair-category').value,className:byId('pair-class-name').value,players:[{firstName:byId('player-one-first-name').value,lastName:byId('player-one-last-name').value},{firstName:byId('player-two-first-name').value,lastName:byId('player-two-last-name').value}]};
    if(pair&&pair.categoryId!==data.categoryId&&st.matches.some(function(match){return match.home===pair.id||match.away===pair.id;})){P.notify('La catégorie d’une paire ne peut plus changer après la génération de ses matchs.','error');return;}
    if(pair)Object.assign(pair,data);
    else{data.id=P.id('pair');data.number=Math.max(0,...st.pairs.map(function(item){return item.number||0;}))+1;data.active=true;st.pairs.push(data);}
    P.save();P.closeDialog('pair-dialog');P.renderAll();
  };
}());
