import { at, g, goods, p, repeat, scaled } from './grocery-illustration.mjs'
import { entry, fixtures, smallGoods } from './grocery-scale.mjs'
import { stagePiece } from './grocery-composition.mjs'
import {
  accessory, counter, crate, deliveryCart, flap, freezer, glassDoor, openBox,
  plinth, rail, shelf, standingBoard, stool, streetPart,
} from './grocery-shop.mjs'
import {
  angledCrate, foldedFlap, fruitNet, liner, lowBasket, orangeStand, oranges, packingSlip, pears,
  pickedApples, priceClip, receivingBox, scatteredFruit, sealedCase, sodaBatch,
} from './grocery-merchandise.mjs'

export const width = 2160
export const height = 1800
export const regions = [
  ['street','店面与街沿',44,1013,629,751],
  ['candy','饼干糖果高架',288,473,365,269],
  ['grain','粮油与干货',695,473,361,276],
  ['cold','双门饮料冷柜',1153,470,255,277],
  ['daily','文具与日杂墙',1517,496,399,254],
  ['island','中央促销岛台',825,884,504,271],
  ['counter','收银与打包台',1437,867,516,505],
  ['stock','到货与周转区',700,1265,665,419],
].map(([id,label,x,y,width,height])=>({id,label,bounds:{x,y,width,height}}))

export const pages = [
  ['street','店面与街沿','#a84942','street'], ['candy-a','糖果架 A · 高架与后排','#a65c48','candy'],
  ['candy-b','糖果架 B · 前排与罐盖','#ab6e43','candy'], ['grain','粮油与干货','#927047','grain'],
  ['cold-a','冷柜 A · 柜体与后排','#4b7775','cold'], ['cold-b','冷柜 B · 前排与柜门','#527687','cold'],
  ['daily','文具与挑货顾客','#937652','daily'], ['island','果蔬岛 · 木筐与散果','#967343','island'],
  ['counter-a','收银 A · 柜台与包材','#567b60','counter'], ['counter-b','收银 B · 收银员与台面','#7b6e53','counter'],
  ['stock-a','到货 A · 搬货人物与推车','#986b44','stock'], ['stock-b','到货 B · 开箱与清点','#92604c','stock'],
].map(([id,label,color,region])=>({id,label,color,region,width:660,height:462}))

export const artwork = []
const studioPrefix = 'pieces/'
function add(page,id,name,layer,x,y,w,h,art,requires=[],size='medium',pickAt) {
  artwork.push({
    piece:{ id,name,image:studioPrefix+id+'.png',layer,target:[x,y],width:w,height:h,page,
      anchor:[Math.round(w/2),Math.round(h*.78)],requires,region:pages[page].region,size,
      snapLimit: Math.min(size==='large'?34:21,Math.max(8,Math.round(Math.max(w,h)*.27))),
      tolerance: size==='small'?6:4,
    },
    art,pickAt,
  })
}
function prop(page,id,name,layer,kind,x,y,w,h,i,requires=[],size='medium') {
  add(page,id,name,layer,x,y,w,h,accessory(kind,w,h,i),requires,size)
}
// Coordinates describe a real contact point on the shelf or the counter.
function onSurface(page,id,name,layer,kind,cx,foot,depth,w,h,i,requires=[],size='medium',extent=1) {
  const [width,height] = smallGoods(kind,w,h,depth,extent)
  prop(page,id,name,layer,kind,Math.round(cx-width/2),Math.round(foot-height*.84),width,height,i,requires,size)
}
const front = (id,name,layer,kind,x,y,w,h,i,requires=[],size='medium',pickAt) =>
  add(0,id,name,layer,x,y,w,h,streetPart(kind,w,h,i),requires,size,pickAt)
