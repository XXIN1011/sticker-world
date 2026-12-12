// Native isometric furniture, architecture and small paper goods.
// Coordinates are local to the object. The room layout never supplies colour.
import { Resvg } from '@resvg/resvg-js'

const ink='#33404a',paper='#fffdf3',snow='#f7fbf9',glass='#b9dce7',sky='#90b2d7',lead='#566576'
const gold='#ebad56',oak='#c79561',pine='#558073',rust='#be5742',mint='#bee0d1'
const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
const tag=(fill,sw=1.45,stroke=ink)=>` fill="${fill}" stroke="${stroke}" stroke-width="${sw}"`
const path=(d,...args)=>`<path d="M${d}" ${tag(...args)}/>`
const line=(d,sw=1.35,color=ink)=>path(d,'none',sw,color)
const box=(x,y,w,h,fill,r=0,sw=1.35,stroke=ink)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" ${tag(fill,sw,stroke)}/>`
const oval=(x,y,rx,ry,...args)=>`<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}"${tag(...args)}/>`
const group=(tr,s)=>`<g transform="${tr}">${s}</g>`
const at=(x,y,s,content)=>group(`translate(${x} ${y}) scale(${s})`,content)
const flip=s=>group('translate(120 0) scale(-1 1)',s)
const label=(x,y,text,size,color=ink)=>`<text x="${x}" y="${y}" fill="${color}" stroke="none" font-family="Microsoft YaHei,Arial,sans-serif" font-weight="700" font-size="${size}" text-anchor="middle">${text}</text>`
const star=(x,y,r,color)=>path(repeat(10,i=>{
  const rad=Math.PI*i/5, d=i%2?r*.47:r
  return ' '+(x+d*Math.sin(rad))+' '+(y-d*Math.cos(rad))
})+'Z',color,1)
const wood=['#efe1bf','#f9dfaf','#e6d0a2','#f8e8cb']
const hues=[sky,oak,pine,'#957a9b','#d68b65','#6e8ebb','#89b5b6']
function sprig(x,y,r,seed){
  return group('translate('+x+' '+y+')',repeat(14,i=>{
    const t=(i+seed)*2.4
    const k=r*(.55+i%3*.18)
    return group('rotate('+i*37+')',oval(k*Math.sin(t),k*Math.cos(t),r*.68,r*.38,['#849853','#abc66b','#6f8b46','#8eb566','#b8c679'][(seed+i)%5],.8,'#50603e'))
  }))
}
function desk(n,dir){
  const front=/台|柜/.test(n),col=/控制|安检|值|登记|办公/.test(n)?'#abc0cb':oak
  const under=front?
  path('6 28L81 58V98L6 69Z',col)+path('81 58L114 33V74L81 98Z','#8d877a')+
  line('10 41L78 68M10 63L78 90M48 55V78',1.5)+line('10 43L78 70',1.4,paper):
  repeat(4,i=>box([7,40,75,107][i],[29,14,53,33][i],5,44,lead,1))+
  path('11 34L76 59V83L11 57Z',col)+line('18 47L68 66',1,'#876850')
  const top=path('2 23L80 55 118 31V40L80 65 2 32Z',oak)+path('2 23L40 2 118 31 80 55Z',/会议|安检|办公/.test(n)?'#e0e9eb':'#f5dfb8')+
    line('5 23L80 53 114 31',1.7,paper)+line('80 55V65M4 27L77 57',1.2)+
    path('37 12L52 17 36 27 21 22Z',snow,1)+line('30 20L42 24M35 17L47 21',.9,'#788796')+
    path('84 31l13 5 -10 7 -14 -5Z',mint,1)+line('75 34l14 -8',2.2,lead)
  return dir?flip(under+top):under+top
}

