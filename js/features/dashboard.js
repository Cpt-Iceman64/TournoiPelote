(function(){
  var P=window.Pelote=window.Pelote||{};
  document.addEventListener('DOMContentLoaded',function(){
    var button=document.getElementById('generate-tournament-button');
    if(button) button.addEventListener('click',function(){
      var st=P.state(), active=st.pairs.filter(function(p){return p.active!==false;}).length;
      if(active<4) return P.notify('Ajoute au moins deux paires dans chaque catégorie avant de générer.','error');
      if(!confirm('Générer et programmer toutes les catégories ? Les calendriers non joués seront remplacés.')) return;
      try { var total=P.generateTournament(st.calendar.start); P.renderAll(); P.notify(total+' matchs générés sans chevauchement.'); }
      catch(error){ P.notify(error.message,'error'); }
    });
    var calendarButton=document.getElementById('global-calendar-button');
    if(calendarButton) calendarButton.addEventListener('click',function(){var dates=P.state().matches.filter(function(m){return m.date;}).map(function(m){return m.date;}).sort(),today=P.dateKey(new Date()),next=dates.find(function(date){return date>=today;})||P.state().calendar.start;document.getElementById('calendar-print-start').value=next;P.openDialog('calendar-print-dialog');});
    document.getElementById('calendar-print-form').addEventListener('submit',function(event){event.preventDefault();P.closeDialog('calendar-print-dialog');P.printGlobalCalendar(document.getElementById('calendar-print-start').value,document.getElementById('calendar-print-weeks').value);});
    document.getElementById('cancel-calendar-print-button').addEventListener('click',function(){P.closeDialog('calendar-print-dialog');});
    document.getElementById('matches-table-body').addEventListener('click',function(event){
      if(event.target.dataset.sheet) P.printMatchSheets(document.getElementById('match-category').value,event.target.dataset.sheet);
      if(event.target.dataset.report){
        var reason=prompt('Motif du report (facultatif) :','');
        if(reason===null)return;
        try{var result=P.reportMatch(event.target.dataset.report,reason);P.renderAll();P.notify(result.type==='repli'?'Match reporté au '+P.formatDateTime(result.date,result.time):'Aucun créneau de repli dans cette phase : décision AED requise.',result.type==='repli'?'':'error');}catch(error){P.notify(error.message,'error');}
      }
      if(event.target.dataset.forfeit){
        var id=event.target.dataset.forfeit,match=P.state().matches.find(function(item){return item.id===id;}),home=P.pairLabel(match.home),away=P.pairLabel(match.away),answer=prompt('Quelle paire est forfait ?\n1 — '+home+'\n2 — '+away,'');
        if(answer===null)return;var loser=answer==='1'?match.home:answer==='2'?match.away:null;if(!loser)return P.notify('Choisis 1 ou 2.','error');
        var reason=prompt('Motif du forfait (facultatif) :','');if(reason===null)return;
        try{P.forfeitMatch(id,loser,reason);P.renderAll();P.notify('Forfait enregistré.');}catch(error){P.notify(error.message,'error');}
      }
      if(event.target.dataset.decide){
        var id=event.target.dataset.decide,choice=prompt('Aucun créneau de repli. Choisir :\n1 — créneau exceptionnel\n2 — décaler la suite du calendrier\n3 — forfait administratif','');
        if(choice===null)return;
        try{
          if(choice==='1'){var exceptional=P.assignExceptionalSlot(id);P.notify('Créneau exceptionnel : '+P.formatDateTime(exceptional.date,exceptional.time));}
          else if(choice==='2'){var delayed=P.delayDownstream(id);P.notify('Phase décalée : '+delayed.moved+' match(s) déplacé(s).');}
          else if(choice==='3'){var current=P.state().matches.find(function(m){return m.id===id;}),loser=prompt('Forfait : 1 pour '+P.pairLabel(current.home)+', 2 pour '+P.pairLabel(current.away),'');if(loser!=='1'&&loser!=='2')throw Error('Choisis 1 ou 2.');P.forfeitMatch(id,loser==='1'?current.home:current.away,'Forfait administratif');P.notify('Forfait administratif enregistré.');}
          else throw Error('Choisis 1, 2 ou 3.');
          P.renderAll();
        }catch(error){P.notify(error.message,'error');}
      }
    });
    var baseRenderMatches=P.renderMatches;
    var baseRenderDashboard=P.renderDashboard;
    var baseFillCategories=P.fillCategories;
    P.fillCategories=function(){
      baseFillCategories();
      ['category-filter','match-category','ranking-category','playoff-category','admin-category','pair-category','print-category'].forEach(function(id){
        var select=document.getElementById(id);if(!select)return;
        select.hidden=true;
        var old=select.parentElement.querySelector('.category-toggle');if(old)old.remove();
        var toggle=document.createElement('div');toggle.className='category-toggle';toggle.setAttribute('role','group');toggle.setAttribute('aria-label','Choix de catégorie');
        Array.prototype.forEach.call(select.options,function(option){var button=document.createElement('button');button.type='button';button.className='category-toggle-button'+(option.value===select.value?' is-active':'');button.textContent=option.text;button.addEventListener('click',function(){Array.prototype.forEach.call(toggle.children,function(item){item.classList.remove('is-active');});button.classList.add('is-active');select.value=option.value;select.dispatchEvent(new Event('change',{bubbles:true}));});toggle.appendChild(button);});
        select.insertAdjacentElement('afterend',toggle);
      });
    };
    P.renderRanking=function(){
      var category=document.getElementById('ranking-category').value,st=P.state(),container=document.getElementById('ranking-pools'),empty=document.getElementById('ranking-empty'),pools=st.matches.filter(function(match){return match.categoryId===category&&match.phase!=='playoff'&&match.pool;}).map(function(match){return match.pool;}).filter(function(pool,index,all){return all.indexOf(pool)===index;}).sort();
      function table(pool){var rows=P.ranking(category,pool);return '<article class="ranking-pool"><header><span>Classement séparé</span><h3>'+pool+'</h3></header><div class="table-wrap"><table><thead><tr><th>#</th><th>Paire</th><th>J</th><th>G</th><th>P</th><th>PF</th><th>PC</th><th>Diff.</th><th>Pts</th></tr></thead><tbody>'+rows.map(function(row,index){return '<tr><td>'+ (index+1)+'</td><td>'+P.pairLabel(row.pair.id)+'</td><td>'+row.played+'</td><td>'+row.wins+'</td><td>'+row.losses+'</td><td>'+row.for+'</td><td>'+row.against+'</td><td>'+ (row.diff>0?'+':'')+row.diff+'</td><td><strong>'+row.pts+'</strong></td></tr>';}).join('')+'</tbody></table></div></article>';}
      container.innerHTML=pools.map(table).join('');
      empty.hidden=pools.length>0;
    };
    P.renderDashboard=function(){
      baseRenderDashboard();
      var st=P.state(),body=document.getElementById('milestones-body'),empty=document.getElementById('milestones-empty');
      var cards=st.categories.map(function(category){
        function range(phase){var dates=st.matches.filter(function(m){return m.categoryId===category.id&&m.phase===phase&&m.date;}).map(function(m){return m.date+'|'+(m.time||'');}).sort();return dates.length?{start:dates[0].split('|'),end:dates[dates.length-1].split('|')}:null;}
        var aller=range('aller'),retour=range('retour'),playoff=range('playoff');
        if(!aller&&!retour&&!playoff)return '';
        function line(label,value){return '<p><strong>'+label+'</strong> '+(value?P.formatDateTime(value[0],value[1]):'à générer')+'</p>';}
        return '<article class="summary-card milestone-card"><span>'+category.name+'</span>'+line('Début aller :',aller&&aller.start)+line('Fin aller :',aller&&aller.end)+line('Début retour :',retour&&retour.start)+line('Fin retour :',retour&&retour.end)+line('Play-offs :',playoff&&playoff.start)+'</article>';
      }).filter(Boolean);
      body.innerHTML=cards.join('');empty.hidden=cards.length>0;
    };
    P.renderMatches=function(){
      baseRenderMatches();
      var category=document.getElementById('match-category').value;
      var matches=P.state().matches.filter(function(m){return m.categoryId===category;}).slice().sort(function(first,second){return ((first.date||'9999-12-31')+'|'+(first.time||'99:99')).localeCompare((second.date||'9999-12-31')+'|'+(second.time||'99:99'));});
      var categoryName=(P.state().categories.find(function(c){return c.id===category;})||{}).name||'';
      var singlePool=new Set(matches.filter(function(m){return m.phase!=='playoff';}).map(function(m){return m.pool;})).size===1;
      document.querySelectorAll('#matches-table-body tr').forEach(function(row,index){
        if(index===0) return;
        var match=matches[index-1], cell=row.cells[0];
        if(match&&cell){
          cell.textContent=P.formatDateTime(match.date,match.time);
          if(singlePool&&match.phase!=='playoff') row.cells[1].textContent=match.phase+' · '+categoryName;
          var status=match.status==='validé'?'<span class="match-status is-validated">'+match.scoreHome+' – '+match.scoreAway+'</span>':match.status==='forfait'?'<span class="match-status is-forfeit">'+(match.forfeitType==='double'?'Double forfait':'Forfait')+' · '+match.scoreHome+' – '+match.scoreAway+'</span>':match.status==='reporté'?'<span class="match-status is-reported">Reporté</span>':match.status==='à arbitrer'?'<span class="match-status is-alert">Décision AED requise</span>':'<span class="match-status is-planned">À jouer</span>';
          row.cells[3].innerHTML=status;
          var locked=match.status==='validé'||match.status==='forfait';
          row.cells[4].insertAdjacentHTML('beforeend',' <button class="text-button" type="button" data-sheet="'+match.id+'">Feuille</button>'+(locked?'':'<button class="text-button" type="button" data-report="'+match.id+'">Reporter</button>')+(match.status==='à arbitrer'?'<button class="text-button" type="button" data-decide="'+match.id+'">Décider</button>':''));
        }
      });
    };
    P.renderAll();
  });
}());