front('side-shop','街沿切面与橱窗',80,'facade',97,entry.top-54,282,entry.floor-entry.top+71,0,[],'large',[.36,.43])
front('threshold','木门槛',81,'threshold',344,1478,268,59,0,[],'large')
front('store-entry','青漆门框',82,'entry',347,entry.top-27,262,entry.floor-entry.top+31,0,['threshold'],'large',[.46,.09])
front('store-door-left','半开的左扇玻璃门',83,'entry-door',348,entry.top-22,130,entry.floor-entry.top+52,0,['store-entry'],'large',[.3,.81])
front('store-door-right','半开的右扇玻璃门',83,'entry-door',477,entry.top-22,130,entry.floor-entry.top+52,1,['store-entry'],'large',[.74,.82])
front('awning','折纹条纹棚',84,'awning',101,1097,517,120,0,['store-entry','side-shop'],'large')
front('store-sign','杂货铺长灯箱',85,'lightbox',169,1030,380,89,0,[],'large')
front('open-sign','营业时间吊牌',86,'lightbox',544,1307,29,22,1,['store-door-right'],'small')
front('welcome-mat','迎客门垫',83,'mat',347,1522,219,74,0,[],'medium')
front('street-bike','带藤车篮的自行车',82,'bike',55,1535,272,172,0,[],'large',[.53,.65])
front('umbrella-stand','三把伞与搪瓷伞筒',85,'umbrella',77,1443,84,120,3,[],'medium')
front('plant-by-door','门口叶兰陶盆',83,'pot',576,1479,88,108,0,[],'medium')
front('street-planter','街沿香草花盆',83,'pot',160,1483,93,86,2,[],'medium')
front('small-pot','小叶陶盆',84,'pot',269,1490,65,69,0,[],'medium')
prop(0,'street-pointer','折脚导购牌',86,'sign',592,1588,76,79,1)
prop(0,'bike-lock','车锁与铜钥匙',84,'key',143,1627,23,14,4,['street-bike'],'small')
prop(0,'street-poster','橱窗周末告示',86,'slip',236,1324,32,44,2,['side-shop'],'small')
prop(0,'bike-parcel','车篮信件',84,'envelope',246,1593,32,23,3,['street-bike'],'small')
prop(0,'door-bell','门上的铃扣',85,'hook',373,1240,17,22,5,['store-door-left'],'small')
prop(0,'window-hours','门边手写小牌',86,'tag',335,1345,24,32,1,['side-shop'],'small')
prop(0,'umbrella-tag','伞柄上的名牌',86,'tag',115,1475,15,23,3,['umbrella-stand'],'small')
prop(0,'street-receipt','掉在门槛边的纸条',85,'ticket',567,1552,19,12,5,[],'small')

const {candy,grain,cold,daily,till,wrap}=fixtures
const candyRows=[60,116,172,227], grainLevels=[62,118,174,231]
add(1,'candy-shelf','胡桃木四层高架',4,candy.x,candy.y,candy.width,candy.height,shelf(candy.width,candy.height,candyRows),
  [],'large',[.12,.68])
add(3,'grain-shelf','粮油木架',4,grain.x,grain.y,grain.width,grain.height,shelf(grain.width,grain.height,grainLevels,'grain'),
  [],'large',[.12,.68])
add(4,'fridge-shell','双门立式空冷柜',4,cold.x,cold.y,cold.width,cold.height,freezer(cold.width,cold.height),[],'large',[.5,.5])

// Each row uses its own silhouette widths, placement rhythm and separate back/front depths.
function stack(page,prefix,rows,fixture,levels,layer,depends,front=false) {
  for (let k=0;k<rows.length;k++) for (let j=0;j<rows[k].length;j++) {
    const [kind,name,w,h,i,dx=0]=rows[k][j]
    const id=prefix+'-'+(k+1)+'-'+(j+1)
    const distance=fixture===cold?42:(fixture.width-89)/3.6
    const center=fixture.x+(fixture===cold?36:43)+j*distance+(front?22:0)+dx*.12
    const foot=fixture.y+levels[k]-(kind==='hang-bag'?20:front?4:12)
    const extent=(.89+(w+h)%13*.018)*(kind==='milk'&&!front?1.28:1)
    onSurface(page,id,name,layer+k*3,kind,center,foot,fixture.floor,w,h,i,depends(k,j),'medium',extent)
  }
}