function cabinet(n,seed,dir){
  const file=/货架|书柜|档案柜/.test(n)
  const side=/茶水|饮水|柜/.test(n)
  const col=side?'#e0d1b9':'#c49d6f'
  let art=path('4 16L30 2 116 27 90 41Z',paper)+path('90 41L116 27V85L90 99Z','#a38b76')+
    path('4 16L90 41V99L4 74Z',col)
  const face=file?repeat(3,row=>at(0,18*row,1,
    box(3,2,80,16,'#796452')+repeat(8,i=>{
      const h=11+((i+seed+row)%5)
      return box(5+i*9.5,17-h,8,h,wood[(i+row+seed)%4],.4,.85)+line((7+i*9.5)+' 10h4',1.3,hues[i%7])
    })+line('3 18H83',1,paper)
  )):repeat(6,i=>at(3+40*(i%2),3+17*(i/2|0),1,
    box(0,0,38,16,wood[(seed+i)%4],1,1)+box(12,3,13,3,paper,.4,.7)+line('15 10h8',2,lead)))
  art+=group('matrix(1 .29 0 1 4 16)',face)
  return dir?flip(art):art
}
function bench(n,dir){
  let seat=path('4 44L80 80 116 57V66L80 91 4 54Z',lead)+
    repeat(3,i=>path((4+i*11)+' '+(44-i*6)+'l11 -6 76 34 -11 8Z',/候/.test(n)?sky:'#edc483',1.2))
  seat=path('9 50V70L15 74V53ZM77 80V98H84V81ZM109 59V78L114 75V58Z',lead)+
    path('35 2L115 36V61L35 27Z',/候/.test(n)?glass:'#efd09d')+line('36 13L112 46M36 21L112 55',1.3)+seat+
    line('4 50V30L34 12M80 85V67L115 46',5,lead)+line('4 50V30L34 12M80 85V67L115 46',2,glass)
  return dir?flip(seat):seat
}
function panel(n,seed,dir){
  const door=/门$|隔断|挡板|背景|玻璃窗|外卖窗口|隔窗|窗框|营业窗口/.test(n)
  const pane=/玻璃|窗|隔板|玻璃门|观察/.test(n)
  const isPaper=/通知|指南|单页|表|函|告示|单据/.test(n)
  let content=box(0,0,108,69,door?'#e6f2fa':wood[seed%4],2,2)+box(4,4,100,61,pane?'#b7dbe8':paper,1)
  if(door||pane){
    if(pane){
      content+=path('7 49L43 6H61L13 62H7ZM24 62L70 6H77L29 62Z','#eef9fb',0)
      content+=line('77 6V63M80 6V63',1.3,lead)+line('83 6V63',2.4,snow)
      if(/营业|咨询/.test(n))content+=box(38,48,28,16,paper,7)+oval(52,29,8,8,lead)+repeat(4,i=>line('48 '+(26+i*2)+'h8',1,paper))
    }else{
      content+=box(6,5,96,58,/蓝|门|背景/.test(n)?'#a8d1e6':'#dae1db',2)
      if(/门/.test(n))content+=box(29,10,46,22,snow)+box(34,12,36,18,sky)+box(82,35,10,8,lead,2)+oval(90,39,6,2,paper)
    }
  }else if(/招牌|标语|牌子|标牌|指示牌|价目卡|公告|灯箱|告示|牌$|公示栏/.test(n)&&!isPaper){
    const msg={'银行招牌':'Bank','服务标语':'有事找警察','禁烟标牌':'禁止吸烟','出口指示牌':'出 口 →','棕色招牌':'Coffee','库房标牌':'档案室','冰淇淋牌':'ICE CREAM','梯下标牌':'小心慢行','楼顶大牌':'CITY','价目卡':'MENU'}[n]||['i','OPEN','INFO','↓','24h'][seed%5]
    const stripe=/棕色|禁烟/.test(n)?rust:/招牌|街角/.test(n)?'#356396':pine
    content+=box(5,5,98,59,/标语/.test(n)?'#e1dfd6':paper,1,0)+box(5,54,98,7,gold,0,0)+line('6 50H103',2,stripe)+
      group('scale(1 1.5)',label(54,27,msg,Math.min(26,93/msg.length),stripe))
  }else if(/相框|奖状|荣誉|相册|画报|海报|招贴|装饰|相片|图案|广告/.test(n)){
    content+=box(8,9,92,50,glass)+oval(74,22,9,9,'#ffe3a2',0)+path('9 49L31 19 54 41 71 31 99 53V58H9Z',pine,1)+path('10 47Q46 27 98 51V58H10Z','#a3c58d',1)+box(19,54,68,7,paper,1,1)+line('27 57H71',1)
  }else{
    content+=box(9,9,90,8,hues[seed%7],1,0)+box(12,23,24,22,seed%2?gold:sky)+repeat(6,i=>line('43 '+(23+i*5)+'h'+(52-(seed*5+i*9)%23),1.6,lead))+
      line('12 50H34M12 55H29M12 60H69',1.5,lead)+oval(88,55,6,6,'none',1.4,rust)
  }
  const result=path('4 4L112 29 116 26V94L111 98 4 72Z',lead)+group('matrix(1 .23 0 1 3 3)',content)
  if(/银行招牌|服务标语/.test(n)){
    return group(n==='银行招牌'?'matrix(1 -.5 0 .54 5 60)':'matrix(1 .55 0 .48 5 3)',content)
  }
  if(dir) return group('matrix(1 -.23 0 1 5 28)',content)+line('4 31V97L114 72',2.6,lead)
  return result
}

