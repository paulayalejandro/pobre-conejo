const PCMods=(()=>{
  const goods={
    float:['Gravedad mínima',25],tiny:['Conejos diminutos',25],giant:['Conejos gigantes',25],
    speed:['Velocidad extrema',50],flip:['Mundo del revés',50],rain:['Lluvia de meteoritos',75],chaos:['Caos absoluto',100,undefined,'Nueva regla cada 10 segundos']
  };
  const keys=Object.keys(goods);
  const valid=id=>keys.includes(id)?id:'';
  const active=(id,t)=>id==='chaos'?keys[Math.floor(t/10)%6]:valid(id);
  const size=id=>id==='tiny'?.62:id==='giant'?1.55:1;
  function select(){
    const stock=PCArcade.read()[0].extras?.owned;
    const choices=keys.filter(k=>stock?.[k]);
    if(!choices.length)return '';
    return '<label class="pc-rule">Reglas privadas <select id="pc-rule"><option value="">Normal</option>'+
      choices.map(k=>'<option value="'+k+'">'+goods[k][0]+' ×'+stock[k]+' · sin ranking</option>').join('')+'</select></label>';
  }
  return PCShop.add('mods','Modificadores',goods,{active,valid,size,select,tip:'Un uso. El anfitrión elige la regla al crear una sala de mundo, excepto El Ascensor. Sin récords ni clasificación. La revancha vuelve a las reglas normales.'});
})();
