const PCProfile=PCShop.add('profile','Perfil',{
  frame:['Marco de neón',700],card:['Tarjeta astral',1100],dawn:['Fondo amanecer',900,'paper'],ocean:['Fondo abisal',900,'paper'],
  medal:['Insignia del sol',650,'badge'],gem:['Insignia de cristal',950,'badge'],
  record:['Fuegos de récord',2000,undefined,'Al lograr un récord mundial'],entry:['Entrada estelar',1400,undefined,'Al entrar en la sala'],podium:['Podio imperial',2200,undefined,'Al ganar en Arcade']
},{
  tip:'Publica tu tarjeta desde la madriguera. En la tabla puedes visitar a otros jugadores.',
  name(html,l={},full=false){
    const classes=['pc-name',l.color,l.frame,l.card&&'astral',l.paper,full&&l.entry].filter(Boolean).join(' ');
    return '<span class="'+classes+'">'+(l.badge==='medal'?'☀ ':l.badge==='gem'?'💎 ':'')+html+(full?PCTitles.html(l):'')+'</span>';
  },
  result(b,won){
    const l=b.look;
    if(!l||!won||!l.podium&&!l.victory)return '';
    return '<div class="pc-award '+(l.victory?'confetti':'')+'">'+(l.podium?'👑  ▟ 1 ▙  ':'')+'P'+(b.i+1)+' · ¡Victoria!</div>';
  }
});