const candyBack = [
  [['tin','柑皮脆饼方铁盒',90,88,0],['tin','花纹奶油饼干铁盒',89,85,1],['carton','盐粒饼干纸盒',77,96,3],['tin','燕麦小方罐',83,75,4]],
  [['tin','黑糖方铁盒',89,88,5],['tin','山茶图案饼干盒',86,88,2],['tin','条纹可可饼方铁盒',88,91,6],['tin','松子酥铁盒',87,90,7]],
  [['hang-bag','带挂孔的雾蓝牛奶糖软袋',73,94,7],['carton','草莓夹心饼纸盒',91,86,1],['hang-bag','吊挂的青梅软糖袋',74,89,2],['open-carton','开口的薄荷糖纸盒',96,90,3]],
  [['carton','香葱饼干分享装',85,87,2],['carton','焦糖威化纸盒',85,101,0],['tin','海盐曲奇扁铁盒',92,75,7],['bag','紫苏糖补充袋',84,90,5]],
]
stack(1,'candy-rear',candyBack,candy,candyRows,12,()=>['candy-shelf'])
onSurface(1,'candy-rear-label','方盒价签',36,'price',373,551,candy.floor,45,24,1,['candy-shelf'],'small')
onSurface(1,'candy-shelf-note','甜食补货小卡',38,'ticket',600,525,candy.floor,52,37,5,['candy-shelf'],'small')
const candyFront = [
  [['round','柠檬糖圆罐',68,63,0,-64],['jar','乌梅糖玻璃罐',65,61,1,-74],['bag','奶油糖纸袋',61,61,6,33],['packet','薄荷糖小包',65,53,3,-36]],
  [['round','红色圆饼干罐',70,63,1,33],['round','薄荷糖圆铁盒',62,61,3,30],['open-jar','开盖的散装糖罐',77,68,0,17],['jar','橘子糖玻璃瓶',66,60,1,22]],
  [['hang-bag','挂钩上的杏仁糖分享袋',68,81,4,-30],['jar','莓果硬糖玻璃罐',72,68,5,-66],['packet','果味糖小包',66,51,1,36],['round','圆角太妃糖罐',63,65,0,-44]],
  [['tin','一口方酥铁盒',66,53,4,33],['bag','海盐焦糖软袋',69,68,3,25],['round','层叠曲奇圆罐',73,61,6,40],['packet','花生牛轧糖纸包',55,48,1,30]],
]
stack(2,'candy-front',candyFront,candy,candyRows,39,
  (k,j)=>k===1 ? ['candy-rear-'+(k+1)+'-'+(j+1)] : ['candy-shelf'],true)
onSurface(2,'candy-open-lid','搁在罐边的糖罐盖',53,'lid',522,601,candy.floor,61,38,0,['candy-front-2-3'],'small')
onSurface(2,'candy-scoop','倚在罐口的散装糖铲',54,'scoop',509,589,candy.floor,58,33,4,['candy-open-lid'],'small')
onSurface(2,'candy-sugar-tag','散装糖手写价签',55,'price',503,608,candy.floor,39,22,0,['candy-front-2-3'],'small')

const grainRows = [
  [['paper-fold','折口的粗磨白米纸包',83,93,4],['paper-fold','牛皮纸面粉包',85,93,6],['paper-fold','薄纸封口的燕麦包',78,87,2],['carton','细盐窄纸盒',64,90,0]],
  [['beans','花豆玻璃大罐',80,101,5],['beans','圆粒鹰嘴豆宽罐',81,95,4],['beans','青豌豆高身玻璃罐',76,111,2],['jar','香料玻璃矮罐',74,86,1]],
  [['beans','长粒扁豆玻璃罐',91,105,6],['beans','暗红豆粒玻璃罐',74,86,1],['paper-fold','折边干面纸包',89,92,7],['bottle','深色香菇酱油',71,113,5]],
  [['sack','鼓起的粗麻布白米袋',93,110,4],['sack','扎口带印章的糯米麻袋',92,114,2],['oil-pair','矮铁油罐和圆肩油壶一组',101,89,0],['oil-tin','方身提柄芝麻油罐',79,100,6]],
]
stack(3,'dry',grainRows,grain,grainLevels,12,()=>['grain-shelf'])
onSurface(3,'grain-scale','老式机械秤与秤盘',40,'scale',992,657,grain.floor,122,91,3,['grain-shelf'])
onSurface(3,'grain-cup','细嘴搪瓷量杯',40,'cup',989,545,grain.floor,68,57,7,['grain-shelf'])
onSurface(3,'grain-tie','粮袋的麻绳团',41,'twine',855,715,grain.floor,51,39,4,['grain-shelf'],'small')
onSurface(3,'grain-price','袋装米手写价签',42,'price',738,721,grain.floor,48,24,4,['grain-shelf'],'small')
onSurface(3,'grain-order','干货秤重便笺',42,'slip',1003,587,grain.floor,32,47,0,['grain-shelf'],'small')

