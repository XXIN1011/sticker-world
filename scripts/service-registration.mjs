import { Resvg } from '@resvg/resvg-js'
import sharp from 'sharp'

// The clear card in the poster is only 251px wide. Trace its architectural
// planes in poster coordinates. Sample the empty illustration for materials
// without distorting the straight lines of the orthographic drawing.
export async function emptyCard(file, W, H) {
  const pattern = async (name,x,y,w,h,rw,rh) => {
    const data=await sharp(file).extract({left:x,top:y,width:w,height:h}).png().toBuffer()
    return `<pattern id="${name}" patternUnits="userSpaceOnUse" width="${rw}" height="${rh}"><image width="${rw}" height="${rh}" preserveAspectRatio="none" href="data:image/png;base64,${data.toString('base64')}"/></pattern>`
  }
  const textures=await Promise.all([
    pattern('wall',1310,180,25,55,65,82),pattern('ice',344,40,60,39,54,31),
    pattern('stone',246,787,14,12,112,55),pattern('road',358,380,30,15,58,23),
    
  ])
  const defs=textures.join('')+`
    <pattern id="tile" x="5" y="5" width="53" height="26.5" patternUnits="userSpaceOnUse">
      <rect width="53" height="26.5" fill="#fffdf4"/><path d="M0 13.25 26.5 0 53 13.25 26.5 26.5Z" stroke="#ad9980" stroke-width=".65" fill="#ffedae"/>
    </pattern>
    <pattern id="paper" width="28" height="14" patternUnits="userSpaceOnUse">
      <rect width="28" height="14" fill="#f0f5f8"/><path d="M0 7 14 0 28 7 14 14Z" stroke="#a1adba" stroke-width=".53" fill="#e9f1f6"/>
    </pattern>
    <pattern id="mint" width="34" height="17" patternUnits="userSpaceOnUse">
      <rect width="34" height="17" fill="#e0f1f1"/><path d="M0 8.5 17 0 34 8.5 17 17Z" stroke="#97b8be" stroke-width=".58" fill="#daeff1"/>
    </pattern>
    <pattern id="oak" width="66" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(26.565)">
      <rect width="66" height="12" fill="#f3ead9"/><path d="M0 0H66M0 6H66M16 0V6M49 6V12" stroke="#9c8d7b" stroke-width=".7"/><path d="M0 1H66M0 7H66" stroke="white" stroke-width=".65"/>
    </pattern>
    <pattern id="walk" width="66" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(-26.565)">
      <rect width="66" height="12" fill="#f3ead9"/><path d="M0 0H66M0 6H66M16 0V6M49 6V12" stroke="#9c8d7b" stroke-width=".7"/>
    </pattern>
    <pattern id="pave" width="70" height="35" patternUnits="userSpaceOnUse" patternTransform="rotate(-26.565)">
      <rect width="70" height="35" fill="url(#stone)"/><path d="M0 0H70M0 17H70M14 0V17M50 17V35" stroke="#7f9192" stroke-width=".9"/>
    </pattern>`
  const paths=[]
  const path=(d,fill,stroke='#596876',sw=1,more='')=>paths.push(`<path d="M${d}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" ${more}/>`)
  const floor=(name,d)=>path(d+'Z','url(#'+name+')')
  const flat=(c,d)=>path(d+'Z',c)
  function wall(x,y,u,h,color='#bed5f0',sign=1) {
    const v=u*.5*sign
    const poly=(dy,t)=>x+' '+(y+dy)+'l'+u+' '+v+'v'+t+'l-'+u+' '+(-v)
    flat(color,poly(0,h))
    flat('#94aec7',poly(h-8,8))
    flat('#f5fbff',poly(h-8,2))
    flat('#819bb2',x+' '+y+'l-6 -3v'+h+'l6 3')
    flat('#e4eef9',x+' '+y+'l-6 -3 '+u+' '+v+' 6 3')
  }
  const shade=(d)=>path(d+'Z','#455b72','none',0,'opacity=".11"')
  const line=(d,c='#ffffff',w=1,more='')=>path(d,'none',c,w,more)
  floor('pave','-5 -10H1610V1130H-5')
  // Lower service lane, pedestrian deck and the two parallel curbs
  flat('#97a5aa','-5 534L1200 1137H-5')
  floor('pave','-5 553L1160 1135H-5')
  // Service lane and its inset gutter
  line('222 743l799 399.5','#63797d',12)
  line('222 741l799 399.5','#ccd1c8',7)
  line('222 748l799 399.5','#596b70',1)
  for(let i=0;i<6;i++){
    const x=296+i*121,y=792+i*60.5
    flat('#5b6d71',x+' '+y+'l22 11 9 -4.5 -22 -11')
    for(let n=0;n<5;n++)line((x+3+n*3.8)+' '+(y+1+n*1.9)+'l7 -3.5','#abbab8',1.6)
  }
  line('187 836l572 286','#faf6dc',3,'stroke-dasharray="29 23" opacity=".82"')
  line('232 944l360 180','#eee5b0',2)
  line('232 950l342 171','#eee5b0',2)
  flat('#626f75','-5 400L1210 1000V1194L-5 587')
  floor('oak','-5 375L1260 1007V1210L-5 577.5')
  line('180 663l877 438.5','#dbc7a3',4)
  line('180 659l877 438.5','#fff6df',2)
  floor('road','-5 505L1055 -25H1460L-5 744')
  line('0 637.5L1050 112.5','#fffdeb',5,'stroke-dasharray="34 27"')
  line('20 717L870 292','#fdf9ee',2)
  line('20 539L965 66.5','#ffe6a7',2)
  flat('#758694','-5 423L900 -29H1140L-5 545')
  floor('walk','-5 -10H1090L-5 537.5')
  floor('tile','-5 -10H560L470 214 156 371 -5 300')
  for(let i=0;i<6;i++) {
    const x=592+i*14,y=250+i*7
    path(x+' '+y+'l35 -17.5 8 4 -35 17.5z','#f3f5eb','none',0,'opacity=".84"')
  }
  // Bank and coffee shop
  wall(157,66,330,111,'#e0edf3',-1)
  wall(368,-36,107,172,'#d4e3ee')
  wall(470,15,48,162,'#abc6e5',-1)
  flat('#d7e7f2','145 -6H370L141 108')
  flat('#e7eff4','-5 -5H200L-5 97')
  wall(-6,93,157,235,'#fff8e5',-1)
  wall(145,-10,12,356,'#cddff1')
  flat('#fefdfa','0 337L144 265V341L0 413')
  line('1 342l140 -70','#d0a972',3)
  shade('154 347l311 -155 12 5 -310 157')
  floor('tile','513 -10H820L513 144')
  wall(513,-23,187,90,'#d9e4ec',-1)
  flat('#ecf1ed','513 67L659 -6H830L513 152')
  for(let i=0;i<8;i++)line((519+i*25)+' '+(67-i*12.5)+'v80','#bdc9c2',.8)
  line('513 151l323 -161.5','#b0906a',3)
  // Station lobby and front terrace
  flat('#758b9d','276 602L874 303 1510 608 1020 974')
  floor('tile','292 591L886 294 1605 621V1123H1356')
  line('301 590l640 320','#cba873',4)
  line('309 590l639 319.5','#fffdf3',2)
  line('297 591l436 -218','#c9a34f',3)
  // A raised curb follows the edge without crossing the shop entrances.
  for(const [x,t] of [[0,138],[264,460],[510,788]]) {
    const y=455-x*.5
    const w=t-x
    flat('#adb7b8',x+' '+y+'l'+w+' -'+w/2+'v12l-'+w+' '+w/2)
    flat('#eeeade',x+' '+y+'l'+w+' -'+w/2+' -6 -3 -'+w+' '+w/2)
    line(x+' '+(y+6)+'l'+w+' -'+w/2,'#697d8a',.8)
  }
  // Upper offices. A change of tile and a skirting strip mark each bay.
  floor('paper','627 339L1330 -13H1605V645L1285 659')
  floor('paper','797 139L1088 -11H1605V530L1360 610 627 340 752 277V164')
  floor('mint','752 221L1043 76 1250 180 959 325')
  floor('oak','1288 129L1570 -12H1602V261L1532 296 1288 174')
  floor('mint','805 358L1015 253 1474 482 1264 587')
  wall(826,87,219,64,'#e1eaf3',-1)
  floor('paper','826 151L1052 38 1052 121 860 217 826 200')
  wall(1062,21,158,84,'#fff9ef',-1)
  wall(1294,31,133,95,'#f9f3eb',-1)
  wall(1432,21,155,77,'#fbf9ef',-1)
  wall(750,188,105,46,'#e7f1f9',-1)
  wall(710,281,120,72,'#eff6fc',1)
  wall(980,246,147,51,'#ecf5fd',-1)
  wall(1231,268,75,49,'#eff6fc',-1)
  wall(1491,260,126,85,'#e8eff9',-1)
  wall(843,348,99,62,'#e6eff8',-1)

  // The award wall, side corridor and interview room
  wall(808,403,82,118,'#f9f7ee')
  wall(890,444,424,118,'#b5cef2')
  wall(1314,656,230,118,'#bcd1f0',-1)
  wall(1544,541,70,118,'#c0d8f4')
  shade('808 521l506 253 -15 8 -506 -253')
  floor('tile','1315 775L1545 660 1608 692V1130H1450L1286 1048')
  wall(1250,822,72,104,'#b6cff4',-1)
  wall(1250,822,54,103,'#d3e6f8')
  floor('mint','966 931L1115 856 1390 994 1599 889 1605 1126H1330')
  floor('mint','981 951L1127 878 1261 945 1452 1119 1221 1127 1065 1049')
  wall(976,850,89,105,'#d8eaf5',-1)
  flat('#91acbd','978 955l349 175h-33L978 972')
  floor('mint','982 956L1170 862 1440 997 1360 1127H1324')
  // Full-width landing connects the ID studio to the exit.
  floor('mint','1065 933L1180 876 1351 961 1468 903 1610 974V1130H1326L981 958')
  floor('tile','1345 962L1487 891 1608 951V1130H1540L1315 1017')
  line('981 961L1320 1130.5','#4c7283',2)
  line('1322 1016l181 90.5','#6792a1',1.6)
  // Roof and facade of the building in the foreground
  flat('#f9f8ee','-5 700L209 741V1015L-5 1122')
  flat('#d1e5f4','-5 798L209 691V797L-5 904')
  flat('#7aa1c7','198 739l11 -6v282l-11 6')
  flat('#b17d67','-5 553L219 665V729L-5 841')
  flat('#c6c8c1','-4 542L239 663V710L-4 831')
  flat('#c28b76','-4 819L224 705V684L239 690V716L-4 837')
  line('0 816L225 704','#f5d4aa',4)
  line('2 918L197 820','#6c8eab',4)
  line('2 926L197 828','#6c8eab',2)
  flat('#ba8266','-5 541L239 663V679L-5 557')
  flat('#e7c5a1','-5 535L245 660L239 663L-5 541')
  line('4 910L198 813','#f8f3e3',3)
  // Painted crossing support, pedestrian route and safety hatching.
  for(let k=0;k<5;k++) {
    const x=86+k*16,y=511+k*8
    path(x+' '+y+'l68 -34 9 4.5 -68 34z','#f5f3e8','none',0,'opacity=".87"')
  }
  // Trim the open front with an accessible inset at the security gate.
  flat('#acb9b8','279 584L973 931V951L279 604')
  flat('#f8edda','279 584L285 581L977 927 973 931')
  line('281 594L974 940.5','#778992',.95)
  // Room fittings aligned with the back wall.
  for(let k=0;k<5;k++){
    const x=891+84*k,y=450+42*k
    line(x+' '+y+'v111','#a2bfdd',.65)
    line((x+1)+' '+y+'v111','#c5dbf4',.8)
  }
  // Return walls join the partitions behind the two gates.
  flat('#e6eef3','1302 846L1389 889V918L1302 875')
  line('1302 847l87 43','#708799',3)
  line('1360 986l121 60.5','#99b5bd',1)
  // Architectural details are built into the empty card.
  function panel(x,y,w,h,tilt,colour,copy,size=10){
    paths.push(`<g transform="translate(${x} ${y}) skewY(${tilt})"><rect x="0" y="0" width="${w}" height="${h}" rx="1.7" fill="${colour}" stroke="#50616d" stroke-width=".8"/><text x="${w/2}" y="${h*.5+size*.35}" text-anchor="middle" font-weight="bold" font-family="Microsoft YaHei" font-size="${size}" fill="#fffefa">${copy}</text></g>`)
  }
  panel(165,116,50,15,-26.565,'#56758d','营业厅')
  panel(696,42,78,18,-26.565,'#ae7750','ICE CREAM',10)
  panel(825,126,64,15,-26.565,'#53758d','指挥中心',10)
  panel(1054,214,48,13,-26.565,'#54708c','研判室',9)
  panel(816,415,55,14,26.565,'#527b97','接待室',9)

  
  panel(982,860,64,16,-26.565,'#537995','证件照',10)
  // A run of windows behind the archive desks

  // Waiting room and transaction lane markers
  path('473 638l124 -62 40 20 -124 62z','#d1e0d8','#94aeb2',1,'opacity=".61"')
  line('523 667l125 -62','#999064',1.5,'stroke-dasharray="5 4"')
  line('587 731l-18 -9','#d2a054',4)
  for(const [x,y] of [[605,663],[641,645],[678,627],[838,770],[861,758]]){
    line(x+' '+y+'l12 -6m-10 0h10v6','#b09c6b',1.8)
  }
  // Pavement by the maintenance hoist. The utility trench is cordoned off.
  flat('#e8d8c2','-4 1113L197 1013 218 1024 3 1132H-4')
  line('0 1118L207 1014.5','#e0e7dc',4)
  for(const [x,y] of [[327,885],[448,930],[484,899],[371,845]]){
    flat('#636365',x+' '+y+'l12 -6 13 6 -12 6')
    flat('#e8a05c',(x+5)+' '+y+'l6 -22h3l6 22 -8 3')
    line((x+8)+' '+(y-9)+'l10 0','#fff',3)
  }
  line('384 831l110 55','#534d46',3.5)
  line('384 831l110 55','#ffcd5d',3.8,'stroke-dasharray="7 5"')
  // Perimeter and loading bay
  line('1478 465l65 -32 51 26','#b3a063',1.4,'stroke-dasharray="5 3"')
  line('1323 771l179 -89 95 47','#977941',2)
  line('1316 793l196 -98','#b19768',2,'stroke-dasharray="6 4"')
  const svg=`<svg width="${W}" height="${H}" viewBox="0 0 1600 1120" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink"><defs>${defs.replaceAll(' href=',' xlink:href=')}</defs><g stroke-linejoin="round">${paths.join('')}</g></svg>`
  return sharp(new Resvg(svg).render().asPng()).removeAlpha().raw().toBuffer()
}
