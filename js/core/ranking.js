(function(){
  var P=window.Pelote=window.Pelote||{};
  P.ranking=function(categoryId,pool){
    var st=P.state(),rows={},members=pool?new Set(st.matches.filter(function(m){return m.categoryId===categoryId&&m.phase!=='playoff'&&m.pool===pool;}).reduce(function(ids,m){ids.push(m.home,m.away);return ids;},[])):null;
    st.pairs.filter(function(p){return p.categoryId===categoryId&&p.active!==false&&(!members||members.has(p.id));}).forEach(function(p){rows[p.id]={pair:p,pts:0,played:0,wins:0,losses:0,draws:0,for:0,against:0,diff:0,forfeits:0};});
    st.matches.filter(function(m){return m.categoryId===categoryId&&m.phase!=='playoff'&&(!pool||m.pool===pool)&&(m.status==='validé'||m.status==='forfait');}).forEach(function(m){
      var home=rows[m.home],away=rows[m.away];if(!home||!away)return;
      home.played++;away.played++;home.for+=+m.scoreHome;home.against+=+m.scoreAway;away.for+=+m.scoreAway;away.against+=+m.scoreHome;
      if(m.forfeitType==='double'){home.losses++;away.losses++;home.forfeits++;away.forfeits++;}
      else{
        if(m.status==='forfait'){var loser=m.scoreHome<m.scoreAway?home:away;loser.forfeits++;}
        if(+m.scoreHome>+m.scoreAway){home.wins++;home.pts+=3;away.losses++;}
        else if(+m.scoreAway>+m.scoreHome){away.wins++;away.pts+=3;home.losses++;}
        else{home.draws++;away.draws++;home.pts++;away.pts++;}
      }
    });
    Object.keys(rows).forEach(function(key){rows[key].diff=rows[key].for-rows[key].against;});
    return Object.keys(rows).map(function(key){return rows[key];}).sort(function(a,b){return b.pts-a.pts||b.diff-a.diff||b.for-a.for||a.losses-b.losses||a.forfeits-b.forfeits||a.pair.number-b.pair.number;});
  };
}());