const coldRows=[96,137,178,219]
for(const [i,y] of coldRows.entries()) {
  const w=cold.width-29,h=23
  add(4,'fridge-rail-'+(i+1),['第一层冷柜层板','第二层冷柜层板','第三层冷柜层板','下层冷柜层板'][i],7,
    cold.x+15,cold.y+y-19,w,h,at(0,19-y,rail(w,y,'cold')),['fridge-shell'],'large',[.47,.7])
}
const coldBack=[
  [['bottle','深绿茶玻璃瓶',64,82,2],['soda','柚子气泡玻璃瓶',67,82,0],['can','海盐蓝汽水罐',62,79,7],['bottle','乌龙茶玻璃瓶',65,81,4]],
  [['can','红莓苏打罐',68,88,1],['bottle','高肩矿泉水瓶',65,105,3],['soda','梅子泡泡饮料瓶',65,101,5],['milk','燕麦奶方纸盒',71,94,6]],
  [['bottle','桑葚玻璃果汁',64,101,5],['can','姜汁汽水矮罐',72,82,4,19],['soda','青柠长颈苏打',77,98,2,37]],
  [['can','金桔大罐汽水',77,86,0],['bottle','深琥珀冷泡瓶',77,99,1,25],['milk','厚纸鲜奶大盒',74,102,3,43]],
]
stack(4,'fridge-back',coldBack,cold,coldRows,18,
  k=>['fridge-rail-'+(k+1)])
const coldFront=[
  [['milk','草莓牛奶小纸盒',65,68,1,35],['can','雾绿青茶罐',59,58,2,43],['milk','低温鲜奶小纸盒',68,67,7,32],['can','蜜桃苏打圆罐',60,57,0,34]],
  [['milk','米浆小纸盒',65,67,4,26],['soda','前排琥珀弹珠汽水',66,70,6,41],['can','前排薄荷苏打',72,59,3,38],['milk','可可牛奶小盒',61,67,5,34]],
  [['can','前排黑糖汽水罐',73,62,5,40],['milk','麦芽牛奶小盒',66,68,0,44],['can','前排葡萄汽水罐',66,65,5,59]],
  [['milk','椰奶小纸盒',70,74,3,34],['soda','前排矮肚柠檬瓶',78,74,0,50],['milk','芝麻牛奶小盒',68,70,2,61]],
]
stack(5,'fridge-front',coldFront,cold,coldRows,33,k=>['fridge-rail-'+(k+1)],true)
onSurface(5,'fridge-first-label','冷柜牛奶价签',48,'price',1217,583,cold.floor,43,21,1,['fridge-rail-1'],'small')
onSurface(5,'fridge-middle-label','冷柜汽水价签',48,'price',1342,625,cold.floor,46,21,3,['fridge-rail-2'],'small')
onSurface(5,'fridge-last-label','冷柜促销价签',48,'price',1251,706,cold.floor,45,22,7,['fridge-rail-4'],'small')
for (const [i,name] of ['left','right'].entries()) {
  const w=96,h=cold.height-79,x=cold.x+17+(w-4)*i
  const tucked=artwork.map(entry=>entry.piece).filter(piece =>
    piece.id.startsWith('fridge-') && (piece.id.includes('rail') ||
    !piece.id.includes('door') && piece.id!=='fridge-shell' && (piece.target[0]+piece.width/2>=cold.x+112)===Boolean(i)))
  add(5,'fridge-door-'+name,i?'右片微反光柜门':'左片微反光柜门',60,x,cold.y+53,w,h,glassDoor(w,h,Boolean(i)),
    tucked.map(piece=>piece.id),'large',[i?.08:.92,.54])
}

