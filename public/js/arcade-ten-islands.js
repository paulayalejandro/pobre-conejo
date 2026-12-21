/* Las diez islas · IDs 201–250. El orden de la lámina determina los IDs guardados.
   Las partículas son locales y dependen solo del reloj de la partida. */
window.PCTenIslands = (() => {
  'use strict';
  const worlds = [
    ['volcan', 'El Volcán'],
    ['abismo', 'El Abismo'],
    ['mansion', 'Mansión Encantada'],
    ['desierto', 'El Desierto'],
    ['setas', 'Bosque de Setas'],
    ['neon', 'Ciudad Neón'],
    ['azucar', 'Reino de Azúcar'],
    ['tiempo', 'Torre del Tiempo'],
    ['vacio', 'El Vacío'],
    ['cielo', 'El Cielo']
  ];
  // prettier-ignore
  const sets=[
// fur, shadow, garment, fold, light, trim • headdress • embroidery • back
['Soberana magmática','392332 8f3442 e73628 6f142f fff385 ff821c','...a....w....a/...ta..awa..at/...ttaaawaaatt/...cttttattttc/....cctawattc/....ddctatcdd/.....ttttttt',0,'mantle','Una corona de magma expulsa pequeñas gotas de lava que se enfrían al caer.'],
['Salamandra solar','fff3bb f49658 ff5d29 a72948 fff57a ffa52a','..t....c..a/...tc.ct.ctt../...tctatcta../....ccccccct/..tcctttcttcc/...tctttttttcc/....ddttttattt',1,'dragon','Una salamandra de fuego asoma por la cola. Las brasas trepan hasta las orejas.'],
['Vidrio volcánico','b8a9ff 8565bc 5934a2 2b175a ff70ed 78fbff','......t/...a..tw..a/...at.tt.aa/...ca.tc.wa.t/...ccatctattt/...dctactacct/....dctttacd/.....cccccc',2,'shards','Una diadema de obsidiana violeta divide la luz en fragmentos de cristal que flotan.'],
['Mecha corta','ffdcb6 cb7163 423953 241734 ffe667 ff6447','......a.w/.......at/......tc/......tt/....cccccc/...ccttccdc/..cctttcccdc/..cccaattccc/..ddtaaatdddd/....ctttcccc',3,'bomb','El casco lleva una mecha encendida. Una pequeña bomba chisporrotea a su lado.'],
['Alas de caldera','fff3e4 f5a286 de2054 851645 fff368 ff7234','..a/...at...a/..att..at/...tttaatt.a/....tctaatat/....ccttattc/.....ctawacc/......ctatcc',4,'phoenix','Dos alas de fuego se abren a cada salto y dejan caer plumas encendidas.'],
['Príncipe coral','fff6e3 f8ab99 00bcaf 12657b ffe688 ff647c','..t.......t../..t.t...t.t.t/..ttt...t.ttt/...t...at.t../...tt.atttt../....tttctt.../....actttcaa./....ccaaaccc.',4,'reef','Un pececito naranja recorre la corona de coral mientras suben burbujas.'],
['Linterna abisal','28304e 42588e 186583 112342 9effc2 38ecf5','........tttt/......tt....t/.....tt.....a/.....t.....awa/....ccc.....a/..cccttcc/...cctccctt/....ctatccc',1,'fin','La luz del pez abisal aumenta y disminuye. Dos aletas brillan en la oscuridad.'],
['Medusa de seda','fdf0ff b789ed a65bd0 64269c fff19b ff87dc','......tttt/....ttwwaatc/...twwatttttc/..twaattctttcc/.ctttcttcctctc/.tccctccctccct/.cttatttaatttc',5,'silk','Un sombrero translúcido late al ritmo de los tentáculos de seda que flotan detrás.'],
['Buzo de latón','ffeea8 c88d5d ce7740 814343 76fffb ffd16d','.....ttttt/.....ctctc/...ctttttttc/..cttwttttttc/..tcttcccctct/.ctctaaaaacttc/.ctctawdddatcc/..tctawdddattc/..cctaaaaactcc',3,'tank','El tanque de cobre suelta burbujas de aire de tres tamaños que se abren al subir.'],
['Perla de marea','d8fffe 72bfe9 588dea 34498f fffff2 ffb1e4','.....aaa/....awwaa/....awaat/..t..aat..t/.ttt.ttt.ttt/..attctctta/..cattcttac/...ccaaacc',0,'shell','Dos perlas recorren una onda marina. Una concha de nácar se abre a la espalda.'],
['Conde Carmesí','fbebff c796d0 a32452 481239 ff6586 ffd58d','...c.......c/...cc.....cc/...ccc.t.ccc/....dctatcd/....dctatcd/...tttcatttt/...ccctatccc',4,'bat','Capa de terciopelo y alas de murciélago. Un pequeño centinela alado vigila desde arriba.'],
['Vela errante','302859 67518c 7554a7 37224f fff493 79ffe4','......w/.....taa/.....twa/......a/.....www/.....waw/.....wat/.....wwa/...ttaaawtt/....ccctcc',2,'lantern','La llama de la vela se inclina con el paso y un farol de almas ilumina la cola.'],
['Sábana traviesa','f3ffff a2cbef bbb7ff 786dba 73ffff ffc2e8','.......www/.....wwwwww/....wwwwwwww/...wwwwwkwwkw/..wwwwwwkwwkw/..wwtwwwwwwws/.wwwswwswwswws/.wswsws.ws.ws',5,'sheet','Un fantasmita sale de la sábana, sube junto a las orejas y vuelve a esconderse.'],
['Ojo del retrato','554065 833b80 813085 3e1a56 98ff95 f9bd52','....tttttttt/...ttccccccctt/...tcdwwawwdct/...tcdwakawdct/...tcdwwawwdct/...ttccccccctt/....tttttttt/.....tccttct',3,'frame','El ojo del marco dorado mira a ambos lados. A su alrededor se abren otros ojos en la penumbra.'],
['Bruja del desván','f5ddff c080dd 8043c2 371556 ffe982 a9ff57','......cccc/.....ctt..c/....cttc....a/....ctcc/...ctcccc/...caatttc../..tttaaatttt/.cccccccccccc/dddccccccccddd',2,'broom','La escoba encantada barre polvo de estrellas y dibuja una media luna a su paso.'],
['Faraón del día','ffecc3 e99b56 1289ac 133d65 fff57b ffac36','......ttt/.....tactt/....ttaattt/...tcttttctt/..ttcctaccttt/..tcttcatttct/..ttcctatcctt/.ctttttatttttc/.ctc.......ctc',1,'sun','Un disco solar de oro gira tras el tocado. Los rayos se alargan al correr.'],
['Rosa de arena','ffe8cc e7988e c14459 74234d fff1a6 ffa372','......t..tt/....tattata/..tttcttatt/..atctcactat/...tctawatt/....ttcatct/...ccctttccc/....dttattcc',5,'rose','Pétalos de mineral rosa se desprenden del turbante y bailan en un remolino de arena.'],
['Pincho del oasis','d4ffba 6fbe86 369464 166154 fff37a ff719b','......tat/.....ttwtt/......ctc/..c..cacc..c/.cac.cacc.ca/.cac.cacc.cc/..ccccaacccc/....cccacc/....acttacc',3,'cactus','Un pequeño cactus florece a la espalda y reparte flores rosas por el camino.'],
['Escorpión ámbar','52405d 976352 f18527 8c362e ffea72 ffb744','..t.........t/..tt.......tt/..ctt.....ttc/...cttc.cttc/....cttatttc/...cctawattcc/...ddctatcddd/....tttttttt',1,'sting','La cola articulada de ámbar se curva sobre el traje. La punta se enciende y lanza chispas.'],
['Viento índigo','f4ecd3 a993b1 4748be 272264 65ffeb ffc671','.........t/........tat/.......tatt/....ccccct/..cccttttcc/..cttcccaatc/.ctcccctawatt/..ccctttaatcc/....ccccccct',2,'scarf','Dos cintas índigo ondean al viento entre ráfagas turquesas y granos de oro.'],
['Rebote de frambuesa','fff4dc edaaac e43169 912852 ffff9c ff93b6','.....ttttt/...tttwwwttc/..ttttwwwtccc/.ttwwtccctcwwc/.ccwwccttccwwc/cccccccwwcccccc/.daaaawwwaaaad/..dddddaadddd',5,'sprouts','El sombrero elástico suelta setitas diminutas que rebotan en el suelo.'],
['Velo de esporas','e5fbff 87a9ec 4061de 273e84 7bfffb a086ff','.......a/......aaa/.....tatat/....tttattt/....actatta/...acccttcta/..acccccctcca/.taaataaattaat/..ac.a.a.c.a',0,'silk','Un velo azul teje una cúpula de esporas protectoras que se encienden por turnos.'],
['Brote veloz','ebffa6 99d376 52c448 167259 fffca7 44ffe0','..aaa.....t/...acaa.ttt/...ccaacttc/....ccaatt/......cc/....cttaacc/..ccaattttcc/.taattcccccct',2,'leaves','De la capucha brotan hojas nuevas. Otras salen disparadas hacia atrás como flechas.'],
['Micelio lunar','302650 795a9b 6732ac 33185d f1abff 61fbef','.....t...a/....tt..aa/....ttaaat/..atcccctta/..ttcaatccct/.tccctattcaat/..ddctctctdd/..t..t.a..a',4,'roots','Hilos de micelio enlazan estrellas de dos colores. La red respira en la oscuridad.'],
['Duende de miel','ffe8ab f3a95f ed7e31 954230 ffff86 8df483','......aaa/....aaaatta/...aattttccc/..atttctcccc/..ccctacttta/.caaattttaaca/.acttcaacccta/..ac.a..ca.a',3,'jar','Lleva un tarro de miel y una abeja que va de flor en flor, sin perder el paso.'],
['Ritmo láser','413769 765899 9051ee 36196c 71fff9 ff4bba','.....tttttt/....t......t/...t...a....t/..ct.a.a.a..tc/.cttaataattttc/.caaattttttaac/.cttattttttttc/..ctta.....tt',3,'speaker','Los auriculares marcan el compás y las barras del ecualizador suben al ritmo de ocho pulsos.'],
['Último expreso','ffe7de bd8da7 3650bd 231a5d fff58a 33eefa','...cccccccccc/..ccttttttttcc/..cttcaaactttc/...ccttattccc/...tttttttttt/....ddddccccccc',1,'train','Una locomotora en miniatura sigue al maquinista entre dos raíles de luz.'],
['Cinta magnética','ffdae9 df76b3 ff4680 a12478 9dff68 ffe25e','..ccccccccccc/..ctttttttttc/..ctaattcaatc/..ctaktctaktc/..ctaatttaatc/..ccccccccccc/....taaaaaat',2,'tape','Un casete de colores desenrolla una cinta ondulada. Las notas flotan sobre ella.'],
['Vector cero','293259 3958c2 315afa 111d64 40ffff fff755','.......ttttt/.....tttcc/....tcccccc/..accccccccc/.taaaaaaaaaaaa/.aawdddaawddaa/.awddaawddaaat/..aaaaaaaaaaa',1,'boost','La visera de carreras deja líneas de velocidad. Los dos propulsores cambian de potencia.'],
['Gata de neón','fff7fc a69feb a331d9 4a1b88 ff66ed 53fff6','..a.........t/..aa.......tt/..ata.....tat/..atcaaaaatct/..acccctccccct/..attttattttat/...catatactac',4,'cat','Una cola de luz se balancea detrás de las orejas felinas. Corazones de píxeles trepan por el aire.'],
['Nube de fresa','fff9ed ffc3b1 f55584 b72b61 fff499 ffa4d5','........c/......ccccc/....wwctttcww/...wwwwwcwwwwt/..wwtwwwwwwwwtt/.twwwtttwwttttt/.tttttttttttttc/..ccctccctccct',5,'bow','El lazo de algodón de azúcar se mueve con cada paso y el aire se llena de corazones de fresa.'],
['Cacao real','ffcf8c c77b5f 9b493f 54273d ffe682 ff8770','....t.....t/...ata...ata/...ttttatttt/..tttttattttt/..ccttccccttc/..dcccdcccdcc/..cccccaccccc/..dddcdddcddd',0,'choco','Una corona de chocolate se derrite lentamente. Tabletas diminutas giran a sus lados.'],
['Chispa de lima','edffd8 8ee4af 26c68f 14706b ffff69 a9ff4f','.....tttttt/....tawwwaat/...taatttaatt/..taattccttatt/..tatcttctctat/..tatccttcctat/..tactccttctat/...taattttaat',2,'candy','Un caramelo de lima da vueltas con un bastón de azúcar y suelta chispas ácidas.'],
['Mochi de mora','ffe7ff ce98ea 9660f0 543591 ff8fdf 87fbfc','...aaa...ttt/..awwta.twwat/..atkta.ttkat/...aaa...ttt/....wwwwwww/...wwkwwwkww/...twwtttwwt/....ttttttt',3,'balls','Dos mochis con carita botan a distintas alturas y cambian de lado en cada salto.'],
['Dama de barquillo','ffefd5 e39884 dc8043 8b3851 83ffef ffd28d','.......a/......aaa/.....wwaaa/....awaaaaa/...aaaawwwaa/..aaawwwaaaaa/..ttctttcttct/..cctctctcctc/...cttcttctc',5,'cone','Lleva una capa de barquillo y un helado de menta del que caen virutas de colores.'],
['Señor de las doce','fff7d4 b98d7a 985137 471f3a fff183 ffa858','.....ttttt/....taaaaatt/...tawwkwwwat/...tawwkwwwat/...tawwkkkwat/....taaaaaat/....ctttttcc/....ddctcddd',0,'gear','Las manecillas giran al revés mientras una rueda dentada de bronce sigue hacia delante.'],
['Arena infinita','edd4ff ac80df 6460c7 3e236d fff1a6 f6a54e','....tttttttt/....caaaaaac/.....caaaac/......caac/.......cc/......caac/.....cwaawc/....cwaaaawc/....tttttttt',5,'hour','La arena baja por un reloj de cristal, se detiene y vuelve a subir.'],
['Péndulo verde','c9fff3 7eb4bb 1a9f92 25426a 9bffb5 ffd161','.....tttttt/.....taaaat/....ctaaaatt/....ccttttcc/....ctcaactc/....ctcaactc/..tttttttttttt/..cccttaattccc',1,'bell','Un péndulo de jade oscila bajo una campana de oro y libera ondas al llegar a los extremos.'],
['Rebobina','ffdfc5 e38798 d83d69 7c2858 ffed62 6dfff6','..t.....t./..tt....tt/..tat...tat/..taat..taat/..tat...tat/..tt....tt/..t.cccctccc/....tttttttt',2,'key','Una llave de cuerda arrastra dos siluetas de luz. Por un instante, el tiempo cambia de sentido.'],
['Cuco viajero','fff0c1 d29661 b95536 663046 ffed85 77eabc','.......a/......tat/.....tccct/....tccccct/...tcdtttdct/..tcdtwaktddt/.tccdtattcddct/...cddttdddc/....ttttttt',3,'nest','Un cuco diminuto sale de su casita y vuela alrededor del viajero.'],
['Órbita rota','3a2a57 6851a8 7021cc 260c5c fc70ff 80faff','..t.........a/..tt.......aa/...tt..a..aa/...cttatataa/....ctawtat/....ccattac/....dcaatcd',0,'rift','Dos anillos quebrados giran en planos distintos. Los fragmentos desaparecen al acercarse al centro.'],
['Faro de antimateria','ecebff 918ccf 474890 24214e 76fff5 b093ff','.......a/......tat/.....tawat/....ttaaatt/.....tawat/......tat/....ccctccc/...ctttatttc',4,'sail','Un cristal de antimateria pulsa sobre una vela. Su haz atrae pequeñas motas hacia arriba.'],
['Devoraestrellas','312546 723e67 a4215f 4d163e ff487d ffa13a','.......t/.....ttat/....takatt/..ttakkkatt/..taaakkatt/....ttaatt/.....ttattt/....cccatccc',1,'maw','Una singularidad carmesí absorbe estrellas en espiral y deja ver un aro incandescente.'],
['Cartógrafa astral','f4daff a787df 4050b6 201f64 ffe985 6be1fc','.....a......a/....awa....at/.....at..ttt/......ttta/....ttt.awa/..aattcccaac/.awattttttttt/..accccccccccc',2,'scroll','El mapa del cielo se despliega en constelaciones. Una estrella cruza la carta de lado a lado.'],
['Norte imposible','51406d 9b64aa 9835aa 490f67 82ff98 c768ff','.......a/......awa/.....aawaa/....aaaaaaa/......ctc/......ctc/....tttattt/....cacacac',3,'cube','Un cubo flota a la espalda mientras cuatro flechas cambian la dirección de la gravedad.'],
['Correo de nubes','fff8dc cfb3bb 458ffc 3f56a1 fff87d fffeff','....tttttttt/...ttatattttt/..tttaaatttttt/..ccccacccccc/...ctttttttc/...aaaaaaaaaa/....cccccccccc',3,'mail','Una cartera alada lleva sobres que se convierten en aviones de papel.'],
['Pastora de lluvia','e3faff 93abec 4862cc 27376a ffe35f 8bdfff','.....tt..tt/....twwttttt/..ttwwwwwwttt/.twwwwwwtttttt/.ttttttttttttt/..ccccccacccc/.......aa/......aa',5,'cloud','Su pequeña nube viaja siempre encima. Destellos amarillos iluminan las gotas de lluvia.'],
['Serafín del alba','fff6e5 e7aaa1 ee8252 aa4251 fff583 ffffef','..aaaa....aaaa/...twaa..aawt/....twaaaawt/....ttwawat/.....ttatt/....aataataa/....ttaaatt',0,'angel','Un halo de sol flota entre las alas blancas. Las plumas doradas se mecen al caer.'],
['Piloto de cometas','ffe3c3 e79381 e33e44 8c3950 61fffb ffd84a','.....ccccc/....ctttttcc/...cttttcccc/..ctcccccccct/.tttaaattaaaat/.ttawaattaawat/..ttaaacctaat/..ccccccccccc',2,'kite','Una pequeña cometa de dos colores tira del cordel y cambia de altura con el viento.'],
['Guardiana del arcoíris','fff6fe d69bde 934dca 553299 6ffffd ff7eae','......tttt/....ttaaaatt/...taaccccaat/..taccttttccat/.tacttaaaattcat/.tacta....atcat/.www........www/.tttt......tttt',4,'rainbow','Una estela de seis colores ondula detrás del conejo y acaba en un destello blanco.']
];
  const coats = [
    'ttccataattt/cctcaawattc/dcctcaatcd/dddttatd',
    'ttacctaattc/cccttcccttc/ddtccattcc/ctdccttd',
    'aaaaatttttt/cttcccccatc/dccctttcca/dddccccc',
    'ccccataaccc/ctctattactc/dddtcccctd/ttttaatt',
    'aatttatttaa/tctcawactct/cctttatttc/ctccdctc',
    'taatatatatt/acttcaacttc/ttcatttcat/tdctdtct'
  ];
  // prettier-ignore
  const backs={
mantle:'......a/....attc/...atccc/..atccdc/.atccddc/atcctttc/ttttc..t',
 dragon:'a./at/.taa/.attt/..attcc/...aatttt',
 shards:'....t/a..tt./ta.ttc.a/.atcctaa/.cttcaac/..cactc',
 bomb:'...a/.tttc/.cwwcc/cwccccc/ccccdcc/.ccddc/..ddd',
 phoenix:'a/aa..a/.wa.aa/.twa.aa/..twattt/aa.tttat/.taacttc/..ttcctc/...tacc',
 reef:'...t/t..t..t/t.tt.tt/ttt..t./..ttttt/ttt.t../..ttt',
 fin:'t../tt...t/tat.tt/ttctat/.tactc/ttctt/t..t',
 tank:'..tt/.taat/.tttt/.accc/.awtc/.atcc/.ctcc/.ctcc/.aaaa',
 shell:'...t...t/.tatatat/tatataat/taataatt/ttatattt/.ttattct/..ctttc',
 bat:'....tcc/..cccdd/.ccdccd/ccdcccd/cdccdcc/dd.dddc/d...d.d',
 lantern:'..tt/..t./.ccc/taaat/tawat/tawat/taaat/.ccc/..t',
 sheet:'.....w/...wwww/..wtwww/..wwwws/.wwwwsw/wwsww.s/s..ws',
 frame:'ttttttt/tccccct/tcaaact/tcakact/tcaaact/tccccct/ttttttt',
 broom:'......c/.....c/..ttc/.aatt/attat/t.t',
 sun:'..a.a/.atattt/..tttaa/attattat/.ttttaa/.attttt/..a.a',
 rose:'..t..t./ttattat/taaccta/.tacat/taactta/.ttatt/..ta',
 cactus:'...t/.tctc/..cac.t/c.cac.c/cacacac/.cccccc/...ca',
 scarf:'tttttt/cctttct/..ccccc/.....tt',
 sprouts:'..t..t/.wwwttt/tctttct/.a.aa/..ccc',
 leaves:'..a./aat.atta/.tacttt/..tctc/ttacctt/.attc',
 jar:'..ttt/.ccccc/..aaa/.awatt/awaattt/aaatttt/ttttttt/.ccccc',
 speaker:'cccccc/cttttc/ctaatc/cttttc/cccccc/caaaac/cattac/caaaac/cccccc',
 train:'..tt/.tttt/.tact/.caccc/.tttct/.cacat/..ttt',
 tape:'ttttttt/tccccct/takaakt/tccacct/ttttttt',
 boost:'..tttt/.aaaat/ttccct/..tttt/.aaaat/ttccct',
 bow:'t....t/tt..twt/tatttat/cttattt/ttctatt/t.cc..t/..tc..t',
 choco:'tcttct/cdcdcd/ttcttc/cdcdcd/ttcttc/cdcdcd',
 candy:'..ttt/.tawwta/tatttat/attattt/attatta/.aattt/..aaa/...w/...w/...w',
 balls:'..aaa/.awwaa/.aakak/..ata/.ttttt/twttkt/ttktkt/.tttt',
 cone:'..aa/.awaa/awaaaa/aaaaaa/ttctct/.cttc/.tctc/..ct/..t',
 gear:'...at/.atttta/.ttddtt/attactta/attactta/.ttddtt/.atttta/...ta',
 hour:'tttttt/tawaat/.tatt/..tt/.taat/tawaat/tttttt',
 bell:'...a/..ttt/.tatt/.tatt/tttttt/aaaaaa/..tt',
 key:'ttt.ttt/tatttat/ttttttt/..ttt/...t/...ttt/...t',
 nest:'..at.t/..ccct/.ctatc/atatata/.tccct/..ttt',
 rift:'..t.../..tt.a/.ttcaa/ttcca/.ccaa/..ca/..c',
 sail:'...t/..tat/..twt/.tawt/.tatct/tatctt/tacat/..at/..t',
 maw:'..tttt/.taddat/tadkkdat/tdkkkkdt/adkkkkda/tadkkdat/.taddat/..tttt',
 scroll:'aaaaa/accta/.tctt/.tatt/.ttct/.tcct/aaaat/accca',
 cube:'..aaa/.a...aa/aaaaa.a/a...a.a/a.a.a.a/a...aa/aaaaa',
 mail:'ww...a/.ww..tt/wwwwttt/.wwcttc/..ctaat/..ccatt/..ctttt',
 cloud:'..ttt/.twwtt/wwwwwwt/ttttttt/.s.s.s',
 angel:'w/waw/wwaw..w/.wwawww/wwwttwt/.wwwwtt/..wwttt/..wwtt/...wa',
 kite:'...t../..ttc/.tttcc/ttttccc/.caatt/..aat/...a/...t',
 rainbow:'..ttt/.twwwtt/wwwawww/ttwwwwt/.ttttt'};
  const { round: R, sin: S, cos: C, PI, abs: A, floor: F } = Math,
    TAU = PI * 2,
    K = '#100e26',
    W = '#fffcef',
    rose = '#ff809a';
  const colors = ['#ff5984', '#ff9e43', '#ffef79', '#66fbb7', '#58c5ff', '#b087ff'];

  const list = sets.map(([name, colors, hat, coat, back, description], i) => {
    const [world, family] = worlds[F(i / 5)];
    const [fur, shade, cloth, fold, accent, trim] = colors.split(' ').map((v) => '#' + v);
    const pal = { c: cloth, d: fold, a: accent, t: trim, f: fur, s: shade, k: K, w: W, n: rose, p: trim };
    const rows = hat.split('/'),
      pattern = backs[back]?.split('/');
    return {
      id: 201 + i,
      tenIslands: true,
      wing: [4, 10, 41, 47].includes(i),
      world,
      family,
      name,
      description,
      fur,
      shade,
      accent,
      trim,
      pal,
      rows,
      coat: coats[coat].split('/'),
      pattern,
      width: pattern ? Math.max(...pattern.map((r) => r.length)) : 0
    };
  });

  // Solo las máscaras de la ropa se pintan una vez por postura. Se reutiliza el cuerpo clásico.
  function paint(g, design, frame, u, base, core, thumbnail = false) {
    const i = design.id - 201,
      { rows: hatRows, coat, pattern, width, pal } = design;
    const { c, d, a, t, f, s } = pal,
      top = -1 - hatRows.length;
    function p(x, y, c, w = 1, h = 1) {
      g.fillStyle = c;
      g.fillRect(R(x), R(y), w, h);
    }
    function line(x, y, X, Y, c) {
      let n = Math.ceil(Math.max(A(X - x), A(Y - y), 1));
      for (let i = 0; i <= n; i++) p(x + ((X - x) * i) / n, y + ((Y - y) * i) / n, c);
    }
    function mask(rows, x, y, pal, edge = true) {
      if (typeof rows === 'string') rows = rows.split('/');
      function stamp(o) {
        rows.forEach((s, j) => {
          for (let i = 0; i < s.length; i++) {
            let c = pal[s[i]];
            if (!c) continue;
            if (o) {
              p(x + i - 1, y + j, K, 3);
              p(x + i, y + j - 1, K, 1, 3);
            } else p(x + i, y + j, c);
          }
        });
      }
      if (edge) stamp(true);
      stamp(false);
    }
    function spark(x, y, c, h = 1) {
      p(x - 1, y, c, 3);
      p(x, y - h, c, 1, h * 2 + 1);
      p(x, y, W);
    }
    function glow(x, y, r, c, op) {
      g.save();
      g.globalAlpha *= op;
      let gr = g.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, c);
      gr.addColorStop(0.55, c + '55');
      gr.addColorStop(1, c + '00');
      g.fillStyle = gr;
      g.fillRect(x - r, y - r, 2 * r, 2 * r);
      g.restore();
    }
    function ring(x, y, r, h, skew, c, from = 0, to = TAU, dash = 0) {
      for (let q = from; q < to; q += 0.055) {
        if (!dash || F((q - from) * dash) % 3 !== 0) p(x + C(q) * r, y + S(q) * h + C(q) * skew, c);
      }
    }
    const q = TAU * (u + i * 0.147),
      v = S(2 * q),
      z = C(2 * q),
      flip = v > 0,
      phase = q / TAU,
      mod = (x) => x - F(x),
      age = (j) => mod(phase + j * 0.618);
    function dust(dir, count, col = a, w = 16) {
      for (let j = 0; j < count; j++) {
        let l = age(j),
          y = dir * (l * 23 - 12) - 2,
          x = (j % 2 ? 1 : -1) * (8 + ((j * 5) % (w - 7)) + 2 * S(l * TAU + j));
        g.save();
        g.globalAlpha *= 0.28 + 0.72 * S(PI * l);
        if (j === 0 && l > 0.28 && l < 0.8) spark(x, y, col, 2);
        else p(x, y, j % 3 ? col : t);
        g.restore();
      }
    }
    function satellite(x, y, pat, edge = true) {
      mask(pat, x - R(pat.split('/')[0].length / 2), y, pal, edge);
    }
    function curls(col, dy, n = 1) {
      for (let j = 0; j < n; j++)
        for (let m = 0; m < 13; m++) p(-6 - m, dy + j * 3 + S(q * 2 + m * 0.5 + j) * m * 0.19, col);
    }
    function wave(x, y, col) {
      p(x - 1, y - 2, col, 3);
      p(x - 1, y + 2, col, 3);
      p(x - 2, y - 1, col, 1, 3);
      p(x + 2, y - 1, col, 1, 3);
      p(x - 1, y - 1, W);
    }
    function sparkle(x, y, col) {
      glow(x, y, 4, col, 0.6);
      spark(x, y, col, 2);
    }

    const wing = design.wing;
    function wearBack() {
      if (!pattern) return;
      g.save();
      g.translate(-3, 4);
      if (wing && v < -0.25) g.translate(0, 1);
      mask(pattern, -width, 2 - pattern.length - (wing ? R(1.5 + v) : frame === 1 ? 1 : 0), pal);
      g.restore();
    }
    if (!core) {
      g.drawImage(base, -8, -8);
      // Tall ear tips clear the headdress.
      if (![3, 6, 7, 8, 12, 14, 18, 19, 20, 21, 23, 24, 29, 30, 32, 34, 36, 39, 46, 47, 49].includes(i)) {
        for (let n of [-4, 1]) {
          let y = Math.max(-14, top - 4 + (n === 1 ? 1 : 0));
          p(n - 1, y, K, 5, -y - 3);
          p(n, y - 1, K, 3);
          p(n + 1, y, f);
          p(n, y + 1, f, 3, -y - 4);
          p(n + 1, y + 2, t, 1, -y - 5);
        }
      }
      mask(coat, -5, 3, pal);
      mask(hatRows, -7, top, pal);
      p(-3, -1, f, 9, 3);
      p(5, 0, f, 2, 2);
      p(-3, 2, s, 4);
      p(4, 0, K, 2, 2);
      p(4, 0, W);
      p(6, 1, rose);
      p(2, 2, rose, 2);
      p(4, 2, f);
      if (parseInt(f.slice(1, 3), 16) < 108) p(4, 1, a, 2);
      if (i === 28 || i === 8) {
        p(-3, -2, K, 10, 4);
        p(-2, -2, i === 28 ? a : t, 9, 3);
        p(0, -1, d, 6, 2);
        p(4, -1, a, 2);
        p(5, -1, W);
        p(0, 0, a);
      }

      if (!wing || thumbnail) wearBack();
      return;
    }
    glow(0, -2, 18, a, 0.34 + 0.06 * v);
    glow(-2, 0, 13, c, 0.68);
    const left = -14 + 2 * C(q);
    switch (i) {
      case 0:
        /* Soberana magmática */ for (let j = 0; j < 7; j++) {
          let l = age(j);
          p((j % 2 ? 1 : -1) * (5 + l * 12), -7 - 8 * S(l * PI) + l * 13, l > 0.7 ? t : a, 1 + (j % 3 === 0), 2);
        }
        break;
      case 1:
        /* Salamandra solar */ dust(-1, 9);
        break;
      case 2:
        /* Vidrio volcánico */ for (let j = 0; j < 5; j++) {
          let b = q + (j * TAU) / 5;
          mask('.a/ata/.t', 14 * C(b) - 1, -4 + 10 * S(b), j % 2 ? pal : { ...pal, a: t, t: a }, false);
        }
        break;
      case 3:
        /* Mecha corta */ dust(-1, 4);
        sparkle(1 + v, -12 + z, a);
        break;
      case 4:
      /* Alas de caldera */ case 47:
        /* Serafín del alba */ dust(1, 8);
        for (let j = 0; j < 3; j++) {
          let l = age(j);
          mask('..w/.wa/aa', 10 + j * 3 + S(l * TAU), -12 + 19 * l, pal, false);
        }
        break;
      case 5:
      /* Príncipe coral */ case 8:
        /* Buzo de latón */ for (let j = 0; j < (i === 8 ? 7 : 4); j++) {
          let l = age(j);
          let x = (j % 2 ? -1 : 1) * (9 + (j % 4) * 2 + S(l * TAU)),
            y = 6 - l * 20;
          if (j % 3 === 0) wave(x, y, i === 8 ? a : '#68e9ff');
          else ring(x, y, 1, 1, 0, '#83ecff');
        }
        break;
      case 6:
        /* Linterna abisal */ glow(4, -9, 10, a, 0.57 + 0.3 * z);
        dust(-1, 5);
        break;
      case 7:
      /* Medusa de seda */ case 21:
        /* Velo de esporas */ for (let j = 0; j < 4; j++)
          for (let m = 0; m < 12; m++)
            p(-6 - j * 2 + S(q * 2 + m * 0.45 + j) * 1.5, -5 + m * (1 + 0.18 * v), [a, t, c, W][j]);
        dust(-1, 6, t);
        if (i === 21) ring(0, -1, 15, 13, 0, a, q, q + TAU, 4);
        break;
      case 9:
        /* Perla de marea */ for (let j = 0; j < 2; j++) {
          let b = q + PI * j,
            x = 14 * C(b),
            y = -3 + 10 * S(b);
          glow(x, y, 6, t, 0.55);
          satellite(x, y, '.aa./awwa/awwt/.tt.', false);
        }
        break;
      case 10:
        /* Conde Carmesí */ satellite(
          11 + 4 * C(q),
          -10 + 4 * S(2 * q),
          flip ? 'c...c/cc.cc/ccatc/..c..' : '..c../.cat./cc.cc/c...c'
        );
        dust(1, 4);
        break;
      case 11:
        /* Vela errante */ glow(0, -10, 8, a, 0.5 + 0.18 * v);
        mask('.t/aw', v - 1, -12 - A(v), pal, false);
        dust(-1, 7, t);
        break;
      case 12:
        /* Sábana traviesa */ satellite(left, -8 + 4 * v, '.www./wwwww/wkwkw/wwwww/' + (flip ? 'w.w.w' : '.w.w.'), true);
        dust(-1, 4, a);
        break;
      case 13:
        /* Ojo del retrato */ for (let j = 0; j < 3; j++) {
          let b = q + (TAU * j) / 3;
          let x = 15 * C(b),
            y = -5 + 10 * S(b);
          if (C(b * 3) > 0.91) p(x - 2, y, t, 5);
          else satellite(x, y, '.ttt./wakaw/.ttt.', false);
        }
        break;
      case 14:
        /* Bruja del desván */ mask('..aa/.aw/aw/aa/.aa../..aaaa', 10 + v, -12 + z, pal, false);
        dust(-1, 9);
        break;
      case 15:
        /* Faraón del día */ ring(-1, -3, 11, 11, 0, t);
        for (let j = 0; j < 16; j++) {
          let b = q + (j * PI) / 8,
            r = 14 + v * (j % 2);
          line(11 * C(b) - 1, 11 * S(b) - 3, r * C(b) - 1, r * S(b) - 3, j % 2 ? a : t);
        }
        break;
      case 16:
        /* Rosa de arena */ for (let j = 0; j < 8; j++) {
          let l = age(j);
          mask('ta/ct', (9 + 7 * l) * C(l * TAU * 1.5), 6 - 20 * l, pal, false);
        }
        break;
      case 17:
        /* Pincho del oasis */ dust(-1, 5);
        for (let j = 0; j < 3; j++) {
          let b = q + (j * TAU) / 3;
          satellite(14 * C(b), -6 + 10 * S(b), '.t./tat/.t.', false);
        }
        break;
      case 18:
        /* Escorpión ámbar */ for (let j = 0; j < 13; j++) {
          let b = 2.2 + j * 0.25 + v * 0.17,
            x = -8 + 7 * C(b),
            y = -3 + 8 * S(b);
          p(x - 1, y - 1, K, 4, 4);
          p(x, y, j % 2 ? c : t, 2, 2);
          if (j === 12) sparkle(x, y, a);
        }
        dust(-1, 3);
        break;
      case 19:
        /* Viento índigo */ curls(t, 0);
        curls(c, -2, 2);
        for (let j = 0; j < 6; j++) p(-18 + age(j) * 34, j * 3 - 9, a, (j % 3) + 1);
        break;
      case 20:
        /* Rebote de frambuesa */ for (let j = 0; j < 2; j++) {
          let b = q + 1.6 * j;
          satellite(j ? 13 : -14, 4 - 9 * A(S(b)), '.ttt./twtwt/ccccc/..a..', false);
        }
        break;
      case 22:
        /* Brote veloz */ for (let j = 0; j < 6; j++) {
          let l = age(j);
          mask('..a/at.', 9 - l * 27, -12 + j * 3 + S(l * TAU), pal, false);
        }
        break;
      case 23:
      /* Micelio lunar */ case 43:
        /* Cartógrafa astral */ {
          let x0, y0;
          for (let j = 0; j < 8; j++) {
            let b = (j * PI) / 4 + v * 0.18,
              x = 15 * C(b),
              y = -4 + 9 * S(b) + S(j + q) * 2;
            if (j) line(x0, y0, x, y, c);
            x0 = x;
            y0 = y;
            spark(x, y, j % 2 ? t : a, j % 3 ? 1 : 2);
          }
          if (i === 43) sparkle(17 - 34 * mod(phase), -12 + 3 * v, W);
        }
        break;
      case 24:
        /* Duende de miel */ satellite(13 * C(q), -7 + 5 * v, flip ? '.w.w./aakaa/aktak' : '...../aakaa/aktak');
        dust(-1, 5);
        break;
      case 25:
        /* Ritmo láser */ for (let j = 0; j < 12; j++) {
          let h = R(2 + 8 * A(S(q * 4 + j * 0.65)));
          p((j < 6 ? -18 : 7) + (j % 6) * 2, 5 - h, j % 2 ? t : a, 1, h);
          p((j < 6 ? -18 : 7) + (j % 6) * 2, 4 - h, W);
        }
        break;
      case 26:
        /* Último expreso */ curls(a, 5, 2);
        satellite(-14 + v * 2, 1, '.t..c./.cctcc/ttccca/.k..k.', true);
        dust(-1, 4);
        break;
      case 27:
        /* Cinta magnética */ curls(t, 3);
        for (let j = 0; j < 3; j++) satellite(j % 2 ? -15 : 11, 4 - 18 * age(j), '..aa/..a./..a./.aa.', false);
        break;
      case 28:
        /* Vector cero */ for (let j = 0; j < 8; j++) p(-18 + age(j) * 28, j * 2 - 8, j % 2 ? a : t, 4);
        curls(a, 0, 2);
        break;
      case 29:
      /* Gata de neón */ case 30:
        /* Nube de fresa */ for (let j = 0; j < 4; j++) {
          let l = age(j);
          satellite((j % 2 ? 1 : -1) * (10 + j + v), 5 - 19 * l, '.a.a./aawaa/.aaa./..a..', false);
        }
        break;
      case 31:
        /* Cacao real */ for (let j = 0; j < 2; j++) satellite(14 * C(q + j * PI), -4 + 10 * S(q + j * PI), 'tct/cdc/tct');
        dust(1, 5, c);
        break;
      case 32:
        /* Chispa de lima */ dust(-1, 8);
        sparkle(-9 + 3 * v, -3 + 3 * z, W);
        break;
      case 33:
        /* Mochi de mora */ for (let j = 0; j < 2; j++) {
          let b = q + PI * j;
          satellite(14 * C(b), 2 - 14 * A(S(b)), '.aaa./aawaa/akaka/.ttt.', true);
        }
        break;
      case 34:
        /* Dama de barquillo */ for (let j = 0; j < 12; j++) {
          let l = age(j);
          p((j % 2 ? -1 : 1) * (6 + l * 10), l * 20 - 13, colors[j % 6], j % 3 ? 1 : 2, j % 3 ? 2 : 1);
        }
        break;
      case 35:
      /* Señor de las doce */ case 36:
      /* Arena infinita */ case 37:
      /* Péndulo verde */ case 38:
      /* Rebobina */ case 39 /* Cuco viajero */:
        if (i === 35) {
          ring(-4, -3, 10, 10, 0, t);
          ring(-4, -3, 12, 12, 0, a, q, q + TAU, 6);
        }
        if (i === 36) {
          mask('ttttttt/a.....a/.a...a./..a.a../...a.../..a.a../.a...a./a.....a/ttttttt', 10, -8, pal, true);
          for (let j = 0; j < 3; j++) {
            p(11 + j, -7 + j, t, R(((5 - 2 * j) * (1 + v)) / 2));
            p(11 + j, -1 - j, t, R(((5 - 2 * j) * (1 - v)) / 2));
          }
          p(13, -6 + R(4 * mod(z * 3)), W);
        }
        if (i === 37) {
          let x = -11 + 5 * v;
          line(-11, -6, x, 4 - A(v), t);
          satellite(x, 2 - A(v), '.t./tat/.t.', true);
          if (A(v) > 0.72) ring(x, 3, 5, 5, 0, a, 2, 4);
        }
        if (i === 38)
          for (let j = 1; j <= 2; j++) {
            g.save();
            g.globalAlpha = 0.5 / j;
            g.drawImage(base, -8 - R(j * (4 + z)), -8);
            g.restore();
          }
        if (i === 39) satellite(13 * C(q), -7 + 4 * v, flip ? '..tt../tattka/.tttt.' : '..tt../ttttka/.taat.');
        dust(-1, 4);
        break;
      case 40:
        /* Órbita rota */ for (let j of [-1, 1]) {
          ring(0, -1, 16, 5, 6 * j, j === 1 ? t : a, q, q + TAU, 2);
          sparkle(16 * C(q * j), -1 + 5 * S(q * j) + 6 * j * C(q * j), W);
        }
        break;
      case 41:
        /* Faro de antimateria */ for (let j = 0; j < 10; j++) {
          let l = age(j);
          p((j % 2 ? -1 : 1) * 15 * (1 - l), 7 - 19 * l, j % 2 ? a : t, 1, 2);
        }
        sparkle(0, -12 + v, a);
        break;
      case 42:
        /* Devoraestrellas */ ring(-5, 0, 10, 10, 0, c);
        ring(-5, 0, 11, 11, 0, t, 2 + q, 5 + q);
        for (let j = 0; j < 13; j++) {
          let l = age(j),
            x = -3 + 15 * (1 - l) * C(TAU * l),
            y = -3 + 13 * (1 - l) * S(TAU * l);
          if (j % 3) spark(x, y, a);
          else p(x, y, t);
        }
        break;
      case 44:
        /* Norte imposible */ for (let j = 0; j < 4; j++) {
          g.save();
          g.rotate((j * PI) / 2);
          mask('..a/.awa/aaaaa/..a', -3, -14 + v, pal, false);
          g.restore();
        }
        break;
      case 45:
        /* Correo de nubes */ mask('aaaaaa/.wwta/..at/..a', 9 + 3 * v, -10 + 4 * z, pal, false);
        dust(-1, 5);
        break;
      case 46:
        /* Pastora de lluvia */ for (let j = 0; j < 9; j++) p((j % 2 ? -1 : 1) * (10 + j * 0.6), -10 + 17 * age(j), t, 1, 2);
        if (v > 0.35) mask('..a/.a/aaa/.a/a', 11, -7, pal, false);
        break;
      case 48: /* Piloto de cometas */ {
        let x = -14 + 3 * v,
          y = -10 + 3 * z;
        line(-6, 2, x, y, t);
        satellite(x, y - 2, '...a../..aat./.aaatt/..ctt./...t..');
        p(x, y + 3, c, 2, 2);
        break;
      }
      case 49:
        /* Guardiana del arcoíris */ colors.forEach((h, j) => curls(h, j - 2));
        sparkle(-17, 2 + 2 * v, W);
        break;
    }
    if (i === 29) {
      for (let j = 0; j < 12; j++) {
        let x = -5 - j,
          y = 6 - j * 0.75 + 2 * S(j * 0.45 + q * 2);
        p(x, y, c, 2, 2);
        p(x, y - 1, t, 1);
      }
    }

    g.drawImage(core, -14, -17);
    if (wing) wearBack();
    if (i === 13) {
      p(-1, top + 2, W, 6, 3);
      p(1 + v, top + 2, a, 2, 3);
      p(2 + v, top + 2, K, 1, 3);
      p(1 + v, top + 2, W);
    }
    if (i === 35) {
      line(0, -7, 2 * C(q), -7 - 2 * S(q), K);
      line(0, -7, S(2 * q), -7 + C(2 * q), K);
    }
    if (i === 47) ring(0, -13 + v, 6, 1, 0, a);
    if (i === 11) glow(0, -10, 5, a, 0.5);
    if (i === 6) glow(5, -6, 5, a, 0.8);
    if (i === 17 && flip) spark(-9, -4, rose);
    if (i === 5) satellite(14 * C(q), -4 + 7 * S(q), 't.tatt/ttwatk/t.tatt', true);
    if (i === 32) {
      g.save();
      g.translate(-8, 0);
      g.rotate((R(phase * 8) * PI) / 4);
      p(-2, 0, a, 5);
      p(0, -2, a, 1, 5);
      p(0, 0, W);
      g.restore();
    }
    if (i === 9 || i === 40 || i === 42) {
      let b = q;
      ring(i === 42 ? -3 : 0, 1, 14, 3, -3, i === 40 ? a : t, 0.2, 2.9, 3);
      sparkle(14 * C(b), 1 + 3 * S(b) - 3 * C(b), i === 40 ? t : a);
    }
    if (i === 44) {
      let j = F(mod(phase) * 4);
      g.save();
      g.rotate((j * PI) / 2);
      mask('..w/.awa/wwwww/..a', -3, -14 + v, pal, false);
      g.restore();
    }
    if (i === 3 && z > 0) sparkle(-8, -3, a);
    if (i === 1) sparkle(-11, -1 + v, a);
    if ([0, 2, 9, 15, 16, 19, 25, 30, 31, 34, 37, 43, 45, 49].includes(i)) {
      if (v > 0.12) spark(R(4 * z), top + 2, a, v > 0.6 ? 2 : 1);
    }
  }
  function canvas(w, h) {
    const cv = document.createElement('canvas');
    cv.width = w;
    cv.height = h;
    return cv;
  }
  // La miniatura sin halo también se usa en la burbuja, al caer o con la reliquia de oro.
  // Rebobina utiliza también la silueta clásica para sus dos ecos.
  const poses = new Map();
  function sprite(base, d, frame) {
    const core = canvas(28, 26),
      ctx = core.getContext('2d');
    ctx.translate(14, 17);
    paint(ctx, d, frame, 0, base, null);
    poses.set(d.id * 3 + frame, { core, base: d.id === 239 ? base : null });
    if (d.wing) {
      const wing = canvas(28, 26),
        w = wing.getContext('2d');
      w.translate(14, 17);
      paint(w, d, frame, 0, base, null, true);
      return wing;
    }
    return core;
  }

  // Un solo lienzo por diseño activo. El movimiento de los pies y la posición se
  // actualizan en cada fotograma aunque el ciclo decorativo se muestree a 30 Hz.
  const cache = new Map();
  function draw(g, d, x, y, t, frame, still, left) {
    const tick = still ? 0 : F(t * 30);
    let entry = cache.get(d.id);
    if (!entry) {
      const cv = canvas(44, 40);
      entry = { cv, ctx: cv.getContext('2d') };
      cache.set(d.id, entry);
    }
    if (entry.tick !== tick || entry.frame !== frame) {
      const { core, base } = poses.get(d.id * 3 + frame),
        ctx = entry.ctx;
      ctx.clearRect(0, 0, 44, 40);
      ctx.save();
      ctx.translate(22, 20);
      paint(ctx, d, frame, (tick % 120) / 120, base, core);
      ctx.restore();
      entry.tick = tick;
      entry.frame = frame;
    }
    g.save();
    g.translate(x, y - 8);
    if (left) g.scale(-1, 1);
    g.drawImage(entry.cv, -22, -20);
    g.restore();
  }
  return { list, sprite, draw };
})();