function pack(n,seed){
  const front=/箱|包|纸盒/.test(n)?'#dda45c':hues[seed%7]
  return path('5 23L45 2 115 27 72 50Z','#ffdf9f')+path('5 23L72 50V97L5 70Z',front)+
    path('72 50L115 27V74L72 97Z','#b3834e')+path('24 13L32 9 101 34 100 50 91 55 90 40Z','#f7cc7c',1)+line('38 37L81 15M75 53L113 33',1.2,'#805838')+
    path('13 39L39 50V67L13 57Z',paper,1)+line('16 44L36 52M16 48L28 53M16 52L32 58',1.35,lead)+line('51 78V64M60 81V67M47 68L51 63 55 71M56 71L60 66 64 74',2)
}

function monitor(n,seed,dir) {
  const laptop=/笔记本/.test(n)
  const shell=seed%4===1?'#8599a6':'#424f5c'
  const base=laptop?path('21 64L101 86 74 98 2 76Z',paper)+line('13 74L75 91M20 70L82 87',3,lead):
    path('30 85L52 73 86 82 60 97Z',lead)+path('52 52L69 58 65 83 48 81Z','#8899a1')
  let screen=path('12 3L111 24V83L102 88 10 64Z',shell,2)+line('16 5L105 26V83',1.5,snow)
  if(/后盖|朝外/.test(n))screen+=oval(59,43,7,6,glass)+repeat(4,i=>line('19 '+(40+i*4)+'l20 4',1.5,ink))
  else screen+=group('matrix(1 .22 0 1 15 9)',
    box(0,0,84,47,glass,1)+box(1,1,82,6,lead,0,0)+box(4,9,18,35,snow,0,0)+repeat(5,i=>line('7 '+(13+6*i)+'h11',1.6,sky))+
    box(26,9,55,21,snow,1,.7)+line('28 25L39 18 52 23 62 13 76 17',2,pine)+repeat(3,i=>line('27 '+(34+i*4)+'h'+(47-i*5),1.2,lead))+oval(80,51,1.5,1.5,mint,0))
  return dir?flip(base+screen):base+screen
}
function papers(n,seed) {
  const color=/蓝/.test(n)?sky:/紫/.test(n)?'#a18cc6':/粉/.test(n)?'#d697a6':hues[seed%7]
  if(/书册|柜内|书架|褐色|下层|后排资料|旧档案/.test(n))
    return group('matrix(1 .22 0 1 4 9)',repeat(7,i=>{
      const y=(seed+i*7)%12
      return group('translate('+i*15+' '+y+')',path('1 0L6 -7H19L14 0Z',paper)+box(0,0,14,62-y,seed%3===0?wood[i%4]:hues[(i+seed)%7],1)+box(2,7,9,21,paper,0,1)+line('5 11V23M9 11V20',1,lead)+oval(7,44-y,2.4,2.4,ink))
    }))
  const stack=/堆|摞|卷宗|册|文件|资料|书本|档案|本子|杂志/.test(n)?3:1
  const note=/线索|照片/.test(n)
  const body=repeat(stack,i=>group('translate(0 '+((stack-1-i)*12+13)+') rotate('+((seed+i)%5-2)*2+' 60 20)',
    path('5 25L51 1 114 21V32L68 59 5 38Z',i===stack-1?color:hues[(i+seed)%7])+
    path('69 49L112 24V30L69 55Z',paper)+path('5 25L51 1 114 21 68 48Z',i===stack-1&&stack===1?paper:color)+
    line('11 27L68 46M8 32L61 51',1.2,snow)))
  return note?group('rotate('+((seed%7)-3)*3+' 60 50)',box(17,9,86,85,paper)+box(22,14,76,58,glass)+
    oval(60,36,13,15,'#f7d5b5')+path('44 39Q39 13 63 18Q82 18 76 40L63 28Z',lead)+path('27 70Q35 40 60 54Q86 43 94 70Z',color)+
    line('28 80H91M29 85H66',1,ink)+oval(60,9,6,6,rust)):
    body+group('matrix(1 .34 -1 .55 52 18)',box(0,0,43,31,paper,0,.8)+line('4 5H37M4 11H26M4 16H34M4 22H39',1.5,lead)+box(30,20,8,7,rust,1,.4))
}