add(6,'peg-wall','文具洞洞板',4,daily.x,daily.y,daily.width,daily.height,standingBoard(daily.width,daily.height),[],'large')
const ledge=daily.width-23
add(6,'stationery-ledge','木边文具搁板',11,daily.x+9,650,ledge,23,at(0,-1,rail(ledge,20,'grain')),['peg-wall'],'large')
const hanging=[
  ['pencils','纸套成束色铅笔',76,110,1],['packet','网袋橡皮与回形针',82,91,3],
  ['tag','票根书签挂包',81,102,5],['tape','吊卡纸胶带',73,90,7],
  ['twine','挂装麻花棉线',58,87,4],
]
for (const [i,[kind,name,w,h,color]] of hanging.entries()) {
  const center=daily.x+43+i*68, hookY=daily.y+57+[0,8,2,11,3][i]
  prop(6,'wall-hook-'+i,'洞板挂钩 '+(i+1),12,'hook',center-6,hookY,12,13,i,['peg-wall'],'small')
  const [width,height]=smallGoods(kind,w,h,daily.floor)
  prop(6,'wall-pack-'+i,name,18,kind,Math.round(center-width/2),hookY+8,width,height,color,['wall-hook-'+i])
}
const stationery = [
  ['book','红封皮作业本',80,88,1],['envelope','牛皮纸信封叠',83,66,4],
  ['book','青枝笔记簿',93,95,2],['pencils','窗边炭笔筒',71,99,5],
  ['tape','蓝布面胶带',67,62,7],['packet','黑白纽扣纸包',89,52,6],
  ['envelope','方形彩色信笺',94,64,3],['book','手缝灰紫账本',95,64,5],
  ['tag','铅笔试色签',52,59,2],
]
for (const [i,[kind,name,w,h,color]] of stationery.entries()) {
  const center=[1581,1647,1711,1773,1842,1600,1700,1810,1846][i]
  onSurface(6,'daily-'+i,name,22,kind,center,i<5?664:i===8?631:710,daily.floor,w,h,color,
    [i<5?'stationery-ledge':'peg-wall'],i===8?'small':'medium')
}

add(7,'island-crate-0','架高的橘子周转箱',7,840,936,192,167,orangeStand(),[],'large',[.31,.35])
add(7,'island-crate-1','倾斜的空苹果木筐',8,976,983,210,151,angledCrate(),[],'large',[.49,.41])
add(7,'island-crate-2','趴低的散卖柳条篮',9,1148,1075,161,77,lowBasket(),[],'large',[.59,.49])
add(7,'offer-0','刚摆满的橘子',19,858,939,156,69,oranges(),['island-crate-0'])
add(7,'offer-1','挑剩的半筐青苹果',20,1010,999,113,64,pickedApples(),['island-crate-1','offer-12'])
add(7,'offer-2','散放的五只梨',20,1168,1084,73,50,pears(),['island-crate-2'])
add(7,'offer-3','滚到木筐边的一只橘子',24,1125,1035,24,25,scatteredFruit('orange'),['island-crate-1'],'small')
add(7,'offer-4','压在筐前的带梗苹果',25,1075,1040,30,31,scatteredFruit('apple'),['island-crate-1'],'small')
prop(7,'offer-5','当季散卖手写立牌',17,'sign',1218,1029,56,65,1,['island-crate-2'])
prop(7,'offer-6','折口敞开的牛皮称重袋',21,'open-carton',1241,1080,46,45,6,['island-crate-2'])
prop(7,'offer-7','一份黄纸包好的果干',22,'packet',1233,1101,29,24,0,['island-crate-2'])
prop(7,'offer-8','叠在篮边的扎口纸包',23,'bag',1263,1100,31,33,7,['island-crate-2'])
prop(7,'offer-9','露在开放格里的果干纸盒',21,'carton',872,1035,42,39,1,['island-crate-0'])
add(7,'offer-10','开放格里的一网备用橘子',22,915,1041,46,40,fruitNet(),['island-crate-0'])
prop(7,'offer-11','低篮侧面的轻编收纳篮',22,'basket',1276,1122,34,28,4,['island-crate-2'],'small')
add(7,'offer-12','折角露出来的牛皮纸衬',15,997,1005,159,54,liner(),['island-crate-1'],'medium',[.70,.61])
add(7,'offer-13','散卖梨手写牌',31,1210,1119,44,31,priceClip('3.8','#d6d8a8'),['island-crate-2'],'small')
add(7,'offer-14','橘子筐沿的手写价牌',31,941,1004,44,31,priceClip('5.0'),['island-crate-0'],'small')
add(7,'offer-15','夹到苹果筐沿的手写价牌',31,1114,1054,44,31,priceClip('4.5'),['island-crate-1'],'small')
prop(7,'offer-16','搁在筐右耳边的小铁夹',27,'scoop',1139,1027,29,20,7,['island-crate-1'],'small')
prop(7,'offer-17','卷起来的散卖补货便签',26,'slip',1245,1112,21,29,1,['island-crate-2'],'small')

