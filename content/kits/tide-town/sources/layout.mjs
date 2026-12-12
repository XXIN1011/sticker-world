import fs from 'node:fs'
const input=JSON.parse(fs.readFileSync('sources/list.json')),pieces=[],regions=[],pages=[]
const labels=['灯塔岬','云上来信','出海','归港','鱼市早集','码头小摊','柠檬广场','海风咖啡','西堤','东堤','挖蛤蜊','潮汐石阶','拾海星']
for(let p of input){
let [x,y]=p.target.map(v=>v*2);x+=p.width;y+=2*p.height
let r=y<440?(x<360&&y<255?0:y<150?1:x<810?2:3):y<659?(x<325?4:x<707?5:x<1060?6:7):y<760?(x<735?8:9):x<565?10:x<1020?11:12
if(p.id==='bay-8-4'){r=5;p.layer=511;p.requires=['bay-2-5']}
if(/^bay-7-1[1-4]$/.test(p.id))p.requires=['bay-7-6']
p.regionId='cove-'+r
}
for(let [i,label] of labels.entries()){
let id='cove-'+i,group=input.filter(p=>p.regionId===id).sort((a,b)=>a.layer-b.layer)
let x=Math.max(0,Math.min(...group.map(p=>p.target[0]))-24),y=Math.max(0,Math.min(...group.map(p=>p.target[1]))-26)
let width=Math.min(768,Math.max(...group.map(p=>p.target[0]+p.width))+24)-x,height=Math.min(512,Math.max(...group.map(p=>p.target[1]+p.height))+26)-y
regions.push({id,label,x,y,width,height})
let count=Math.ceil(group.length/12)
console.log(label,group.length,count)
for(let k=0;k<count;k++){
let pageId=id+'-'+k,chunk=group.slice(Math.round(k*group.length/count),Math.round((k+1)*group.length/count)),cols=chunk.length>9?4:3,rows=Math.ceil(chunk.length/cols),cw=392/cols,ch=272/rows
pages.push({id:pageId,label:label+(count>1?' · '+(k+1):''),regionId:id})
chunk.forEach((p,j)=>{
let row=Math.floor(j/cols),last=Math.min(cols,chunk.length-row*cols)
let scale=Math.min((cw-14)/p.width,(ch-14)/p.height)
pieces.push({...p,pageId,sheet:[200+(j%cols-(last-1)/2)*cw,4+(row+.5)*ch,+scale.toFixed(3)]})
})
}}
fs.writeFileSync('layout.json',JSON.stringify({width:768,height:512,boardScale:2,regions,pages,pieces},null,2))
fs.writeFileSync('kit.json',JSON.stringify({schemaVersion:1,id:'tide-town',version:1,status:process.argv[2]||'draft',name:'潮汐小镇',title:['潮汐小镇'],subtitle:'海风吹过的早市',description:'给岬角安上灯塔，等渔船靠岸。趁着退潮，去找举着海星的小姑娘吧。',coverAlt:'红白灯塔下，渔船驶向鱼市，咖啡馆前的沙滩上有人正在拾贝。',finishTitle:'退潮时的小镇，贴好啦！',inspect:true,navigation:true,panorama:'小镇全景',restart:true,sheetMode:'groups',format:'wide',maxZoom:9,referenceZoom:6,paperColor:'#FFF9EB',order:60},null,2))