function barrier(n,dir) {
  if(/栏杆|伸缩/.test(n)) return repeat(4,i=>at(6+i*32,3+i*8,.75,
    oval(10,83,12,5,lead)+box(7,9,6,73,gold,3)+oval(10,10,7,6,oak)))+
    repeat(3,i=>path((14+i*32)+' '+(18+i*8)+'q15 20 32 8v7q-17 12 -32 -8Z',rust))
  const s=path('11 74V20Q11 -3 48 6L86 19Q109 26 109 48V93H86V46Q86 39 77 36L42 24Q32 21 32 30V74Z','#f7cb66',2.7)+
    line('16 55V23Q15 4 45 12L82 23Q103 29 103 49V79',3.8,'#fff2ae')+
    repeat(2,i=>group('translate('+i*76+' '+i*19+')',oval(22,75,17,6,lead)+path('10 48Q21 53 33 48V74Q21 80 10 74Z',lead)+line('14 53V73',3,sky)))
  return dir?flip(s):s
}

function steps(id){
  const s=repeat(4,i=>{
    const x=2+i*3,y=3+i*8
    return path(x+' '+y+'l104 59 3 6 -104 -59Z',i%2?'#f2edde':'#e3e5e0')+
      path((x+3)+' '+(y+6)+'l104 59v6L'+(x+3)+' '+(y+12)+'Z','#acb8bb',.8)
  })
  return group('scale(1 .88)',id.startsWith('terrace')?s:flip(s))
}

function windowUnit(n){
  return path('5 14L34 2 115 26V80L87 96 5 73Z','#d4dfe1')+path('5 14L87 37V96L5 73Z','#f4f4ee')+
  line('88 37L115 26M96 42V81M102 39V77M108 35V74',1.5)+box(13,28,16,9,sky)+
  group('translate(55 57) skewY(15)',oval(0,0,25,25,lead)+repeat(8,i=>group('rotate('+i*45+')',path('0 0Q-15 -17 -4 -22L4 -19Z',glass,1)))+oval(0,0,5,5,paper)+
  repeat(8,i=>line((-18+i*5)+' -16V16',1,ink)))
}

function wheel(){
  return group('rotate(-20 60 50)',oval(58,51,45,44,'#283440',3)+oval(68,50,36,43,'#404e57',2)+oval(69,50,26,33,'#b2c3cb',2)+
    repeat(6,i=>group('rotate('+i*60+' 69 50)',path('66 24H73L75 37 65 38Z',lead,1)))+oval(69,50,9,11,paper,2))
}
function vehicle(id) {
  const parts={
    'road-2':path('14 23Q27 38 99 3L94 56Q78 79 48 94L20 87Z','#405a78',4,gold)+star(57,48,29,'#ffdc78'),
    'road-3':path('4 64L22 40 90 3 116 32 9 96Z','#8ac0d477',2.7)+line('57 20L77 62',6,'#334355')+line('34 43L61 63M29 49L45 60M79 20L92 30',3,snow),
    'road-4':path('4 67L37 7 116 50 94 95Z','#b8daed44',2.7)+line('30 46L65 35M36 54L77 39M69 69L97 55',3.2,'#effaffaf')+line('8 64L48 77M54 79L94 92',3,ink),
    'road-5':path('5 29L33 5 115 56 95 96 7 49Z',lead,3)+path('9 27L29 12 96 51 79 79Z',paper,3)+path('86 85L102 57 114 61 99 89Z',gold)+line('20 29L79 60',8,snow),
    'road-6':path('3 23L33 6 117 73 88 95Z',lead,3)+path('6 14L33 3 76 38 51 54Z','#e85a45')+path('51 54L76 38 115 69 88 88Z','#4f9ad5')+line('16 14L85 72',4,snow),
    'road-13':path('8 22L40 4 58 39 83 5 113 22 98 91 24 97Z','#f5b636',3)+line('28 17L38 88M90 15L83 88M21 67H97',7,paper)
  }
  return parts[id]
}