add(8,'front-counter','青漆收银柜台',5,till.x,till.y,till.width,till.height,counter(till.width,till.height),[],'large')
add(8,'packing-table','后侧木打包台',6,wrap.x,wrap.y,wrap.width,wrap.height,plinth(wrap.width,wrap.height,4),[],'large')
add(8,'cash-step','收银员脚边矮踏凳',5,1819,1108,76,59,stool(),[],'large')
add(8,'bag-rack','柜侧挂袋支架',8,1792,1246,68,80,scaled(0,0,68,80,
  p('M9 11h77v12H17v67h-8ZM16 24h70v8H16Zm1 57 66-13v9L17 90Z','#74877d','#4c584d',2)+
  repeat(4,j=>p(`M${22+j*16} 28v12q3 9 9 1`,'none','#515649',2.3))),['front-counter'],'large',[.38,.22])
const counterA=[
  ['wrapping','牛皮纸打包卷',105,69,4,'packing-table'],
  ['wrapping','宽条纹包装纸',102,69,1,'packing-table'],
  ['envelope','备用纸袋压叠',102,63,6,'packing-table'],
  ['tape','宽面牛皮纸胶带',62,51,4,'packing-table'],
  ['twine','绕线球与打包棉绳',68,53,3,'packing-table'],
  ['box','待系绳小包裹',85,50,4,'packing-table'],
  ['slip','打包用长清单',36,44,0,'packing-table'],
  ['pen','打包铅笔',54,26,2,'packing-table'],
  ['tag','包裹名签',44,34,6,'packing-table'],
  ['basket','柜侧回收零钱篮',95,69,4,'front-counter'],
  ['bag-handle','牛皮手提袋',70,85,4,'bag-rack'],
  ['tag','纸袋柜侧夹签',39,43,0,'bag-rack'],
  ['envelope','蓝边找零信封',75,46,3,'front-counter'],
  ['bottle','柜台边的白花陶瓶',61,116,2,'front-counter'],
  ['clip','纸卷上的铁夹',39,32,7,'packing-table'],
]
const counterB=[
  ['register','可见金额的老收银机',154,115,3,'front-counter'],
  ['dish','找零搪瓷碟',99,59,6,'front-counter'],
  ['slip','撕下来的长票据',49,64,2,'front-counter'],
  ['tape','柜台边海蓝胶纸座',72,74,7,'front-counter'],
  ['pen','收银员的红笔',72,28,1,'front-counter'],
  ['bag-handle','小号奶油条纹购物袋',77,90,6,'bag-rack'],
  ['bag-handle','柜侧青标提袋',78,83,2,'bag-rack'],
  ['carton','柜上口香糖盒',78,76,3,'front-counter'],
  ['tin','收银台小饼干铁盒',64,68,0,'front-counter'],
  ['price','收银台糖果标价',44,27,1,'front-counter'],
  ['ticket','柜面整理付款小票',58,39,3,'front-counter'],
  ['key','压在柜角的备用钥匙',49,34,4,'front-counter'],
  ['clip','小票夹',49,30,5,'front-counter'],
  ['cup','柜台桌面的搪瓷杯',66,67,2,'front-counter'],
  ['book','开账用的小方本',75,44,5,'front-counter'],
  ['tag','大号袋上留的手写标签',35,38,6,'cash-b-5'],
  ['packet','柜前挂包零嘴',67,66,1,'front-counter'],
  ['tag','零嘴挂包小价签',42,30,4,'cash-b-16'],
  ['ticket','找零碟下的小票角',52,28,7,'cash-b-1'],
]
const checkoutContacts=[
  [[1691,954],[1772,950],[1868,949],[1767,963],[1821,963],[1890,964],[1688,977],[1744,969],
    [1888,976],[1513,1308],[1847,1330],[1830,1282],[1560,1323],[1838,1214],[1709,953]],
  [[1562,1220],[1657,1226],[1692,1232],[1738,1224],[1765,1237],[1819,1324],[1788,1317],[1778,1214],
    [1813,1217],[1775,1223],[1606,1234],[1516,1234],[1726,1237],[1520,1219],[1598,1221],
    [1826,1318],[1704,1301],[1713,1308],[1672,1234]],
]
for (const [j,entries] of [counterA,counterB].entries()) for(const [i,[kind,name,w,h,color,on]] of entries.entries()){
  const id='cash-'+(j?'b':'a')+'-'+i
  const [center,foot]=checkoutContacts[j][i]
  if(kind==='box') add(8,id,name,21,center-23,foot-23,46,27,flap(46,27,color),[on])
  else if(id==='cash-a-13') add(8,id,name,34,center-26,foot-101,56,104,goods(kind,56,104,color),[on],'medium')
  else onSurface(8+j,id,name,20+i,kind,center,foot,on==='packing-table'?wrap.floor:till.floor,w,h,color,[on],
    Math.max(w,h)<63?'small':'medium')
}

