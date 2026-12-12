/* Original Arcade outfits. IDs are permanent across profiles, rooms and catalogue changes.
   Each swatch is fur, shadow, fabric, dark fold, luminous accent and contrasting trim. */
window.PCWorldSkins = (() => {
  const list = [];
  function collection(world, family, rows) {
    for (const [id,name,colors,hat,coat,back,fx,tail] of rows) {
      const [fur,shade,cloth,fold,accent,trim] = colors.split(' ').map(hex => '#'+hex);
      list.push({id,name,world,family,fur,shade,cloth,fold,accent,trim,hat,coat,back,fx,tail,trail:true});
    }
  }

  collection('bosque','Bosque',[
    [101,'Flor de cerezo','fff1df e994ac f6538e 973862 ffd58f ffacce','blossom','kimono','bow','petals','petals'],
    [102,'Ciervo de jade','b7e5c4 589b8a 268468 144045 fce57a 6fffc7','antlers','mantle','leaves','wisps','leaves'],
    [103,'Seta de lunares','fff1cc d49f6f e63b49 9e273f ffffae fff2ea','mushroom','vest','pack','spores','dots'],
    [104,'Centinela del roble','efb777 a66640 648544 324430 bdf753 ffc067','oak','scales','acorn','leaves','leaves'],
    [105,'Farol de medianoche','433857 25203a 186061 0b3138 fdff72 41efad','lantern','cloak','lamp','wisps','stars'],
    [106,'Mariposa de rocío','c9feff 7891dc 3270e9 253081 73fff7 fc8af3','feelers','lace','butterfly','flutter','stars'],
    [107,'Espina venenosa','ad87de 6544a5 592979 32194e acff45 e570ff','thorns','scales','thorn','in','smoke'],
    [108,'Reina de la miel','fff39e efab63 ffb325 633546 fff678 fff9da','bee','stripes','wings','spores','dots'],
    [109,'Búho del ocaso','efc49e ad7b7f 854f63 422b54 ffaa41 ffdb8c','owl','mantle','plumes','leaves','petals'],
    [110,'Loto del estanque','f0ffe6 94d1c2 36b39d 1c6369 ff8bce fff5a6','lotus','kimono','fan','petals','ribbon'],
    [111,'Trébol de la suerte','fffbd4 b3d680 22954b 17584d d6ff67 ffd362','clover','vest','bow','flutter','leaves'],
    [112,'Mora encantada','e6c6ff 9359bf 7746ad 3e255f f591e6 99f688','berries','lace','leaves','spores','stars'],
    [113,'Zorro de otoño','fff2e5 df957a d9472c 892937 ffc13a fffff6','fox','scarf','tails','leaves','ribbon']
  ]);
  collection('fabrica','Fábrica',[
    [114,'Maestro del vapor','ffd3a0 ac765a b86b39 573746 ffda68 8de3e2','top','vest','pipes','steam','smoke'],
    [115,'Chispa de neón','35385e 1b1a3e 4849c7 202354 18fcff f65eff','wave','jacket','coil','sides','beam'],
    [116,'Forja de rubí','ffb998 cd6258 aa273e 5b1d36 ffff94 ff772e','forge','plate','flame','embers','flame'],
    [117,'Aviadora de cobre','fff0c1 b97944 8d543c 502f38 7ff9f4 ffab56','pilot','scarf','pack','steam','ribbon'],
    [118,'Núcleo de plasma','bbedff 5984c3 2b68a9 16315d 80fff3 f5fbff','reactor','circuit','jets','out','beam'],
    [119,'Reloj de latón','ebc276 a56647 cc8825 663e30 ffe98c 67e6b7','clock','jacket','key','clock','stars'],
    [120,'Turbina escarlata','f6f4f3 849ab3 f34043 842840 ffd153 41dfea','speed','plate','jets','sides','flame'],
    [121,'Taller de porcelana','fff4f3 d7a2c5 e75a98 8c3870 fff6b4 74fff0','nuts','lace','key','clock','ribbon'],
    [122,'Voltio rebelde','ffd65a b66f20 f2ac14 423047 9fffff fff583','bolt','stripes','coil','electric','beam'],
    [123,'Mineral de cobalto','bccfff 7282b9 475ec4 29295c 63e9ff 9e97ff','miner','vest','crystals','embers','dots'],
    [124,'Código fantasma','163940 0b2031 106246 162739 54ff9e c2ff72','matrix','circuit','chip','code','beam'],
    [125,'Chimenea de carbón','8b849e 484059 574465 2e263c ff8144 ffda80','stack','stripes','pipes','embers','smoke']
  ]);
  collection('nieve','Nieve',[
    [126,'Duquesa de escarcha','f4ffff 99c5ec 379bd5 25528f 85fbff fffbff','tiara','lace','crystals','snow','stars'],
    [127,'Aurora boreal','435087 272549 267e9b 16436b 66ffc0 fe8dff','aurora','cloak','fan','flutter','ribbon'],
    [128,'Trineo de fresa','ffedd1 e2a195 df364d 922347 fffbea 4ce6cd','stocking','knit','pack','snow','dots'],
    [129,'Reno de las cumbres','f3bf89 b76c58 346e69 203f57 ff5967 ffd674','antlers','knit','bell','snow','stars'],
    [130,'Glaciar de zafiro','8fdaff 4e8cc5 2b5fbe 203986 81faff d5fdff','ice','plate','plumes','out','ice'],
    [131,'Copito de algodón','fffdf3 cec3dd e398be 9c5e93 fffdb5 bcf0ff','fluff','knit','bow','spores','smoke'],
    [132,'Patín veloz','a9eaff 578cc1 1ba999 1a4858 fff866 fe6c4a','ski','scarf','fin','sides','ice'],
    [133,'Pingüino de gala','fafaff a7bbde 313355 171930 ffd562 ff8548','penguin','jacket','fin','snow','ribbon'],
    [134,'Zorro de la taiga','fbfeff afcde3 8b84cd 514989 9df6ff e0dbff','fox','mantle','tails','wisps','ice'],
    [135,'Corazón de granizo','ffcfe9 b767ac c44999 842173 fbfaff ff97cb','heart','lace','wings','out','stars'],
    [136,'Monje del hielo','bfb8f3 646bb3 5a4ba6 302962 c89aff 68f9ff','hood','kimono','crystals','in','ice'],
    [137,'Galleta de invierno','e6a164 aa5f45 9f422c 652f37 fff4de 65efa2','cookie','knit','candy','snow','petals']
  ]);
  collection('luna','Luna',[
    [138,'Horizonte de sucesos','241e40 100e24 452091 180c36 bc79ff 6a54ff','eclipse','cloak','void','blackhole','void'],
    [139,'Jardín de Saturno','ffeaba d89881 dd793c 844360 ffeb84 ffabb3','ring','mantle','star','orbit','stars'],
    [140,'Cosmonauta de cristal','e3fff9 92c4dd 40a6c8 2a4184 6dfffa fffeff','dome','circuit','jets','orbit','beam'],
    [141,'Eclipse de fuego','33223f 180f2c 992d52 401935 ffde68 ff712f','sun','plate','void','blackhole','flame'],
    [142,'Polvo de estrellas','fff1fd dca6d4 a252d8 512e91 fff192 ff94e5','wizard','cloak','star','out','comet'],
    [143,'Marea de Neptuno','a3caff 5b5fb6 3943cf 1b236b 61fcff 648eff','trident','scales','fin','orbit','ribbon'],
    [144,'Luna menguante','ddd9ff 8881cb 564ba1 292857 fff8ac be97ff','crescent','kimono','plumes','wisps','comet'],
    [145,'Cometa esmeralda','a0ffe9 48a4b9 128773 175069 bbff5b 49fff3','meteor','scarf','flame','sides','comet'],
    [146,'Nebulosa carmesí','52204e 240f38 9b1761 4c143b ff558d ffa658','thorns','lace','butterfly','in','void'],
    [147,'Guardián de Marte','ffccb4 c46d62 c04630 6d313f ff9455 feee99','mars','circuit','chip','orbit','dots'],
    [148,'Visitante de Andrómeda','c7ff9c 69aa84 6834a4 3b245f 66ffab e79aff','alien','jacket','wings','flutter','beam'],
    [149,'Vacío absoluto','16172e 090b20 20234c 090919 4ae5ff 307de8','void','scales','void','blackhole','void'],
    [150,'Supernova dorada','fffacc ebc085 f39b25 944831 ffff8d fff7ed','nova','plate','plumes','out','comet']
  ]);

  // Coordinates use the original 16×17 bunny. The extra margin is visual only.
  // c = cloth, d = fold, a = accent, t = trim, w = glint, k = outline.
  const hats = {
    blossom:[1,0,'..tt...tt/.twct.twct/ttccctccct/.ccawaccc..aa/.tcaaac..aatta/..tccctttaaa/..cc.ctdd'],
    antlers:[1,-3,'..t..........t/t.t..a....a..t.t/ttt..a....a..ttt/.tttaa....aattt/..att......tta/...att....tta/....aat..taa/.....at..ta/....tttaatt/......dad'],
    mushroom:[2,-1,'....ccccc/..ccwwwcccc/.cwccwwccwwc/.cccctcccwwc/ccwwccccccccd/ctwwccccddddd/ttccccddddddd/.aaataaataa'],
    oak:[1,0,'..t.....a/.tat...aa..a/.tca..aca.aa/.dccaaccacca/..dccacccd..tt/.tddcttcttttt/..attdddc'],
    lantern:[3,-1,'.....a/....awa/....tat/...ddddd/..caaaatc/..cawaatc/.cccaaaacc/cccctttcccc/...ddddd'],
    feelers:[1,-2,'a..........a/.w...t.....w/..c..t....c/...c.t...c/....c...c/....cttc/..tccaaact/.aatcwacct/..tccaaact'],
    thorns:[0,-2,'..t...........t/..tc.........ct/...tcd.....dct/....cc..a..cc/..t.dc..w..cd.t/...cccccaccccc/....ddtaaatdd/.....ddtatdd/.......da'],
    bee:[3,-3,'.....a/a....w....a/tt...a...tt/.ta.awa.at/.ttcaaactt/..ttccctt/..ttaaatt/..cctttcc/...ddcdd'],
    owl:[2,0,'c..........c/ctt......ttc/ctatcccc.tatc/dcttcccc.ttc.d/dctttcctttcd/.taakatakaat/.tawkatakw.at/..tat.at.at/...d...a'],
    lotus:[1,0,'......t/..t..twt..t/..tt.twtttt/.tattwwttat/.caattattaccc/..ccaaaccc/....ccccc'],
    clover:[2,-1,'.ac.cc/.awtc./.cccc.aa/ccctcccc/accatccc/.ccctcc../..c.cccttt/....dctttttt'],
    berries:[2,0,'...tt..tt/..tattatt/...ttttt/.wcc.wcc/.ccddccd.wcc/..dwccdd.ccd/...ccdttttt/....dd'],
    fox:[2,-1,'c.........c/ctc......ctc/cttc....cttc/cttdccccdttc/cccccwwccccc/.ccwwaawwcc/.tawt..twa/..ct....tc'],
    top:[2,-2,'..ccccccccc/..ccttccdd/..ccccccdd/..ctccacdd/..ccccccdd/..ttttaatt/ccccccwaccccc/.ddddddddddd'],
    wave:[1,0,'..t./..tc...a../..tcc..aa...a/...tcctcaa..aa/....tttttttt/...cdcdddddd/..cactkaaaaata/..cwctkaatttaa/...ac'],
    forge:[2,-2,'......a/...t..at..t/...taaactt/..ttactctc/..cttccccc/.ddddttdddd/.ctctccctctc/cctcccccccctc/...dddaaaddd'],
    pilot:[1,1,'....ccccc/...ctcccccc/..cccttttccc/.tttttddtttt/.twaatddtwaat/.taacttttaact/..ttt....ttt'],
    reactor:[2,-1,'..a......a/..ac....ca/..tc.cc.ct/..tcccccc.t/..cttaattc/.ccdatwadcc/cccdtaatdccc/.ddddttdddd'],
    clock:[2,-2,'...ttt/...twt/..ttttt/.tacc.cat/taccwccat/taccwaaat/tacccccat/.tacc.cat/..ttttttttt/...dddddddd'],
    speed:[0,0,'..ttt/..tccc..ccc/.ttacccccccc/..ttacccccccc/...ttatttttttt/....ddaaaaaaddd/.....ccddddd'],
    nuts:[2,-1,'..t.......a/.tat.....ata/.tdt.....ada/..t.ccccc.a/..ctaaattcc/.ctta.waattcc/.ccctaatcccc/..dddttddd'],
    bolt:[2,-3,'.......a/......aa/.....awa/....awaaa/...aaaaa/..dttaa/..dataccc/.cdaacccctt/.caaattttttt/..a.ddddd'],
    miner:[1,0,'.....tttt/...tccccccct/..tcctcctccct/..ccctaaatccc/.cccctwawtcccc/.tttttaaatttttt/....ddddddd'],
    matrix:[2,1,'..aa..t..a/..ac..t.ca/..acttttca/..dccccccd/.ddddddddddd/.catacaaataca/.dcaacacatccd/..dddddddddd'],
    stack:[2,-2,'..ttt..ttt/..cdc..ctc/..cdc..ctc/..tat..tat/..cdc..cdc/.tttttttttt/.ccccatcccc/cctccccccctc/.ddddaaaddd'],
    tiara:[2,-3,'......t/.....twt/..a..twt..a/t.wa.aat.aw.t/t.aa.cac.aa.t/tttactwtcattt/.ttcctatcctt/..accata.cca/....ddd.dd'],
    aurora:[1,-2,'....a.......t/..taa..a...ta/.tat..aa..ta/.at..aatt.ta/..ttatttata/..ccaaattcc/...ccttccccc/....ddaadd'],
    stocking:[0,-2,'..cccccccc/..cccttccccc/.ccccccttcccc/cc..dcccttccc/ttt..dcccttccc/twt..ttttttttt/ttt.ttwwttwwttt/.....ttttttttt'],
    ice:[1,-2,'.......w/....a..aw..t/.t..at.aw..ta/.ta.attawattac/..caatcwaatac/..cctacaatccc/...ddccaccdd/.....cwtc/......a'],
    fluff:[1,0,'....tt....tt/...twwt..twwt/...ttwt..tttt/..cccttccctcc/.cctccccctcccc/.tttctctctcttt/.twt........twt/..tt........tt'],
    ski:[1,0,'...ctccccc/..tcttccccc/..ctcattttcc/..cccccaaaacc/.ttttttttttttt/.dddddddddddddd/..cawaaaawaaac/..daaaaccaaacd/...dddd.ddddd'],
    penguin:[2,0,'...ccccccc/..ccccccccc/.ccttccccttc/.ctwwtcc.twwtc/..twktcc.twkt/..ttttaatttt/...cccaaccc/....ddadd'],
    heart:[2,-2,'..ttt.ttt/.twwtttttt/.twtttattt/.tttttattt/..tttaatt/...ttatt/..ccttccccc/..cccttttccc/....ddddddd'],
    hood:[2,-2,'....ccc/....ccccc/...ccctccc/...cctttccc/..ccctatcccc/..cccta.tcccc/.cttttttttttc/.ctccdddddcc/..tc/..tc'],
    cookie:[2,-2,'.....aa/..ccawacc/.ccttaaccc/.ctccccctcc/.cccaactccc/.ttcaacccct/.cttctttttc/..attttttaaa'],
    eclipse:[2,-3,'....ttaat/..ttkkkkkat/.ttkkkkkkkat/.tkkkkkkkkka/.ctkkkkkkktc/..cctttttcc/....ccccc/...datttadd/.....dtd'],
    ring:[0,-2,'......ccc/.....cctccc/....ccttccct...a/....ttcccct.aaa/..a.cccctaaa/aaatttaaaacc/a.aaaa.cccd/.a...ddddd'],
    dome:[2,0,'...tttttt/..twttttttt/.twwccccccct/.twcccaacccct/.tccaaaccctct/tcddddddddddct/tcdaawaattaadc/tcdaaattcccddc/.tddccccccddt/..ttddddddtt'],
    sun:[1,-3,'.......t/..a...tat...a/...t.ttatt.t/...tttcccttt/.tttccddd.cttt/..ttcdddddctt/..atcccccccta/...tttaaattt/....dcatacd'],
    wizard:[1,-3,'...ttttt/..ct...cc/...c...ccc/......ctccc/.....cccaccc/....cccatacc/...tttttttttt/..cccccccccctc/ccccctttccccccc/...ddddddddd'],
    trident:[2,-3,'.....a/.t...w...t/.a..awa..a/taa..a..aat/.ac..a..ca/.caaat.aaac/..ccctccc/...ttatttt/...dta.tddd'],
    crescent:[3,-3,'...aaa/..awa/.awa/.aa/.aa.....a/.aaa...aa/..aaaaaa/...cttcttt/..cttcctttc'],
    meteor:[0,-2,'a/.ta.aa/.tta..aa/..ttt..aa/..cttta.aaa/...ccttatawa/....cctttaatc/.....cttttccc/.......ddd'],
    mars:[1,0,'....ccccc/...cttcccccc/..ctcttctccct/..cctcaatccct/.dddddwadddddc/.cccttttttttccc/.tctddaaaaaddd/.tct.dddddddd'],
    alien:[1,-3,'..aa.......aa/.awat.....tawa/..aa.......aa/...c.......c/...c.ccccc.c/...ccccccccc/..ccaaataaacc/..cctttttttcc/...dddaadddd'],
    void:[2,-2,'.a.........a/.ta.......at/..ta.....at/..ttcc.cc.tt/...ccctccc/...cctatcc/..cctak.atcc/..ddctatcdd/.....ctc'],
    nova:[1,-3,'......a/.....awa/..a..awa..a/...attwtta/..aawwwwwaa/.tttwwwwwttt/...attwtta/..tttawa.ttt/..dccaaaccd/...dddad.dd']
  };
  const coats = {
    kimono:[2,10,'..tttcctttt/.cccttattcc/ccdccawaccc/ctttttattt/.ddcccdcd'],
    mantle:[1,10,'...ttttttttt/..ctwtaatct/.cctcctatcc/ctccdccdccd/ttdcddtdd'],
    vest:[3,10,'.ctt..ttc/cctt.aatcc/cdcaatacc/cdtttttcc/ddc...cd'],
    scales:[2,10,'..tctctctct/.tcactctct/cttcttcttcc/dcctcctccd/.ddcddcdd'],
    cloak:[0,10,'.....tttaaat/..cccttcwac/cccdctccta/..ccdtcccd/.cttcttcd/tt...dd'],
    lace:[2,10,'..ttatatatt/.ttcctwtcct/.cccctatccc/ctctctctct/t.w.t.w.t'],
    stripes:[2,10,'..ddccddcc/.ddccddccta/dddccddccta/.ddccddccdd/..ccddccc'],
    scarf:[0,9,'......tttttt/....tcctataat/ttttttcccttt/.cttccctccd/...cccdtdd'],
    jacket:[2,10,'..tccctccct/.cttccatcc/cctcttatcc/cdacccttcc/.dtdddttd'],
    plate:[2,10,'..ttcccttt/.tcccaatcct/ctccawaccct/cddccatccd/.ddtttddd'],
    circuit:[2,10,'..acccaaacc/.cacccttccc/cctaaawactt/cccdctatca/.aaddctcd'],
    knit:[2,10,'..aaaaaaaa/.accctcctca/ctctctctctc/cctcctcctc/.ddaaaaad']
  };
  const backs = {
    bow:[-2,6,'tt...tt/twt.ttt/tctatct/.ttwtt/..tat/.tc.ct/.t...t'],
    leaves:[-2,5,'..a/.ata..a/.atc.aa/..tcatc/..tacc/ttttcc/.atcc/..cc'],
    pack:[-1,8,'.tttt/taaatc/tccttc/dccccd/dttatd/dcctcd/.dddd'],
    acorn:[-2,6,'...t/..tt/.ddddd/dctctcd/dddddd/.attct/.tttct/..tct/...c'],
    lamp:[-2,6,'..tt/.tddt/ttaat.t/.awwa/.awta/.atta/..tt/..a'],
    butterfly:[-2,3,'aa/awaa/atwta/acctca/.tccct/..att/.taact/.tcat/..tt'],
    thorn:[-2,3,'.a/.at../.ct.a/.dcct/...ca/.accc/.ctcc/..dcct'],
    wings:[-2,5,'..t/.twt/twwt/twtt/.tt.at/..tta/..twt/..tt'],
    plumes:[-2,4,'a/tat/ttaa/cttat/..ctat/tatctt/.ctact/..ctct/...ct'],
    fan:[-2,5,'..tt/.tactt/tactact/tactact/.tactc/..tttc/...ata'],
    tails:[-2,5,'t..tt/tc.tct/tcctcc/.cctcc/t.cctc/ttcccc/.tcctc/..cccd/....c'],
    pipes:[-2,3,'.ttt/.dtc/.dtc.ttt/.dtc.dtc/.dtc.dtc/.dtc.dtc/.dtctdtc/.dtccctc/..tcttt'],
    coil:[-2,4,'..aa/.awa/..a/cttcc/.dtc/aaaat/.dtc/ttttt/.ddc'],
    flame:[-2,3,'..t/..ta/..tat/t.tact/tttaat/.taawt/.ctaac/..cct/..dc'],
    jets:[-2,6,'..tt/.tact/.tact/tttttt/dccccd/ttcttt/.ddtd/.aaaa/..tt'],
    key:[-2,4,'.tt.tt/t..t..t/t..t..t/.ttttt/...t/...t/...ttt/..ttat'],
    crystals:[-2,4,'..w/.awa..t/.ata.at/.atcatc/tctcac/.cccat/..caat/..ccc'],
    chip:[-2,6,'.a.a.a/ctttttc/.tccct/atcwatc/.tcact/ctttttc/.a.a.a'],
    fin:[-2,8,'t/tct/ttcc/.tcdc/..tcd/..tcd/..dd'],
    bell:[-2,7,'..tt/.taat/.awat/.aaat/taaaat/..tt'],
    candy:[-2,4,'.tttt/tcctct/t..cct/...tct/..tct/..ctt/..tct/..ctt'],
    void:[-2,6,'..tta/.tkkka/tkkkkka/akkkkkt/.akkkt/..att'],
    star:[-2,4,'...a/..twt/aawwwaa/.twwwt/..awa/..tat/.t...t']
  };

  function dress(base, design, frame) {
    const canvas=document.createElement('canvas');
    canvas.width=24;canvas.height=24;
    const g=canvas.getContext('2d');
    const {cloth:c,fold:d,accent:a,trim:t}=design;
    const palette={c,d,a,t,w:'#fffef2',k:'#1b1530'};
    g.translate(4,7);
    g.drawImage(base,0,0);
    // Muzzle, cheek and a catchlight keep the eyes legible on dark coats.
    g.fillStyle=design.shade;g.fillRect(5,8,2,2);
    g.fillStyle='#fffbec';g.fillRect(13,10,1,1);

    function stamp([left,top,pattern],dy=0) {
      const rows=pattern.split('/');
      for(const outline of [true,false]){
        rows.forEach((row,j)=>{
          for(let i=0;i<row.length;i++){
            const color=palette[row[i]];
            if(!color)continue;
            const x=left+i,y=top+j+dy;
            if(outline){
              g.fillStyle=palette.k;
              g.fillRect(x-1,y,3,1);g.fillRect(x,y-1,1,3);
            }else{
              g.fillStyle=color;g.fillRect(x,y,1,1);
            }
          }
        });
      }
    }
    stamp(coats[design.coat]);
    stamp(backs[design.back],frame===1?-1:0);
    const visor = ['wave','matrix','ski','dome','mars'].includes(design.hat);
    const tall = ['blossom','feelers','oak','lotus','thorns','fox','clover','berries','pilot','nuts','fluff','aurora','heart','eclipse','ring','trident','crescent','alien','void','nova'];
    if(tall.includes(design.hat)){
      for(const x of [6,10]){
        g.fillStyle=palette.k;g.fillRect(x-1,-4,5,9);g.fillRect(x,-5,3,1);
        g.fillStyle=design.fur;g.fillRect(x,-3,3,8);g.fillRect(x+1,-4,1,1);
        g.fillStyle=a;g.fillRect(x+1,-2,1,6);
      }
    }
    stamp(hats[design.hat],visor?0:-2);
    if(!visor){
      g.fillStyle=design.fur;g.fillRect(8,7,6,3);g.fillRect(13,8,2,2);
      g.fillStyle=palette.k;g.fillRect(11,7,2,2);
      g.fillStyle=palette.w;g.fillRect(11,7,1,1);
      if(parseInt(design.fur.slice(1,3),16)<100){g.fillStyle=a;g.fillRect(11,8,2,1)}
      g.fillStyle='#ff8296';g.fillRect(14,9,1,1);g.fillRect(9,9,2,1);
    }
    return canvas;
  }
  // Cosmetics use the shared clock, never the simulation's RNG. All particles have
  // a fixed lifetime and are sampled analytically, including after a dropped frame.
  const tau=Math.PI*2;
  const white='#fffde9', ink='#18132b';
  function dot(g,color,x,y,w=1,h=1) {
    g.fillStyle=color;
    g.fillRect(Math.round(x),Math.round(y),w,h);
  }
  function star(g,x,y,color,size=2) {
    dot(g,color,x-size,y,2*size+1);
    dot(g,color,x,y-size,1,2*size+1);
    dot(g,white,x,y);
  }
  function glint(g,x,y,color) {
    const opacity=g.globalAlpha;
    g.globalAlpha=opacity*.18;
    dot(g,color,x-2,y-1,5,3);dot(g,color,x-1,y-2,3,5);
    g.globalAlpha=opacity;
    dot(g,white,x,y);
  }
  // One small light texture per colour, shared by every bunny and the shop preview.
  const halos=new Map();
  function glow(g,x,y,r,color,brightness) {
    if(!halos.has(color)){
      const light=document.createElement('canvas');
      light.width=light.height=32;
      const ctx=light.getContext('2d'),gradient=ctx.createRadialGradient(16,16,0,16,16,16);
      gradient.addColorStop(0,color);
      gradient.addColorStop(.52,color+'90');
      gradient.addColorStop(1,color+'00');
      ctx.fillStyle=gradient;ctx.fillRect(0,0,32,32);
      halos.set(color,light);
    }
    const alpha=g.globalAlpha;
    g.globalAlpha=alpha*brightness;
    g.drawImage(halos.get(color),Math.round(x)-r,Math.round(y)-r,2*r,2*r);
    g.globalAlpha=alpha;
  }
  function planet(g,x,y,d,ring) {
    glow(g,x,y,6,d.accent,.7);
    dot(g,ink,x-2,y-1,5,3);dot(g,ink,x-1,y-2,3,5);
    dot(g,d.trim,x-1,y-1,3,3);
    dot(g,d.cloth,x-1,y+1,3);
    dot(g,white,x-1,y-1);
    if(ring){
      dot(g,d.accent,x-4,y+1,3);dot(g,d.accent,x-1,y,3);dot(g,d.accent,x+2,y-1,3);
    }
  }

  // The ellipse is split at the horizon so satellites pass behind and in front of the outfit.
  function orbit(g,d,t,front) {
    const hole=d.fx==='blackhole';
    const tilt=d.id%2 ? .27 : -.28;
    if(hole){
      for(let i=0;i<32;i++){
        const angle=i*tau/32+t*.48;
        if((Math.sin(angle)>0)!==front)continue;
        const x=14*Math.cos(angle),y=x*tilt+4*Math.sin(angle);
        g.globalAlpha=.38+.49*Math.abs(Math.sin(angle*2+t));
        dot(g,i%6===0?white:i%2?d.accent:d.trim,x,y,2);
        if(!front)dot(g,d.fold,x,y-1,2);
      }
    }else{
      for(let i=0;i<2;i++){
        const angle=t*(i?1.45:2.1)+Math.PI*i+d.id;
        if((Math.sin(angle)>0)!==front)continue;
        const x=(i?12:15)*Math.cos(angle),y=x*tilt+Math.sin(angle)*(i?8:6);
        if(d.fx==='clock'){
          star(g,x,y,d.accent,2);dot(g,d.fold,x,y);
        }else planet(g,x,y,d,i===0);
      }
    }
  }

  function aura(g,d,x,y,time,front,still=false) {
    const t=(still?0:time)+d.id*.73;
    const orbiting=['orbit','clock','blackhole'].includes(d.fx);
    g.save();
    g.translate(Math.round(x),Math.round(y));
    if(!front){
      glow(g,0,-2,18,d.accent,.57+.2*Math.sin(t*3));
      if(d.fx==='blackhole')glow(g,0,-1,14,ink,1);
    }
    if(orbiting)orbit(g,d,t,front);
    if(front){
      // A soft pulse on a jewel, independent of movement.
      g.globalAlpha=.45+.4*Math.sin(t*3);
      if(d.fx==='blackhole'){
        glow(g,-6,1,6,d.trim,.85);
        star(g,-6,1,d.accent,1);
      }else{
        glow(g,-2,-7,5,d.accent,.7);
        if(d.tail==='stars'||d.tail==='comet')star(g,-2,-7,d.accent,2);
        else glint(g,-2,-7,d.accent);
      }
      g.restore();
      return;
    }
    const count=d.fx==='blackhole'?9:orbiting?3:6;
    for(let i=0;i<count;i++){
      const side=i%2?1:-1,phase=(t*(.56+.09*(i%3))+i*.381966)%1;
      const wave=Math.sin(t*2.7+i*2),fade=Math.sin(phase*Math.PI);
      const color=i%3?d.accent:d.trim;
      let px=side*(11+2*wave),py=7-phase*18;
      g.globalAlpha=.25+.7*fade;
      switch(d.fx){
        case 'blackhole': case 'in': case 'out': {
          const u=d.fx==='out'?phase:1-phase;
          const radius=5+u*13,angle=i*2.4+u*3+t;
          px=radius*Math.cos(angle);py=.82*radius*Math.sin(angle);
          if(d.fx==='blackhole')dot(g,d.trim,px+1,py,1,2);
          break;
        }
        case 'steam':
          px=-8+2*wave-5*phase;py=-4-12*phase;
          g.globalAlpha=fade*.48;
          dot(g,white,px,py,2+Math.floor(phase*3),2);continue;
        case 'petals': case 'leaves': case 'snow':
          py=-15+phase*23;
          if(d.fx==='snow'){star(g,px,py,color,i%2?0:1);continue}
          dot(g,color,px,py,2);
          dot(g,d.fx==='leaves'?d.cloth:d.trim,px+(wave>0?1:0),py+1);continue;
        case 'flutter':
          px=13*Math.cos(i*2+t*1.6);py=7*wave-5;
          dot(g,color,px-1,py,1,2);dot(g,d.trim,px+1,py-Math.round(wave));continue;
        case 'sides': case 'electric':
          px=side*(9+8*phase);py=3*Math.sin(i*9)+wave;
          dot(g,color,px,py,d.fx==='sides'?3:2);
          if(d.fx==='electric')dot(g,white,px+2,py+side,2);continue;
        case 'code':
          dot(g,color,px,-14+phase*20,1,2);dot(g,d.cloth,px,-17+phase*20);continue;
        case 'embers':
          dot(g,phase<.5?d.trim:color,px,py,1,phase<.5?2:1);continue;
        case 'wisps': case 'spores':
          glint(g,px,py,color);continue;
      }
      if(i%3===0)star(g,px,py,color,1);
      else dot(g,color,px,py);
    }
    g.restore();
  }

  function trailPoint(g,d,x,y,u,index) {
    const wave=Math.sin(index*1.7),color=index%2?d.accent:d.trim;
    g.globalAlpha=.83*(1-u);
    switch(d.tail){
      case 'comet': case 'stars':
        if(index%3===0){
          glow(g,x,y+wave*3,5,color,.75);
          star(g,x,y+wave*3,color,u<.55?2:1);
        }
        else dot(g,color,x,y+wave*4);
        if(d.tail==='comet')dot(g,d.trim,x-2,y,5);break;
      case 'ribbon': case 'beam':
        dot(g,color,x-2,y+wave*2,5);
        dot(g,d.cloth,x-2,y+(d.tail==='beam'?3:wave*2+1),5);break;
      case 'leaves': case 'petals':
        dot(g,color,x,y+u*8,2);dot(g,d.cloth,x+Math.sign(wave),y+u*8+1);break;
      case 'flame':
        dot(g,d.trim,x,y-4*u,3,2);dot(g,d.accent,x,y-4*u-1,1,2);break;
      case 'ice':
        star(g,x,y+wave*3,color,index%3?1:2);break;
      case 'void':
        dot(g,ink,x-1,y+wave*3,3,2);dot(g,color,x,y+wave*3);break;
      case 'smoke':
        g.globalAlpha*=.48;dot(g,color,x,y-7*u,3,2);break;
      default:glint(g,x,y+wave*3,color);
    }
  }
  return {list,dress,aura,trailPoint};
})();