function bottle(n){
  const cooler=/饮水机/.test(n), cup=/茶杯|水杯|咖啡杯|白瓷杯/.test(n)
  const body=cup?path('75 36Q117 14 108 60Q104 79 73 76Z',paper,3)+path('20 25H89L82 85Q58 99 29 85Z',paper,2)+
    oval(54,26,35,14,'#fdfaf4',2)+oval(54,28,29,10,'#97582b')+star(53,62,13,gold):
    box(22,16,76,76,/热水|保温/.test(n)?gold:'#a4d4e6',13,2)+oval(60,17,33,9,glass)+box(39,4,42,11,lead,3)+
    line('32 28V73',6,snow)+line('25 36Q60 43 95 36M25 68Q60 75 95 68',2,sky)+box(28,41,64,24,snow,5)+path('28 55Q49 40 63 56T92 55V63H28Z',sky,0)
  return cooler?group('translate(9 0) scale(.86 .53)',body)+path('13 42H110V93L23 98 13 92Z',paper)+box(30,52,63,32,lead)+box(37,51,17,11,rust)+box(68,51,17,11,sky):body
}
function fixture({id,name:n,index:seed}) {
  const dir=/^(shop|booth|plan|file|cell|pantry|hall|crossing|walk|photo)-/.test(id)
  // Stair treads share the deck's 1:2 axonometric axes. Their nosings
  // rise from the terrace to the stripe along the lobby landing.
  if(id==='repair-17')return line('4 3Q94 8 94 98',7,ink)+line('4 3Q94 8 94 98',2,'#c4d1d2')
  if(id==='terrace-17')return repeat(5,i=>{
    const x=20-i*4,y=1+i*6.5
    return path(x+' '+y+'l99 65 -4 2.5 -99 -65Z',i%2?'#e3e3d8':'#f5f2e7',.65)+
      path((x-4)+' '+(y+2.5)+'l99 65v4l-99 -65Z','#b9c4c3',.65)+
      line((x-3)+' '+(y+2.9)+'l98 64.35',1,paper)
  })
  if(id==='cell-7'||id==='cell-1'||id==='cell-13'){
    const gate=id==='cell-7', narrow=id==='cell-13'
    const k=gate?.39:narrow?.21:.326
    const H=98-115*k
    const bars=box(1,0,115,H, '#c4dbeb55',1,2.2)+
      repeat(narrow?6:13,i=>line((7+i*(narrow?20:8.5))+' 1v'+(H-2),narrow?5:2.5,ink)+line((7.5+i*(narrow?20:8.5))+' 1v'+(H-2),narrow?2:1,'#b6c9db'))+
      box(1,5,115,3,lead,0,1)+box(1,H-6,115,3,lead,0,1)+
      (!narrow?box(75,H*.45,30,9,'#7895ad',1,1)+label(90,H*.45+7,gate?'II':'I',7,snow):'')
    const frame=group('matrix(1 '+k+' 0 1 1 1)',bars)
    return gate?flip(frame):frame
  }
  if(id==='ladder-1'||id==='pantry-4'||id==='archive-1'||id==='photo-15'||id==='pantry-1'){
    const right=id==='ladder-1'
    const tr=right?'matrix(1 .31 0 1 2 1)':'matrix(1 -.29 0 1 2 36)'
    return group(tr,box(0,0,115,62,'#cedee9',.6,1.5)+box(5,2,104,60,'#77a1bc',.6,1)+
      box(8,3,99,59,'#afcddd',.6,.7)+box(22,10,71,24,'#516879',.6,1)+box(26,12,63,20,'#a9c3cf',.8,.5)+
      path('28 29L59 12H68L37 32H28ZM51 32L82 12H86L56 32Z','#dbebec',0)+
      box(84,37,10,7,lead,.8,.6)+line('88 40H69',2,paper)+box(10,57,94,4,'#95b3c5',0,.5))
  }
  if(id==='photo-1'){
    return group('matrix(1 -.35 0 1 2 42)',box(2,1,111,55,'#96c8e7',1,1)+
      line('2 0H113',3,lead)+line('4 2H111',1,paper)+box(0,53,115,3,'#c1dce9',0,1))
  }
  if(id==='service-1'){
    return group('matrix(1 .63 0 .65 1 1)',box(0,0,117,37,lead,2,1)+box(1,1,114,34,'#416588',1,.7)+label(58,25,'综合服务窗口',15,snow))
  }

  if(id.startsWith('road-')){ const part=vehicle(id); if(part)return part }
  if(/轮$/.test(n))return wheel()
  if(/信号灯柱|立柱|矮柱/.test(n)) return path('14 4H85L107 7V94L83 98H14Z',glass,2)+
    path('83 5L108 7V94L83 98Z',lead)+box(14,65,68,29,sky)+box(16,32,66,5,paper)+line('24 6V92',6,snow)
  if(n==='玻璃电话亭')return path('6 20L62 4 114 21V79L56 96 6 80Z','#cee6ed',2)+
    path('16 28L49 38V91L16 80Z','#e4f0f1')+line('6 20L56 36 114 21M56 36V96',3)+line('62 41L106 29V78L64 89Z',3,snow)
  if(n==='亭顶')return path('4 40L63 5 117 39V57L57 96 4 57Z',glass,2)+path('4 40L57 77 117 39 63 5Z',snow)+path('25 40L63 18 95 40 57 62Z',sky)
  if(n==='传声器')return oval(54,89,37,7,lead)+line('52 86C88 56 25 64 42 26',8)+oval(47,19,23,15,lead)+line('34 13L52 9',3,paper)
  if(n==='自助机')return path('5 17L37 3 115 25V83L86 98 5 77Z',lead)+path('5 17L87 40V98L5 77Z',snow)+path('6 17L37 3 115 25 87 40Z',glass)+
    path('5 39L87 60V71L5 51Z',sky)+line('29 52L60 60',4)+line('31 54L56 61',1,paper)+label(47,77,'ATM',13)
  if(n==='信号灯')return box(28,4,64,92,lead,18,3)+repeat(3,i=>oval(59,21+i*29,18,12,[rust,gold,pine][i],2)+line('43 '+(18+i*29)+'q16 -13 32 0',3,paper))
  if(/路锥|锥$/.test(n))return path('4 77L53 61 116 76 65 97Z',lead,3)+path('23 75L53 6Q60 0 66 6L96 75Q60 92 23 75Z',gold,2.5)+path('37 46Q58 56 82 46L89 61Q61 74 31 60Z',snow)+line('57 12L35 70',3,'#ffe6a0')
  if(/事故牌/.test(n))return path('36 4L86 18 117 91 71 75Z',oak)+path('35 5L87 19 62 96 3 82Z','#ffd97b',2)+label(43,66,n.endsWith('一')?'1':'2',40)
  if(n==='路障横杆') return group('matrix(1 .62 0 1 3 2)',box(0,0,114,23,paper,1)+repeat(8,i=>path((i*14)+' 22l6 -21h6l-6 21Z',i%2?rust:gold,.5)))
  if(n==='路障支座')return box(17,78,83,16,lead,4)+box(37,5,45,74,gold,5)+box(38,37,43,15,ink,1)
  if(n==='散落的橙子')return repeat(3,i=>oval(21+38*i,39+i%2*24,15,24,'#efa140',2)+line((17+38*i)+' '+(21+i%2*24)+'l6 -12',4,pine))
  if(n==='橙色水渍')return path('5 45Q7 18 43 27T85 15Q120 25 107 40T90 75Q66 97 55 86T21 78Q1 68 5 45Z','#ed9559',1.4,oak)+line('18 40Q27 34 32 36',3,paper)
  if(n==='公交站台')return box(8,13,104,79,glass,3)+box(17,27,86,57,paper)+box(3,5,114,12,lead,3)+label(60,50,'BUS',18)+line('30 60H91M30 70H70',4,sky)
  if(/台阶$|路沿|路缘|阶梯/.test(n))return steps(id)
  if(/路栏|扶栏|护栏|栏杆|伸缩带/.test(n))return barrier(n,dir)
  if(/隔栏|铁门|栅栏/.test(n)){
    const bars=box(1,2,118,73,'none',3,4)+repeat(13,i=>line((6+i*9)+' 3v71',3.5,ink)+line((6+i*9)+' 3v71',1.25,'#acbdd3'))+box(2,17,116,4,lead)+box(46,37,28,11,'#b5c7ce')
    const g=group('matrix(.93 .19 0 1 4 1)',bars)
    return id==='cell-7'?flip(g):g
  }
  if(/花箱|绿篱|草堆|灌木|窗台绿植|墙边花盆/.test(n)){
    const flower=/长条|绿篱|窗台|花盆/.test(n)
    const g=flower?path('6 27L87 52 115 39V79L87 97 6 69Z','#d6ac78')+repeat(8,i=>line((10+i*10)+' '+(30+i*3)+'v39',1,oak))+line('87 52V97',2):''
    return g+repeat(6,i=>sprig(17+i*17,(flower?19:34)+i*5,flower?11:14,i+seed))
  }
  if(/工作平台|升降底座|矮墙|门框横梁|奖杯架|奖状架|白板支脚/.test(n)){
    const g=path('3 17L28 5 117 65V80L92 95 3 32Z',oak)+path('3 17L28 5 117 65 92 80Z',wood[seed%4])+line('92 80V95',2)
    return dir?flip(g):g
  }
  if(/座|靠背|长椅|候诊椅|长凳/.test(n))return /靠背/.test(n)?path('8 6L107 31 114 94 16 71Z',glass,3)+line('15 11L103 35',4,snow):bench(n,dir)
  if(/空调/.test(n))return windowUnit(n)
  if(/纸箱|橙箱|包裹|箱子|方箱|箱一|箱二|纸盒|外送箱|封箱|工具盒|打开的箱|整理箱|封口箱|大箱|资料盒/.test(n))return pack(n,seed)
  if(n==='壁橱')return box(3,5,112,90,oak,2,2)+[8,62].map(x=>box(x,10,48,79,paper,2)+box(x+4,16,40,57,glass)+oval(x+24,80,4,4,lead)).join('')
  if(n==='营业窗口') return group('matrix(1 -.39 0 .83 4 46)',box(0,0,111,64,'#c5e6f568',2,2)+line('4 59L38 5M16 57L50 5M85 6V61',2,snow)+oval(59,31,6,7,lead)+box(41,53,37,11,paper,3))
  if(n==='银行招牌') return group('matrix(.98 -.43 0 .99 3 52)',box(0,0,115,44,lead,1,1)+box(3,2,109,39,snow,1,.8)+box(4,36,107,3,gold,0,0)+label(56,31,'Bank',31,'#356396'))
  if(n==='墙上公告') return papers(n,seed)
  if(/柜台隔板/.test(n))return panel('玻璃窗',seed,dir)
  if(/桌|台$|茶几/.test(n)&&!/屏|灯|电脑|盒|话机|书本|抽屉|角|便签|绿植|置物/.test(n))return desk(n,dir)
  if(/柜|货架|抽屉/.test(n))return cabinet(n,seed,dir)
  if(/键盘/.test(n))return group('matrix(1 .31 -.64 .88 41 4)',box(0,0,77,65,lead,4)+repeat(40,i=>box(4+i%10*7,6+12*(i/10|0),6,10,glass,1,.6))+box(17,55,43,6,paper))
  if(/电脑|显示器|屏|面板/.test(n))return monitor(n,seed,dir)
  if(/电话$/.test(n))return box(14,30,90,64,lead,10)+box(26,49,67,36,paper,2)+repeat(12,i=>box(34+i%4*14,53+10*(i/4|0),11,8,sky,1))+path('6 36Q2 2 60 4T114 40L92 48 80 29H38L26 49Z',ink)
  if(/机$|设备/.test(n))return path('4 21L36 7 113 29V75L85 94 4 71Z','#b6c2c9')+path('4 21L85 43V94L4 71Z',paper)+box(25,4,57,29,snow)+line('14 47L75 65',10,lead)+path('17 46L65 60 59 78 12 62Z',snow)
  if(/杯|饮水|水瓶|水桶|饮用水|矿泉水/.test(n))return bottle(n)
  if(/图筒|纸筒|笔筒/.test(n))return repeat(5,i=>group('rotate('+(i*12-25)+' 61 76)',box(55,6+i*3,10,60,seed%2?paper:hues[i],2)))+path('29 42L90 40 81 93H36Z',oak)+line('33 48H85',3,gold)
  if(/盘|鸟食碗|茶具/.test(n))return oval(60,62,53,30,snow,2)+oval(60,57,44,22,sky)+repeat(6,i=>oval(30+i*12,46+i%2*14,11,14,wood[i%4]))
  if(/袋子|纸袋|背包/.test(n))return path('14 24H97L110 86 30 98 10 87Z','#d6af79',2)+path('21 26L31 97 10 87Z',oak)+line('40 35Q36 -23 74 35',5,lead)+label(59,73,'✦',32,paper)
  if(/杂物|废纸桶/.test(n))return box(22,22,76,65,glass,9,2)+repeat(7,i=>oval(22+i*11,25+i%2*9,11,12,hues[i]))+repeat(7,i=>line((27+i*11)+' 39v44',2))
  if(/蓝色书堆|转印|照片夹|线索|照片墙|文件|卷宗|杂志|资料|书册|画册|册子|薄册|蓝皮|合同|档案|报纸|便签|本子|纸张|登记簿|报告书|记事本|表格$|表单|咨询表|材料|书本|图纸|出纸托/.test(n))return papers(n,seed)
  if(/锦旗/.test(n))return path('12 8L108 21V91L58 79 12 85Z',rust,2)+line('18 17V78L58 73 101 84V26ZM5 5L116 20',4,'#f3c665')+star(60,35,13,gold)+label(59,63,['敬业','高效','热心','为民'][seed%4],17,paper)
  if(/小星星/.test(n))return star(60,50,47,gold)
  if(/徽章/.test(n))return path('12 12Q43 17 60 3Q79 16 108 12L103 60Q87 84 60 98Q27 85 17 59Z','#42669d',4,gold)+star(60,41,27,'#ffe292')+line('28 59Q62 99 92 59',5,gold)
  if(/地毯|地贴|地垫|石砖|井盖/.test(n))return path('3 47L48 3 116 52 68 97Z',/黄/.test(n)?gold:lead,2)+line('12 47L49 10 109 52 68 90Z',2,paper)+repeat(5,i=>line((31+i*10)+' '+(34+i*7)+'l20 14',2,snow))
  if(n==='圆井口')return oval(60,50,55,44,lead,3)+oval(60,50,43,35,'#252d32',2)+line('15 52Q47 102 108 59',2,glass)
  if(/线缆|虎尾/.test(n))return line('5 5Q36 60 69 45T95 97',10)+line('5 5Q36 60 69 45T95 97',5,glass)
  if(/卷线柱/.test(n))return box(40,15,41,82,glass,3)+oval(60,25,42,22,lead)+oval(60,25,26,13,sky)
  if(/图钉/.test(n))return line('71 43L25 93',6)+oval(63,42,34,24,rust)+oval(78,24,26,19,'#ef7667')+line('69 15H82',3,snow)
  if(n==='玻璃裂痕')return path('8 4L48 26 78 3 74 24 115 39 85 49 110 89 71 72 62 96 45 69 11 78 23 54 3 34 32 31Z','#d9f1fa',2)+line('10 5L58 42 105 87M75 10L56 43 10 75',3,snow)
  if(n==='侧面木梯')return group('matrix(.8 0 -.17 .94 18 3)',box(9,1,9,97,oak)+box(101,1,9,97,oak)+repeat(8,i=>box(15,5+i*11,87,4,gold)))
  if(n==='移动白板')return box(3,5,114,89,paper,4,4)+box(8,10,104,77,snow)+line('18 52L52 32 96 73M11 85H50',2,rust)
  if(n==='遮雨檐')return group('matrix(.9 -.33 0 .65 5 39)',repeat(8,i=>box(i*15,0,15,88,i%2?snow:gold,4,.9)))
  return panel(n,seed,dir)
}
export function vectorArt(item,w,h) {
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="-3 -3 126 106" preserveAspectRatio="none"><g stroke-linejoin="round" stroke-linecap="round">${fixture(item)}</g></svg>`
  return new Resvg(svg,{font:{loadSystemFonts:svg.includes('<text') && process.platform!=='win32',fontFiles:svg.includes('<text') && process.platform==='win32'?['C:/Windows/Fonts/msyhbd.ttc','C:/Windows/Fonts/arialbd.ttf']:[],defaultFontFamily:'Microsoft YaHei'}}).render().asPng()
}