add(10,'delivery-cart','送货用绿漆手推车',8,689,1347,215,214,deliveryCart(215,214),[],'large',[.37,.71])
add(10,'delivery-crate','手推车上的板条木箱',12,756,1398,150,93,crate(150,93,4),['delivery-cart'],'large')
add(10,'soda-crate','周转汽水木箱',10,968,1422,177,126,crate(177,126,6),[],'large')
add(10,'stock-pallet','门边周转木托板',5,1034,1525,286,126,plinth(286,126,6),[],'large')
add(10,'loose-crate','门边矮木框',9,1190,1436,147,106,crate(147,106,2),[],'large')
add(10,'cart-case','推车上待卸的封口纸箱',14,758,1310,129,118,sealedCase(),['delivery-crate'],'large')
const stockA=[
  ['bag','卸下的棉线米袋',878,1436,106,118,4,''],
  ['oil','木框旁的备用油壶',1239,1380,56,78,0,'loose-crate'],
  ['strap','推车束箱绳',814,1379,85,50,2,'cart-case'],
  ['slip','夹在手推车上的送货回执',706,1377,52,64,1,'delivery-cart'],
  ['tag','木框上的易碎小挂牌',1022,1490,61,46,0,'soda-crate'],
  ['tape','托板边半卷封箱胶带',1131,1568,68,56,4,'stock-pallet'],
  ['fruit','卸货篮里的青柠',1196,1414,99,75,2,'loose-crate'],
  ['pen','绑车绳标记笔',855,1410,52,33,6,'delivery-crate'],
  ['envelope','周转箱退回信封',891,1554,68,51,7,''],
  ['bag','落在纸箱边的备货面袋',1241,1549,76,93,6,'stock-pallet'],
  ['cup','周转区的旧搪瓷杯',932,1510,54,58,1,''],
  ['tag','木托板编号牌',1208,1604,54,37,4,'stock-pallet'],
  ['strap','未绕好的散绳带',757,1559,112,51,0,''],
  ['packet','从周转箱取出的试货包',984,1544,61,47,3,''],
]
for(const [i,[kind,name,x,y,w,h,color,on]] of stockA.entries())
  prop(10,'stock-a-'+i,name,22+i,kind,x,y,w,h,color,on?[on]:[],Math.max(w,h)<63?'small':'medium')

add(11,'delivery-box','露出箱底的空到货箱',14,906,1387,110,84,receivingBox(),[],'large')
add(11,'delivery-second','留着一侧封条的第二箱',14,1136,1510,152,104,openBox(152,104,6),['stock-pallet'],'large')
const rowGoods=(types,w,h,colors)=>repeat(types.length,j=>
  at(j*w/types.length,0,goods(types[j],Math.ceil(w/types.length)+3,h,colors[j])))
add(11,'delivery-bottles','露出六个瓶口的玻璃汽水',36,916,1385,85,40,sodaBatch(),['delivery-box'],'medium',[.52,.71])
add(11,'delivery-cartons','箱内成排的四盒奶',36,1147,1519,122,64,rowGoods(['milk','milk','milk','milk'],120,64,[4,3,1,2]),
  ['delivery-second'],'medium')
