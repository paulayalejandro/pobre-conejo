/* Propuesta: 50 skins para los 11 mundos que aún no tienen. No forma parte del juego.
   Sigue el sistema de public/js/arcade-world-skins.js: el conejo de siempre (16×17) con gorro, ropa y espalda en
   filas de texto, un brillo suave y pocas partículas. El lienzo es de 28×28 para que ningún contorno se corte.
   Novedad: algunos píxeles se encienden por turnos (1–4) o parpadean (5–8), así que el propio dibujo está vivo.
   c tela, d pliegue, a acento, t remate, w blanco, k tinta, f pelo, s sombra del pelo. */
window.PCNewSkins=(()=>{
const INK='#1b1530',WHITE='#fffef2',TAU=Math.PI*2;
const worlds=[
 ['ascensor','El Ascensor'],['volcan','El Volcán'],['abismo','El Abismo'],['mansion','Mansión Encantada'],['desierto','El Desierto'],
 ['setas','Bosque de Setas'],['neon','Ciudad Neón'],['azucar','Reino de Azúcar'],['tiempo','Torre del Tiempo'],['vacio','El Vacío'],['cielo','El Cielo']];
/* nombre, pelo sombra tela pliegue acento remate, gorro, ropa, espalda, partículas, idea, extras */
const rows={
ascensor:[
 ['Botones del Gran Hotel','fff1dd d9a98c d8303f 7d1a3a ffe08a ffc02e','bellhop','uniform','case','floors','Gorro rojo, botones dorados y maleta. Pulsa por ti la planta 100.'],
 ['Barón Topito','8b7a8f 54465f 3d4a78 252a50 ffd35a d3dcea','drill','harness','gear','floors','Un topo elegante con el taladro girando sobre la cabeza.'],
 ['Escaladora de plantas','ffd9b0 c98a5e 22a884 12604f fff27a ff8a3a','climber','harness','rope','floors','Casco con linterna, arnés y una cuerda para no mirar abajo.'],
 ['Planta 10','cfd8e8 8390ad 3c4766 232a44 ff7a3a 9fb0cc','panel','plates','cable','floors','Lleva puesto el indicador del ascensor, con la flecha siempre hacia arriba.']],
volcan:[
 ['Corazón de magma','4a2b3c 2a1626 5b3444 2f1a2b ff8a24 ffd45a','magma','rock','spikes','embers','Roca oscura con grietas por las que late la lava.',{skin:'cracks'}],
 ['Volcancito','f7b98c b9694f 7a3b46 4b2234 ff7a1e ffce4a','volcano','scales','spikes','erupt','Un volcán en miniatura que entra en erupción cada poco.'],
 ['Salamandra de ascuas','ff9a4a c94f2f e2452f 8c1f33 ffe25a ffb52e','gills','scales','flametail','embers','Branquias de fuego y cola encendida. Nada en la marea de lava.',{ears:1,skin:'spots'}],
 ['Vidrio de obsidiana','6b5a8c 3a2d5c 3b2b5e 1d1538 ff6a4a c9a8ff','obsidian','facets','shards','glint','Cristal negro tallado por el volcán, con brillos violetas.'],
 ['Fénix del cráter','ffe3a0 f09a45 e8413a 941f3f fff07a ff9a2e','phoenix','feathers','firewing','embers','Cresta de plumas y alas que renacen con cada erupción.']],
abismo:[
 ['Medusa de luna','d5e4ff 8f9ee0 8a8cf0 4e4bb0 8ffcff ffb3f0','jelly','frill','tendrils','bubbles','Una campana luminosa y flecos que se mecen con la corriente.'],
 ['Farolillo abisal','35618c 1d3a63 1f4672 122a4c fff28a 4fd0c8','angler','scales','fin','bubbles','El pez linterna más simpático de la fosa. Su luz le guía.',{ears:1}],
 ['Coral de medianoche','ffd9d6 d98a9c d94a7e 7d2458 ff9ac0 ffd9a0','coral','shells','anemone','bubbles','Ramas de coral vivo y conchas de nácar.',{ears:1}],
 ['Nautilo de nácar','fff0e0 d3a58f f2a27a a0503f ff6f8f fff3d8','nautilus','frill','fin','bubbles','Una concha en espiral a rayas, como en las playas profundas.'],
 ['Escafandra de latón','ffe9cf c99f7f d99a3a 7d4c2c 7fe6f2 ffd77a','diver','harness','tank','bubbles','Buzo clásico con ventanilla de cristal y quince segundos de aire.']],
mansion:[
 ['Fantasma de salón','eeeaff aba3e0 4a3f7a 2a2350 b59aff ff8fc0','ghosthat','sheet','wisp','wisps','Una sábana con modales. Aparece, saluda y se desvanece.',{ears:1}],
 ['Candelabro encantado','d9c2a0 94765f 6a4a86 3a2656 ffd46a e0a63c','candles','velvet','cape','wisps','Tres velas que siguen encendidas durante el apagón.'],
 ['Vampirín','e6dcf2 9d8fc0 3a2348 201330 e02f55 b81f45','hairdo','collar','cape','bats','Cuello alto, capa de forro rojo y dos colmillitos.',{ears:1,mark:'vamp'}],
 ['Armadura hueca','8f9cc0 5b6690 8c9ac0 4a5480 ffd46a d3dcf0','knight','plates','hatchet','wisps','Nadie la lleva puesta, pero dos ojos brillan tras la visera.',{visor:1}],
 ['Dama de las telarañas','cdbce8 8a74b5 43305f 261a40 ff5f8f a993d6','veil','lace','web','spider','Sombrero de ala ancha, rosa carmesí y una araña de compañía.',{ears:1}]],
desierto:[
 ['Cactus en flor','8fce6a 4f9150 5fae58 2f6b45 ff6fa8 fff0a0','flower','spines','arm','sand','Pincha un poco, pero ha florecido para la ocasión.',{ears:1,skin:'spines'}],
 ['Faraón de las dunas','f0b878 b5744a 2f6fc4 1c3f82 ffd04a 5fe0d0','nemes','pectoral','ankh','sand','Tocado a rayas, cobra dorada y pectoral de lapislázuli.',{ears:1}],
 ['Nómada de la tormenta','ffe2bd d09a72 e8694a 94364a ffd873 fff1d0','turban','wrap','sandscarf','sand','El turbante y el pañuelo ondean cuando sopla la arena.',{ears:1}],
 ['Escorpión de ámbar','ffb95e c46a34 b8442f 6e2434 ffe26a ff8a3a','plated','scales','sting','glint','Caparazón de ámbar y un aguijón enroscado que brilla.',{ears:1}],
 ['Fénec del oasis','fff0d0 e0b080 23a6a0 126068 ffb08f ffd04a','fennec','pectoral','fluffy','sand','Orejas enormes para oír el agua y una diadema de turquesas.']],
setas:[
 ['Seta trampolín','ffeee6 dba3b8 ff5f9e a02a6a fff0b0 fff4f0','bouncecap','puffs','sprout','spores','La seta rosa que te lanza por los aires, hecha sombrero.'],
 ['Micelio azul','a8d8e8 5f8cb5 3d7fd0 20457f 7dfcff e8f6ff','mycena','moss','sprout','spores','Campanillas que se encienden de una en una en la penumbra.'],
 ['Oruga de rocío','c8f08a 7fb85a 5cc05a 2c7a4c ffe25a ff8fb8','larva','segments','larvatail','spores','Verde como la seta que acelera, con antenas y mofletes.'],
 ['Duende de las esporas','ffe0c0 c9906f 2f9c8c 17555c ff6f9e ffe08a','gnome','moss','basket','spores','Gorro de punta torcida y una cesta llena de setas.']],
neon:[
 ['Disyóquey Pulso','6a72c8 3f4590 2f3478 1a1d48 2ff6ff ff4fd0','phones','led','speaker','beat','Auriculares y gafas de ledes que marcan el compás.',{ears:1,mark:'leds'}],
 ['Zorro holográfico','2c2a5e 191840 3a2f7e 1d1846 ff4fd8 3ff8ff','neonfox','circuit','neontail','beat','Contornos de tubo de neón que se encienden al ritmo.'],
 ['Motorista nocturno','464c78 282c52 e0326f 801c4f 2ff6ff ffd23f','biker','jacket','exhaust','speed','Casco con visera de luz y chupa para cruzar los puentes.',{ears:1,visor:1}],
 ['Invasor de ocho bits','c8f7ff 6fb0d8 5a3fd0 2f2080 7dff6a ff5fc0','invader','led','joystick','beat','Un marcianito de recreativa vive en su gorra.']],
azucar:[
 ['Piruleta de feria','fff3ef e8b0c0 ff7fae b8487f 5fe8c8 fff0b8','candybow','stripes','lolly','sprinkles','Una piruleta en espiral a la espalda y un lazo de caramelo.',{ears:1}],
 ['Nube de algodón','fff6fb e2b8dc ff9fcf c060a4 8fdcff fff2a8','cotton','puffs','cone','sprinkles','Peinado de algodón de azúcar, mitad rosa y mitad celeste.'],
 ['Magdalena real','ffe6c8 d79c74 ff9ec4 b3527f f0314f fff0c8','cupcake','apron','frosting','sprinkles','Crema batida, guinda y falda de papel rizado.'],
 ['Osito de gominola','ff6f7c c62f56 ff6f7c c62f56 ffc0b8 ffe27a','gummy','gel','gumball','sprinkles','Blandito y translúcido. Rebota como la gelatina.',{skin:'shine'}],
 ['Cucurucho derretido','fff4e2 dcb08c 8fe6cf 3f9c93 ff7fae e8a85c','icecream','waffle','frosting','sprinkles','Se le ha caído el helado encima y le queda de maravilla.']],
tiempo:[
 ['Cuco de medianoche','f3cfa0 b07c57 8c5238 512c30 ffd95e 3f8f6a','cuckoo','waistcoat','weights','time','Una casita de madera de la que el cuco sale a cantar la hora.'],
 ['Guardián de la arena','e9d7ff 9f8bc8 3d4390 232659 ffd35a e0b050','cowl','robe','hourglass','time','La arena de su reloj cae, se detiene y vuelve a subir.',{ears:1}],
 ['Cronomante','c8d4ff 7584c4 2f3a86 1a2056 ffe07a f5c04a','circlet','robe','plume','time','Un reloj de luz gira despacio detrás de sus orejas.',{ears:1,behind:'dial'}],
 ['Conde Péndulo','fff0da c49e88 4a4468 282440 ffcf52 e0a43a','gearhat','waistcoat','pendulum','time','Chistera con engranaje, monóculo y un péndulo por cola.',{ears:1,mark:'monocle'}]],
vacio:[
 ['Antimateria','2a2348 151030 d9ccff 8f7fd0 b48cff f4efff','shards','split','cube','gravity','Mitad luz y mitad sombra, con una corona que levita.',{ears:1,skin:'split'}],
 ['Grieta violeta','4b2f78 291a4a 6a3fae 351f66 e58cff a86bff','rifthorn','riftcoat','riftwing','gravity','Una rendija del Vacío le cruza el pelo y no deja de brillar.',{ears:1,skin:'rift'}],
 ['Astronauta a la deriva','f3f0ff a9a3d0 e6e4f5 8f8ab8 9a6bff c4bfe0','lostdome','suit','airpack','gravity','Flota boca arriba desde hace siglos. El cristal guarda el Vacío.'],
 ['Ojo del Vacío','8a78c0 51427f 33245f 1b1238 ff9ff0 b79aff','eyehood','robe','tentacle','gravity','Su capucha te mira. A veces, hasta parpadea.']],
cielo:[
 ['Nubecilla con sol','fdfcff b9cfee eaf4ff a9c6ec ffd84a cfe4fb','cloudsun','cloudcoat','cloudtail','breeze','Una nube esponjosa por la que asoma el sol.',{ears:1}],
 ['Jinete del trueno','8c9ac8 566394 4a5688 2b3260 fff05a a9b8e6','boltcrown','stormcoat','bolt','storm','Nubarrón al cuello y dos rayos por corona.',{ears:1}],
 ['Tras la lluvia','fff9f4 d3cfe8 9fd8ff 5f9fdc ffe06a ffffff','cloudclip','ribboncoat','cloudtail','breeze','Un arcoíris nace detrás de sus orejas y acaba en una nube.',{ears:1,behind:'rainbow'}],
 ['Grulla del alba','fffdfa cdd6e8 f5f7ff aebcd8 f04a4f 33406e','crane','feathers','cranewing','breeze','Plumaje blanco, corona roja y alas de puntas oscuras.'],
 ['Aeronauta de verano','ffe6c6 d0a07c 4aa8e8 2566a8 ff6f5a fff1c0','balloon','vest','scarftail','breeze','Un globo a rayas atado a la gorra, listo para despegar.']]
};
const list=[];
for(const [world,family] of worlds)for(const [name,colors,hat,coat,back,fx,note,more={}] of rows[world]){
 const [fur,shade,cloth,fold,accent,trim]=colors.split(' ').map(c=>'#'+c);
 list.push({id:list.length+1,name,world,family,fur,shade,cloth,fold,accent,trim,hat,coat,back,fx,note,...more});
}

/* ---------- piezas: [x, y, filas]. Las orejas van en x 6–8 y 10–12; la cara, en y 7–9 ---------- */
const hats={
 bellhop:[4,0,'..ccccccc/.cwwccccccd/.cwcccccccd/.ccccccccdd/attatttattt/.ddddddddd'],
 drill:[2,-5,'......w/.....5t/.....55d/....666d/....5555d/...66666d/...555555d/..6666666dd/..tttttttttt/.ccwccca1accc/.dddddddddddd'],
 climber:[3,0,'....ccccc/..cwwccccc/.cwcccccccd/.ccctttccc11/ccccccccccc12/tttttttttttt'],
 panel:[3,-4,'.tttttttttt/tkkkkkkkkkkd/tk1kkk3k333d/t111kk3k3k3d/tk1kkk3k3k3d/tk1kkk3k3k3d/tkkkkk3k333d/.dddddddddd/..cccccccc/.cctccccctcc'],
 magma:[3,-2,'..c......c/.cc.cc..cc/.c1.cc..1c.c/cc1cc1.cc1cc/c13cc21c31cd/cc1c12ccc1cd/cccc1cc1cccd/.dddddddddd'],
 volcano:[3,-6,'...7.8.7/....8.7/....1213/...d3121d/...cc1c2c/..cwc3cccd/..ccc1ccdd/.cwcc2cccdd/.cccccccdcd/ccdccccccccd/cccccdcccddd/.tattattatt'],
 gills:[1,-1,'1.2/.a.a/2.at........1.2/.1aat......ta.a/..attccccccta/.2actcctccta/..acccccccca'],
 obsidian:[2,-6,'....w/....wc....w/...wcc...wc/...wcd...wcd/.w.wcd..wccd/.wcwccd.wccd.w/.wccccd.wcddwc/..ccdcdcccddcc/..wccdcccdccd/...tt1ttt1tt/...ddddddddd'],
 phoenix:[0,-6,'.a....a/..t...ta...a/..ta...t...t/a..tt.ttc.tt/.t..tctcc.tc/.tt.cccccccc/..ttcwcccccca/...tccwccacc/....cccacacct/...ccccccccc/....dddddddd'],
 jelly:[2,-5,'....wwwww/..wwccccccc/.wwcc1ccccccc/.wcccccc2cccd/wcc3ccccccc1cd/wccccc1ccccccd/ccccccccccccdd/cdcdcdcdcdcdcd/a.t.a.t.a.t.a/a.t...t.a...a/..t.........t'],
 angler:[3,-6,'....ttttt/...t.....t/..t.......1/..t......111/..t......1w1/..t.......1/..tc/.cccc.ccccc/ccwccccccccc/ccccdccdccdc/w.w.w.w.w.w.w'],
 coral:[0,-5,'..a........a/a.a..a...a.a..a/aa.a.a...a.a.aa/.aata.....ataa/..aaa.....aaa/...taa...aat/....aat.taa/....cwcccccc/...ccccctcccc/...ddtddddtdd'],
 nautilus:[2,-6,'....ttcctt/..ccttcccttc/.cwcctccctccc/ttccddddddccct/cttdaaaaaadctt/cccdaddddadccc/ccddadaadadctt/ttcdadddaadccc/cttcdaaaadccct/.ccccddddccctt/..ddddddddddd/...t.t.t.t.t'],
 diver:[2,-3,'.....cccc/....cwwccc/..cwwcccccc/.cwwccccccccd/.cwctttttttcd/ccctaaaaaaatd/tcctaawaaaaat/tcctawaaaaaat/tcctaaaaaaaat/ccctaa......t/dccct.......t/.dcct.......t/.ddctt.....tt/..dddttttttt'],
 ghosthat:[1,-1,'.cccc/.cwcc/.cwcc/.tttt/cccccc'],
 candles:[2,-6,'......7/......a/.7...awa...8/.a....w....a/awa...ww..awa/.w...www...w/.ww..wws..ww/.ws..www..ws/aaa.aaaaa.aaa/.aat..a..taa/..aataaataa/...tccccct'],
 hairdo:[3,2,'...cccccc/..cwwccccc/.cwccccccccc/ccccccccccccc/cccccccccdccc'],
 knight:[2,-5,'...aa/..aaaa/.aadaaccc/.ad.cwwccc/.a.cwcccccc/...cwccccccc/...ccccccccd/...cctttttttt/...ctkkkkkkkt/...ctkk1kk1kt/...ctkkkkkkkt/...cctttttttt/...dcctdtdtdt/....dcctdtdt/.....ddtttt'],
 veil:[1,-1,'.....ccccc/....cwccccc/..a.ccccccc/.aaattttttt/.aaacccccccc/cccccccccccccc/.d.dddddddddd'],
 flower:[2,1,'.aa..aa/aawaawaa/.aattaa/aaattaaa/.aa.aaa/....d'],
 nemes:[2,0,'....cccccccc/..caacaacaacaa/.caacaacaacaa1/.aacaacaacaa111/caacaacaacaaca1/attttttttttttt/caaca/aacaa/caaca/aacaa/.tttt'],
 turban:[2,-1,'....ccccc/..ccwwccccc/.cwwccccddccc/.cccccdddccwcc/cccdddcc1cwwccd/.ddccccaacccdd/..ddddddddddd'],
 plated:[3,1,'...cccccc/..cwwcdcccc/.cwccdcccdcc/.cccdcccdccc/ccaccaccaccad/.t.tt.tt.tt'],
 fennec:[1,-6,'ff.........ff/faf........faf/faaf......faaf/faaaf....faaaf/.faaaf..faaaf/.ffaaff.faaff/..fffffffffff/..ffffffffffff/..tt1ttt1ttt1/..tcctcctcctc/...a..a..a'],
 bouncecap:[1,-4,'.....ccccc/...ccwwccttc/..cwwccccttcc/.cwctttcccccccd/.cccttttccttccd/ccccttccccttccdd/cttcccccccccccdd/cttccdddddddcddd/.dddwsswsswsddd/...a.a.a.a.a'],
 mycena:[2,-6,'......cc/.....c11c/....cc11cc/....cccccc..c/.cc.t.w.t..c2c/c33c..w...cc2cc/c33cc.w...ccccc/ccccc.w...t.w.t/t.w.t.ww...ww/..ww..ww..ww/..dddddddddddd/.ddtddatddtddd'],
 larva:[3,-5,'aa......aa/a1......1a/..t....t/...t..t/..cccccccc/.cwwcccdccc/cwcccccdcccd/cctaccccdtacd/cccccccdccccd/.dddddddddd'],
 gnome:[1,-6,'..tt/.tttt.c/..ttcccc/....cwccc/.....cwccc/....ccwcccd/....cwccccdd/...ccccaaccd/...cwcaawaacd/..ccccccwccccd/.ttwttttttwttt/..dddddddddddd'],
 phones:[3,2,'...ttttttt/..tcccccccct/.tc........ct/ttt/t12t/t21t/tttt'],
 neonfox:[2,-4,'.1.........1/.1c1......1c1/.1cc1....1cc1/.1c2c1..1c2c1/.1c22c11c22c1/.1cccccccccc1/.1cc3cccc3cc1/..1ccc33cccc1/..kcccccccckk'],
 biker:[2,-1,'....ccccccc/..ccwwcccccc/.cwwccc2222cc/.cwccccccccccc/cccccttttttttt/cccctkkkkkkkkt/cccctk1234123t/ccactkw123412t/.ccctkkkkkkkkt/.dcccttttttttt/..ddcccccccdd'],
 invader:[2,-6,'...1.....1/....a...a/...aaaaaaa/..aakaaakaa/.aaaaaaaaaaa/.a.aaaaaaa.a/.a.a.....a.a/....77.77/..ccccccccccc/.cwwcccccccccc/.ccctttttcccccc/..ddddddddddaaa'],
 candybow:[2,1,'.cc.....cc/cwwcc.ccwwc/cwccctcccwc/cccaataaccc/.cc.dtd.cc/....t.t'],
 cotton:[2,-6,'....cccc/..cccwwccaa/.ccwwcccaaaaa/.cwcccccaawwaa/cccccccaaawaaaa/cdcccccaaaaaaac/ccccdcccaaaadaa/.ccccccdaaaaaad/cwccdcccccaadaa/ccccccdccccaaad/.cdccccdccdaad/..tdttdttdttd'],
 cupcake:[2,-6,'.......d/......d/.....aaa/.....awaa/....caaac/...cwwcccc/..cwcccccccc/..ccddccccdd/.cwwccccddccc/.wccccccccccccc/ccddccccddccccd/.tstststststst/..tststststst'],
 gummy:[2,-1,'.ccc.....ccc/ccwcc...ccwcc/cwaac...cwaac/ccaaccccccaacc/.ccwwcccccccc/.cwwccccccccccd/.cwccccccccccd'],
 icecream:[2,-6,'.......t/......ttd/......tdt/.....tdttd/.....ttdtt/....tdttdtd/...cccccccc/..cwwcccaccc/.cwwcaccccccac/.ccccccaccccccc/ccaccccccaccccd/cccdcccddccdccd/.dd.cc..d..c'],
 cuckoo:[2,-6,'.......t/.....ttttt/....ttccctt/...ttcckcctt/..ttcck1kcctt/.ttccckk88cctt/...cctaaatccd/...ctawkwatcd/...ctawkkatcd/...cctaaatccd/..tttttttttttt/...a.d..d..a'],
 cowl:[2,-1,'.....ccccc/...ccwwcccc/..cwwcccccccd/.cwcccttttttcd/.cccttaa1aattd/ccccttttttttttd/cccc.......dd/dccc/.dcc'],
 circlet:[3,3,'.......1/..tt..t1t.tt/.ttttttattttt/..d.d.d.d.d'],
 gearhat:[3,-3,'...ccccccc/...cwccccd/...cwccccd/...cwccaca/...tttaaaaa/...tttta1a/...cccaaaaa/.cccccccaca/.dddddddddddd'],
 shards:[3,-1,'.....2/.1..222..3/111..2..333/.1.......3/............/.ccccccccccc/..d.d.d.d.d'],
 rifthorn:[1,-4,'a............a/ca...........ac/cca.........acc/.cca.......acc/.dcca.....accd/..dcc..1..ccd/...ccc121ccc/...cwcc1cccc/..ddddd2ddddd'],
 lostdome:[2,-3,'.....cccc/....cwwccc/..cwwcccccc/.cwwccccccccd/.cwcdddddddcd/cccdkkk1kkkkdd/tccdkk12kkkkkd/tccdkkk13kwkkd/tccdkkkk1kkkkd/cccdkk......kd/dcccd.......d/.dccd.......d/.ddcdd.....dd/..dddttttttt'],
 eyehood:[2,-6,'......c/.....cwc/.....cwcc/....cwcccc/...cwccccccc/..cwcttttttcc/..cctwwwwwwtc/.cctwww13wwwtc/.cctwww31wwwtd/..cctwwwwwwtd/..ccctttttttd/.ccccccccccdd/.dddtddtddtdd'],
 cloudsun:[2,-3,'.....1..a..1/.......aaaa/..www..aawwaa/.wwwwwwwaaaww/wwwwwwwwwaawww/wwwttwwwwwwwwwt/wwttwwwwttwwwtt/.tttwwtttttwwt/...ttt...ttt'],
 boltcrown:[0,-6,'...1.........1/..11........11/.11........11/.1111......1111/...11........11/..11........11/..1.cccccccc1/...cwwcccccc/..cwccccdccccc/..ccccddcccdccc/...dddddddddd'],
 cloudclip:[2,2,'..ww/.wwwww/wwwwwwtttttt/wwtwwwwccaccc/.tttttt'],
 crane:[1,-4,'...aaaaa/..aaawaaa/.ccaaaaaacc/.cccaaaaccccc/ccwcccccccccc/cwcccccckccccttt/ccccccccccctttttt/.dccccccccccd/..dddddddddd'],
 balloon:[2,-7,'....cwtaa/...cwttaac/..ccwtaaacc/..cwttaaacc/..cwttaaacc/..ccttaaacc/...cttaac/....ttaa/....d..d/....d..d/....dddd/..tttttttttt/.twttttttttttt/..dddddddddddd']
};
const coats={
 uniform:[2,10,'.ccctaccc/cccctaaccc/ccccctaccc/dcccctaccd/.dddddddd'],
 harness:[2,10,'..tccccct/.cctccctcc/cccctatccc/dctccccctd/.dddddddd'],
 plates:[2,10,'..ttttttt/.ccccwcccc/cctccctccc/dcccdcccdd/.dddddddd'],
 rock:[2,10,'..c1cccc1/.cc21cc2cc/c1cccc1ccd/cc3cc31ccd/.ddd1dddd'],
 scales:[2,10,'..tctctctct/.tcactctct/cttcttcttcc/dcctcctccd/.ddcddcdd'],
 facets:[2,10,'..wcccwcc/.wccdwccdc/wccdcccdcd/ccdcwcdccd/.ddcddcdd'],
 feathers:[2,10,'..ctcctcc/.ctaccctacc/ctaccctaccc/daccctaccd/.ddcddcdd'],
 frill:[1,10,'..wcccccccc/.ccwccccccc/cc1ccc2ccc3/dcdcdcdcdcd/a.t.a.t.a'],
 shells:[2,10,'..tcccctc/.twtccctwt/ctttcccttt/dccccaccdd/.ddddddd'],
 sheet:[1,10,'..fffffffff/.fffffffffff/ffffsffffff/fsffffsfffs/f.ff.ff.ff'],
 velvet:[2,10,'..aaaaaaa/.ccctacccc/cccctacccc/dccctacccd/.dadadada'],
 collar:[2,9,'aa......aa/caaa..aaac/.ccaaaaacc/cccccaccccc/dccccaccccd/.ddddddddd'],
 lace:[2,10,'..ttatatatt/.ttcctwtcct/.cccctatccc/ctctctctct/t.w.t.w.t'],
 spines:[2,11,'.t..c..t../..c..t..c/.t..c..t./.ddddddd'],
 pectoral:[2,10,'..attattat/.atccaccta/..attaatta/...cadac'],
 wrap:[2,10,'..ttcccct/.ccttcccc/dcccttccc/ddcccttcc/.ddcccdd'],
 puffs:[2,10,'..tt.tt.tt/.tttttttttt/ccwcccccwcc/dcccaccccd/.ddddddd'],
 moss:[2,10,'..cwcccwcc/.ccctccccc/cacccccacc/dccdcccdcd/.d.dd.dd'],
 segments:[1,10,'..ccwcdcwcd/.cccdcccdccd/ccccdcccdcc/dtccdtccdtd/.dd.ddd.dd'],
 led:[2,10,'..tcccccct/.cc1c2c3cc/ccc1c2c3c4/dcc1c2c3cd/.dddddddd'],
 circuit:[2,10,'..1ccc2cc/.c11cc22cc/ccc1cccc2c/dcc33ccc2d/.ddd3dddd'],
 jacket:[2,10,'..tccctccct/.cttccatcc/cctcttatcc/cdacccttcc/.dtdddttd'],
 stripes:[2,10,'..ccwwccww/.ccwwccwwc/cwwccwwccw/dwwccwwccd/.ddccddcc'],
 apron:[2,10,'..tccccct/.twttttttw/cttatttatt/dtttttttttd/.w.w.w.w'],
 gel:[2,10,'..wwccccc/.wwccccccc/cwcccccaacc/dccccccaacd/.ddddddddd'],
 waffle:[2,10,'..tdttdttd/.dttdttdtt/ttdttdttdt/tdttdttdtd/.dddddddd'],
 waistcoat:[2,10,'..cctwtcc/.ccctwtccc/ccccattccc/dcccc1cccd/.ddd.dddd'],
 robe:[1,10,'...cctttcc/..cwctatccc/.ccccttccccc/cccctcctcccd/dtdtdtdtdtd'],
 split:[2,10,'..kkkkwcc/.kkakkwccc/kkkkk1wccc/kkakkkwccd/.kkkk.ddd'],
 riftcoat:[2,10,'..ccc1ccc/.cccc12ccc/cccc21cccd/dccc1ccccd/.ddd3dddd'],
 suit:[2,10,'..ttcccctt/.cctt1a3tcc/ccctaaatccc/dcccttcccd/.ttddddtt'],
 cloudcoat:[1,10,'...ww.www/..wwwwwwwww/.wwwtwwwwtww/wtwwwttwwwtt/.ttt.ttt.tt'],
 stormcoat:[1,10,'...tccctcc/..ctccccctcc/.cccd1cccdcc/cdccc11ccdcd/.dd.d1dd.dd'],
 ribboncoat:[2,10,'..tttatttt/.ccaa.aacc/cccaaaaccc/dcca.c.acd/.dddddddd'],
 vest:[3,10,'.ctt..ttc/cctt.aatcc/cdcaatacc/cdtttttcc/ddc...cd']
};
const backs={
 case:[-3,8,'..aa/.a..a/dccccd/ctcctc/cccccc/dtddtd'],
 gear:[-3,6,'..t.t/.ttttt/ttdadtt/.taaat/ttdadtt/.ttttt/..t.t'],
 rope:[-3,6,'..tt/.t..tt/t.tt..t/t.t.t.t/.tt.tt/..ttt/...t'],
 cable:[-3,4,'.t/t.t/..t/.t/.tcc/..cac/..ccc/..cac/..ddd'],
 spikes:[-3,4,'...a/...1c/.a.cc/.1ccc/a.c2cc/.1ccc1/..cccc/...ddd'],
 flametail:[-4,2,'...8/..7a/..aa/.aatt/.attt7/8attct/.attcc/..tccc/...ccc/....cc'],
 shards:[-3,4,'...w/.w.wc/.wcwcd/..ccwcd/w.dcccd/wcdccd/.ccdcc/..ddd'],
 firewing:[-4,3,'a/ta..a/.tta.t/a.tctct/.ttcccct/..tccccc/a.ttcccd/.tt.tccd/....tdd'],
 tendrils:[-4,7,'..a.t/.a.t.a/.a..t.a/..a.t.a/.a..tt/a..t.a/..t..a'],
 fin:[-3,7,'t/tct/ttccc/.tcdcc/.ttcdcc/..tccd/...dd'],
 anemone:[-3,5,'.a.t/a.a.t.a/.t.a.a/.at.at/..aata/.ccaac/..cccc/..ddd'],
 tank:[-3,5,'..tt/..tt/.twcc/.wccd/.wccd/.tttt/.wccd/.dccd/..dd'],
 wisp:[-4,8,'....ff/...fff/7.ffff/.fffff/fff.ff/.f'],
 cape:[-2,8,'...ccc/..cccc/.cccac/ccccac/ccdcaa/cdccaa/dcdc/d.d'],
 hatchet:[-3,3,'.ww/wtttt/wttcd/wtttt/.ww.d/....d/....d/...ccd/...cdd'],
 web:[-4,3,'t..t..t/.t.t.t/..ttt/tttattt/..ttt/.t.t.t/t..t..t'],
 arm:[-3,3,'.t/ccc/cwcd/ccct/tccd.cc/cccccc/.dcccc/...dd'],
 ankh:[-3,3,'.aaa/aa.aa/a...a/aa.aa/.aaa/ttattt/ttattt/..a/..a/..a'],
 sandscarf:[-4,7,'....cc/...ccc/5ccwcc/.ccccd/6.ddcc/..cc.d/.5'],
 sting:[-4,-4,'...tt/..tcct/.tc..a1/.ccd..a/.cc/.tcc/.ccd/..tcc/..cccd/...tcc/...ccdc/....dcc'],
 fluffy:[-4,5,'..ww/.wwff/wwffff/wfffff/.fffffs/.ffffss/..fffs'],
 sprout:[-3,5,'..cc/.cwtc/ccccc/dtccd/..w/..w.aa/..waaaa/...w.w'],
 larvatail:[-4,7,'..t/.cc/cwcc/ccccd/.cccccd/tcccdc/..t.t'],
 basket:[-3,6,'..aa/.awaa.aa/.aaaaawa/..w.aaaa/.ttttt/tdtdtdt/dtdtdt/.dddd'],
 speaker:[-3,6,'ttttt/tkkkt/k1k1k/kkkkk/k232k/k3w3k/k232k/ttttt'],
 neontail:[-4,2,'..1/.1c1/.1cc1/1ccc1/1c2cc1/.1c2cc1/.1cc2cc/..1ccc/...111'],
 exhaust:[-4,9,'..tttt/7ttddt/.8tttt/7ttddt/..tttt'],
 joystick:[-2,4,'.aa/awaa/aaaa/.aa/.kt/.kt/ttttt/dddddd'],
 lolly:[-4,-1,'..cccww/.wcaaccw/wwcawacw/wccaaaww/cwwcccwc/.cwwwwc/..cccc/...t/...tt/....t/....tt/.....t'],
 cone:[-3,6,'..aa/.aaaa/aawaaa/.cccc/.tdtd/..dtd/..td/...d'],
 frosting:[-3,8,'..a/.ccc/cwccc/ccccc/dccccd/.ddcd'],
 gumball:[-2,8,'.aa/awaa/aaaa/.aa'],
 weights:[-3,5,'t..t/t..t/t..t/a..t/aa.t/aa.a/.a.aa/...aa/....a'],
 hourglass:[-4,2,'ttttttt/.wa1aw/.wa2aw/..w3w/...1/..w2w/.w.3.w/.waaaw/ttttttt'],
 plume:[-3,5,'t/tct/.tcct/tctcct/.ttccc/..tctc/...tcc'],
 pendulum:[-4,6,'.....t/....t/....t/...t/.aaa/aawaa/aaa1a/.aaa'],
 cube:[-3,6,'..ccc/.cwccd/ccc1dd/tcc2dd/ttcddd/.ttdd/..td'],
 riftwing:[-4,2,'1/21/.c1..1/.dc2.1/1.dcc2/.1.dcc/..2ccc/...dcc/....dd'],
 airpack:[-3,6,'.tttt/tccccd/tc1ccd/tccccd/tc3ccd/tccccd/.dddd/.7.8'],
 tentacle:[-4,5,'.cc/c.cc/c..cc/.c.ccc/...ccd/.t.ccc/cct.ccd/.cccccc/...ddd'],
 cloudtail:[-3,8,'..www/.wwwww/wwwtwww/wwttwww/.tt.tt'],
 bolt:[-4,3,'....11/...11/..11/.11111/....11/...11/..11/.11/.1'],
 cranewing:[-4,3,'t/tt.t/.tcct/tttcct/..tcccc/.tttcwcc/...tcccc/....dccc/.....dd'],
 scarftail:[-4,8,'....aa/5.aaaa/aaawaa/.6aaat/..tt']
};
/* Marcas sin contorno: sobre el pelo (skin) o sobre la cara (mark). */
const skins={
 cracks:[[5,11,'1..2/.21/..1....3/......13']],
 spots:[[3,11,'t....t/...t....t']],
 spines:[[3,8,'t..t/.....t']],
 shine:[[5,7,'w']],
 split:[[2,10,'']],
 rift:[[4,6,'..1/...2/..3/...1']]
};
const marks={
 vamp:[[9,7,'cc/c'],[12,10,'w.w']],
 leds:[[8,6,'kkkkkkk/k1k2k3k/k4k1k2k/.kkkkk']],
 monocle:[[10,6,'.tt/t..t/t..t/.tt/t/.t']]
};
const RAINBOW=['#ff5f6d','#ffa23f','#ffe45a','#5fdc85','#4fbaff','#a77bff'];

/* ---------- conejo base, igual que en game.js ---------- */
const HEAD=['......w...w...','.....wpw.wpw..','.....wpw.wpw..','.....wpw.wpw..','.....wpw.wpw..','....wwwwwwwww.','...wwwwwwwwwww','...wwwwwwwwkww','...wwwwwwwwkwn','..wwwwwwwwwwws'];
const BODY=[['.twwwwwwwwwws.','ttwwwwwwwwws..','wwwwwwwwwwss..','.swwwwwwwss...','..sss..sss....'],['.twwwwwwwwwws.','ttwwwwwwwwws..','wwwwwwwwwwss..','..swwwwwwss...','.sss.....ss...'],['.twwwwwwwwwws.','ttwwwwwwwwws..','swwwwwwwwwss..','ss.swwwwss....','s.......ss....']];
const rgb=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16));
const mix=(a,b,u)=>{const p=rgb(a),q=rgb(b);return'#'+p.map((v,i)=>Math.round(v+(q[i]-v)*u).toString(16).padStart(2,'0')).join('')};
const PHASES=8,cache=new Map();
const canvas=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
/* Un fotograma de 28×28: postura (0 quieto, 1 zancada, 2 salto) y fase del brillo (0–7). */
function sprite(d,pose,phase){
 const key=d.id*100+pose*10+phase;
 if(cache.has(key))return cache.get(key);
 const cv=canvas(28,28),g=cv.getContext('2d'),R=(c,x,y,w=1,h=1)=>{g.fillStyle=c;g.fillRect(x,y,w,h)};
 g.translate(6,9);
 const pal={c:d.cloth,d:d.fold,a:d.accent,t:d.trim,w:WHITE,k:INK,f:d.fur,s:d.shade},on=phase%4<2;
 for(let i=1;i<5;i++){const v=.5+.5*Math.cos(TAU*(phase/PHASES-i/4));pal[i]=v>.5?mix(d.accent,WHITE,(v-.5)*1.5):mix(d.accent,d.fold,(.5-v)*1.1)}
 pal[5]=on?WHITE:d.trim;pal[6]=on?d.trim:WHITE;pal[7]=on?d.accent:null;pal[8]=on?null:d.accent;
 function stamp([x0,y0,rows],dy=0,outline=true){
  rows=rows.split('/');
  for(const pass of outline?[0,1]:[1])rows.forEach((row,j)=>[...row].forEach((ch,i)=>{
   const c=pal[ch],x=x0+i,y=y0+j+dy;
   if(!c)return;
   if(pass)R(c,x,y);else{R(INK,x-1,y,3);R(INK,x,y-1,1,3)}
  }));
 }
 if(d.behind==='dial'){
  for(let y=-5;y<10;y++)for(let x=2;x<17;x++)if(Math.hypot(x-9,y-2)<7.8)R(d.fold,x,y);
  for(let i=0;i<90;i++){const a=TAU*i/90;R(INK,Math.round(9+8.6*Math.cos(a)),Math.round(2+8.6*Math.sin(a)))}
  for(let i=0;i<80;i++){const a=TAU*i/80;R(d.trim,Math.round(9+7.7*Math.cos(a)),Math.round(2+7.7*Math.sin(a)))}
  for(let i=0;i<12;i++){const a=TAU*i/12;R((i+phase*1.5|0)%12===0?WHITE:i%3?d.cloth:d.accent,Math.round(9+6.2*Math.cos(a)),Math.round(2+6.2*Math.sin(a)))}
 }
 if(d.behind==='rainbow')for(let y=-7;y<10;y++)for(let x=-3;x<20;x++){const r=Math.hypot(x-8,(y-4)*1.02),k=Math.floor((11.2-r)/1.05);if(y>8)continue;if(k>=0&&k<6)R(RAINBOW[k],x,y);else if(k===-1)R(INK,x,y)}
 const base={w:d.fur,s:d.shade,p:d.accent,t:d.trim,k:INK,n:'#ff6f91'},body=HEAD.concat(BODY[pose]);
 for(const pass of [0,1])body.forEach((row,y)=>[...row].forEach((ch,x)=>{if(ch==='.')return;if(pass)R(base[ch],x+1,y+1);else{R(INK,x,y+1,3);R(INK,x+1,y,1,3)}}));
 R(d.shade,5,8,2,2);
 for(const p of skins[d.skin]||[])if(p[2])stamp(p,0,false);
 stamp(coats[d.coat]);
 stamp(backs[d.back],pose===1?-1:0);
 if(d.ears)for(const x of [6,10]){
  R(INK,x-1,-4,5,9);R(INK,x,-5,3);
  const split=d.skin==='split'&&x===10;
  R(split?d.trim:d.fur,x,-3,3,8);R(split?d.trim:d.fur,x+1,-4);R(split?d.fold:d.accent,x+1,-2,1,6);
 }
 stamp(hats[d.hat]);
 if(!d.visor){
  const face=d.skin==='split'?d.trim:d.fur;
  R(face,8,7,6,3);R(face,13,8,2,2);
  R(INK,11,7,2,2);R(WHITE,11,7);
  if(parseInt(face.slice(1,3),16)<100)R(d.accent,11,8,2);
  R('#ff8296',14,9);R('#ff8296',9,9,2);
 }
 for(const p of marks[d.mark]||[])stamp(p,0,false);
 cache.set(key,cv);
 return cv;
}
/* Scale2x, como el juego: afina las diagonales sin añadir colores. */
const large=new Map();
function sprite2(d,pose,phase){
 const img=sprite(d,pose,phase);
 if(large.has(img))return large.get(img);
 const n=28,src=new Uint32Array(img.getContext('2d').getImageData(0,0,n,n).data.buffer),out=canvas(56,56),g=out.getContext('2d'),data=g.createImageData(56,56),o=new Uint32Array(data.data.buffer);
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const P=src[y*n+x],A=src[Math.max(0,y-1)*n+x],D=src[Math.min(n-1,y+1)*n+x],C=src[y*n+Math.max(0,x-1)],B=src[y*n+Math.min(n-1,x+1)],k=y*2*56+x*2;
  o[k]=C===A&&C!==D&&A!==B?A:P;o[k+1]=A===B&&A!==C&&B!==D?B:P;o[k+56]=D===C&&D!==B&&C!==A?C:P;o[k+57]=B===D&&B!==A&&D!==C?D:P;
 }
 g.putImageData(data,0,0);large.set(img,out);
 return out;
}

