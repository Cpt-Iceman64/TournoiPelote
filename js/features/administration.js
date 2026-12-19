(function(){
  var P=window.Pelote=window.Pelote||{};
  function byId(id){return document.getElementById(id);}
  P.loadAdminCategory=function(){var c=P.state().categories.find(function(item){return item.id===byId('admin-category').value;}),m=(c&&c.managers)||[];if(!c)return;byId('category-name').value=c.name;byId('manager-one-name').value=(m[0]&&m[0].name)||'';byId('manager-one-class').value=(m[0]&&m[0].className)||'';byId('manager-two-name').value=(m[1]&&m[1].name)||'';byId('manager-two-class').value=(m[1]&&m[1].className)||'';};
  P.saveCategory=function(){var c=P.state().categories.find(function(x){return x.id===byId('admin-category').value;});if(!c)return;c.name=byId('category-name').value;c.managers=[{name:byId('manager-one-name').value,className:byId('manager-one-class').value},{name:byId('manager-two-name').value,className:byId('manager-two-class').value}].filter(function(m){return m.name;});P.save('categorie.responsables');P.renderAll();P.notify('Catégorie et référents enregistrés.');};
  document.addEventListener('DOMContentLoaded',function(){byId('admin-category').addEventListener('change',P.loadAdminCategory);P.loadAdminCategory();});
}());