add(11,'delivery-flap','朝前翻下的瓦楞纸箱盖',40,914,1419,96,38,foldedFlap(),['delivery-bottles'],'medium')
add(11,'delivery-fold','半搭纸箱盖',40,1150,1553,123,48,flap(123,48,6),['delivery-cartons'],'medium')
add(11,'delivery-note','压在开箱角上的周末送货单',50,976,1413,31,36,packingSlip(),['delivery-flap'],'small')
prop(11,'delivery-marker','搁在纸箱沿上的粗记号笔',52,'pen',940,1437,32,21,3,['delivery-flap'],'small')
prop(11,'delivery-clip','送货单的一枚铁夹',52,'clip',992,1413,17,13,7,['delivery-note'],'small')
prop(11,'delivery-box-tape','掀起的第二箱胶带',51,'strap',1223,1568,64,40,4,['delivery-fold'],'small')
const stockB=[
  ['tag','六瓶汽水的到货挂牌',1012,1389,47,48,0,'delivery-flap'],
  ['soda','刚拿出的青柠汽水',1187,1334,57,88,2,''],
  ['soda','从木周转箱露出的橘子汽水',1034,1419,57,75,1,'soda-crate'],
  ['can','周转木箱里的汽水圆罐',1081,1421,67,70,7,'soda-crate'],
  ['packet','待验货的软糖小袋',1253,1463,64,52,1,'loose-crate'],
  ['ticket','木箱上的清点贴条',1009,1524,58,31,4,'soda-crate'],
  ['price','箱侧批次纸签',1106,1506,52,28,5,'soda-crate'],
  ['oil','刚下车的提手油壶',899,1335,62,90,4,''],
  ['envelope','折角进货包单',931,1607,72,52,6,''],
  ['twine','散开的束箱绳团',1061,1592,51,54,4,'stock-pallet'],
]
for(const [i,[kind,name,x,y,w,h,color,on]] of stockB.entries())
  prop(11,'stock-b-'+i,name,47+i,kind,x,y,w,h,color,on?[on]:[],Math.max(w,h)<63?'small':'medium')

// The crates, their contents and their flaps move as assemblies. A uniform
// projection keeps the same seams through every intermediate play state.
const stockGroups = [
  { source:[689,1310], target:[748,1357], factor:.74,
    ids:['delivery-cart','delivery-crate','cart-case','stock-a-2','stock-a-3','stock-a-7'] },
  { source:[906,1385], target:[906,1385], factor:.84,
    ids:['delivery-box','delivery-bottles','delivery-flap','delivery-note','delivery-marker','delivery-clip'] },
  { source:[968,1422], target:[947,1456], factor:.55,
    ids:['soda-crate','stock-a-4','stock-b-2','stock-b-3','stock-b-5','stock-b-6'] },
  { source:[1034,1510], target:[1050,1465], factor:.58,
    ids:['stock-pallet','delivery-second','delivery-cartons','delivery-fold','delivery-box-tape','stock-a-5','stock-a-9','stock-a-11','stock-b-9'] },
  { source:[1190,1380], target:[1085,1366], factor:.58,
    ids:['loose-crate','stock-a-1','stock-a-6','stock-b-4'] },
]
function projectStock(entry, x, y, factor) {
  const { piece }=entry
  piece.width=Math.ceil(piece.width*factor)
  piece.height=Math.ceil(piece.height*factor)
  piece.target=[Math.round(x),Math.round(y)]
  piece.anchor=[Math.round(piece.width/2),Math.round(piece.height*.78)]
  piece.snapLimit=Math.min(piece.snapLimit,Math.max(8,Math.round(Math.max(piece.width,piece.height)*.27)))
  entry.art=g(entry.art,`scale(${factor})`)
}
const parts=new Map(artwork.map(entry=>[entry.piece.id,entry]))
for(const {source,target,factor,ids} of stockGroups) for(const id of ids) {
  const entry=parts.get(id)
  const [x,y]=entry.piece.target
  projectStock(entry,target[0]+(x-source[0])*factor,target[1]+(y-source[1])*factor,factor)
}
const looseStock=[
  ['stock-a-0',877,1473,.54],['stock-a-8',941,1522,.48],['stock-a-10',1032,1479,.41],
  ['stock-a-12',792,1508,.58],['stock-a-13',914,1480,.39],['stock-b-0',916,1443,.43],['stock-b-1',1007,1407,.43],
  ['stock-b-7',876,1374,.46],['stock-b-8',1076,1536,.48],
]
for(const [id,x,y,factor] of looseStock) projectStock(parts.get(id),x,y,factor)

artwork.forEach(stagePiece)
