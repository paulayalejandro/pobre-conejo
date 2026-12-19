const PCTitles=PCShop.add('titles','Títulos',{
  eater:['Devorazanahorias',500,'title'],jumper:['Saltarín profesional',1000,'title'],survivor:['Superviviente',2000,'title'],
  knight:['Caballero del Bosque',3500,'title'],abyss:['Señor del Abismo',5000,'title'],worlds:['Devorador de Mundos',10000,'title'],
  legend:['Leyenda Eterna',25000,'title'],immortal:['El Inmortal',50000,'title']
},{
  tip:'Aparecen bajo tu nombre en las salas y en tu tarjeta pública.',
  html(l){
    const item=PCShop.items.get(l?.title);
    return item?'<small class="pc-title '+(item.cost>=10000?'pc-shine':'')+'">'+item.name+'</small>':'';
  }
});