/* ---------- brillo y partículas: pocas, pequeñas y a menos de 14 píxeles ---------- */
const halos=new Map();
function glow(g,x,y,r,color,a){
 if(!halos.has(color)){const c=canvas(32,32),q=c.getContext('2d'),l=q.createRadialGradient(16,16,0,16,16,16);l.addColorStop(0,color);l.addColorStop(.52,color+'90');l.addColorStop(1,color+'00');q.fillStyle=l;q.fillRect(0,0,32,32);halos.set(color,c)}
 const old=g.globalAlpha;g.globalAlpha=old*a;g.drawImage(halos.get(color),Math.round(x)-r,Math.round(y)-r,2*r,2*r);g.globalAlpha=old;
}
const frac=v=>v-Math.floor(v);
/* Bucle de 4 s para poder grabarlo. (x,y) es el centro del cuerpo, 9 píxeles por encima de los pies. */
function aura(g,d,x,y,time,front){
 const T=frac(time/4),dot=(c,a,b,w=1,h=1)=>{g.fillStyle=c;g.fillRect(Math.round(a),Math.round(b),w,h)};
 const star=(c,a,b,n=1)=>{dot(c,a-n,b,2*n+1);dot(c,a,b-n,1,2*n+1);dot(WHITE,a,b)};
 g.save();g.translate(x,y);
 if(!front)glow(g,0,-2,17,d.accent,.4+.12*Math.sin(TAU*T*2));
 const each=(n,speed,fn)=>{for(let i=0;i<n;i++){if((i%2===1)!==front)continue;const u=frac(T*speed+i*.381966);g.globalAlpha=Math.min(1,Math.sin(u*Math.PI)*1.5);fn(i,u,i%4<2?-1:1)}};
 switch(d.fx){
  case 'floors':each(5,3,(i,u,s)=>{const X=s*(11+i%2*2),Y=9-20*u;dot(d.accent,X,Y);dot(d.accent,X-1,Y+1,3);if(i%3===0)dot(d.trim,X,Y+2,1,2)});break;
  case 'embers':each(7,3,(i,u,s)=>dot(u<.45?WHITE:u<.7?d.trim:d.accent,s*(8+i%3*2)+2*Math.sin(u*7+i),8-20*u,u<.5?2:1,u<.5?2:1));break;
  case 'erupt':for(let i=0;i<7;i++){if(!front)break;const u=frac(T*3+i*.143),s=(i-3)*.9;g.globalAlpha=Math.min(1,(1-u)*2);dot(u<.4?d.trim:d.accent,s*9*u,-15-9*u*(1-u)*2.6+13*u*u,u<.5?2:1,u<.5?2:1)}break;
  case 'glint':each(6,2,(i,u)=>star(i%2?d.trim:d.accent,[-11,9,-6,12,3,-13][i],[-6,-11,-14,1,-15,4][i],u>.35&&u<.65?2:1));break;
  case 'bubbles':each(6,2,(i,u,s)=>{const X=s*(9+i%3*2)+1.5*Math.sin(u*9+i),Y=8-22*u;if(i%3){dot(d.accent,X,Y-1,2);dot(d.accent,X-1,Y,1,2);dot(d.accent,X+2,Y,1,2);dot(d.accent,X,Y+2,2);dot(WHITE,X,Y)}else dot(WHITE,X,Y,2,2)});break;
  case 'wisps':each(5,2,(i,u,s)=>{const X=s*(11+1.5*Math.sin(u*6+i)),Y=6-17*u;dot(d.accent,X-1,Y,3,2);dot(d.accent,X,Y-2,1,2);dot(WHITE,X,Y)});break;
  case 'bats':each(3,1,(i,u)=>{const X=-14+28*u,Y=-9+i*4-4*Math.sin(u*9+i*2),k=Math.floor(time*8+i)%2;g.globalAlpha=Math.min(1,u*6,(1-u)*6);dot(d.fold,X,Y,2,2);dot(d.fold,X-2,Y-k,2);dot(d.fold,X+2,Y-k,2);dot(d.accent,X,Y)});break;
  case 'spider':if(front){const Y=-13+7*(.5-.5*Math.cos(TAU*T));g.globalAlpha=1;dot(d.trim,12,-15,1,Y+15);dot(INK,11,Y,3,3);dot(d.accent,12,Y+1);dot(INK,10,Y+(Math.floor(time*6)%2));dot(INK,14,Y+1-(Math.floor(time*6)%2))}else each(4,1,(i,u,s)=>dot(d.accent,s*11+2*Math.sin(u*6),-12+20*u,2));break;
  case 'sand':each(8,4,(i,u)=>dot(i%3?d.trim:d.accent,14-28*u,-9+i*2.5+2*Math.sin(u*5+i),i%2?3:2));break;
  case 'spores':each(7,2,(i,u,s)=>{const c=['#ff7fb4','#8df07a','#7de4ff'][i%3];dot(c,s*(9+i%3*2)+2.5*Math.sin(u*8+i),8-20*u,i%2?2:1,i%2?2:1)});break;
  case 'beat':{const k=1-frac(T*8);if(!front)for(const s of [-1,1])for(let i=0;i<3;i++){const h=1+Math.round((2+3*Math.abs(Math.sin(i*2+Math.floor(T*8)*1.7)))*k);g.globalAlpha=.9;dot(i%2?d.trim:d.accent,s*(11+i*2)-(s<0?1:0),8-h,1,h)}else{g.globalAlpha=k;const X=Math.floor(T*8)%2?12:-13;dot(d.trim,X,-8-3*(1-k),1,4);dot(d.trim,X-1,-5-3*(1-k),2);dot(d.trim,X+1,-8-3*(1-k))}break}
  case 'speed':each(6,6,(i,u)=>dot(i%2?d.accent:d.trim,-7-9*u,-6+i*2.6,4));break;
  case 'sprinkles':each(8,2,(i,u,s)=>{const c=['#ff7fae','#ffe06a','#7fe8d0','#8fd0ff','#ffffff'][i%5];if(i%2)dot(c,s*(8+i%4*1.6),-15+23*u,2,1);else dot(c,s*(8+i%4*1.6),-15+23*u,1,2)});break;
  case 'time':{/* cae despacio, se para, rebobina y corre: el ritmo de la Torre */const u=T<.45?T*1.1:T<.7?.495-(T-.45)*1.4:.145+(T-.7)*2.85;for(let i=0;i<8;i++){if((i%2===1)!==front)continue;const a=TAU*(i/8+u),r=i%2?13:11.5;g.globalAlpha=.9;const X=r*Math.cos(a),Y=-2+r*.82*Math.sin(a);i%4?dot(d.accent,X,Y,i%2?2:1):star(d.trim,X,Y,1)}break}
  case 'gravity':{/* todo cae hacia arriba y, a mitad, se da la vuelta */const v=.5-.5*Math.cos(TAU*T);for(let i=0;i<8;i++){if((i%2===1)!==front)continue;const s=i%4<2?-1:1,u=frac(v*1.6+i*.381966);g.globalAlpha=Math.min(1,Math.sin(u*Math.PI)*1.6);const X=s*(9+i%3*1.8),Y=8-21*u;if(i%3)dot(i%2?d.accent:d.trim,X,Y,2,2);else{dot(d.accent,X-1,Y,3);dot(d.accent,X,Y-1,1,3)}}break}
  case 'breeze':each(4,2,(i,u)=>{const X=15-30*u,Y=-10+i*5;dot('#ffffff',X,Y,4);dot('#ffffff',X+1,Y-1,2)});if(front)each(4,1,(i,u,s)=>star(d.accent,s*11,-9+i*4,1));break;
  case 'storm':each(6,5,(i,u,s)=>dot('#9fdcff',s*(8+i%3*2.4)-2*u,-10+18*u,1,2));if(front&&frac(T*2)<.09){g.globalAlpha=1;for(const [a,b] of [[12,-13],[11,-11],[13,-10],[12,-8]])dot(d.accent,a,b,2,2)}break;
 }
 g.restore();
}
/* Dibuja la skin completa con los pies en (x,y). k: 1 a tamaño de juego o 2 con las diagonales afinadas. */
function draw(g,d,x,y,time,pose=0){
 const phase=Math.floor(time*8)%PHASES;
 aura(g,d,x,y-9,time,false);
 g.globalAlpha=1;g.drawImage(sprite2(d,pose,phase),x-14,y-25,28,28);
 aura(g,d,x,y-9,time,true);g.globalAlpha=1;
}
return {worlds,list,sprite,sprite2,aura,draw,hats,coats,backs};
})();
