import {atlas} from './atlas.mjs'
import fs from 'node:fs'
import sharp from 'sharp'
let lines=fs.readFileSync('sources/plan.txt','utf8').trim().split(/\r?\n/),pieces=[],layers=[]
for(let n=1;n<=lines.length/2;n++){
let names=lines[n*2-2].split(' '),coords=lines[n*2-1].split(/\s+/).map(Number)
let {big,w,h,labels,data,list}=await atlas(({2:12,5:15})[n]||n)
big.sort((a,b)=>a.y-b.y)
for(let pred of n===3?[o=>o.x>1120&&o.y>590&&o.y<820]:n===11?[o=>o.x>1100&&o.y>550&&o.y<800,o=>o.x>720&&o.x<1080&&o.y>300&&o.y<540]:[]){
let [a,c]=big.filter(pred);big.splice(big.indexOf(c),1)
for(let p=0;p<labels.length;p++)if(labels[p]===c.id)labels[p]=a.id
a.l=Math.min(a.l,c.l);a.t=Math.min(a.t,c.t);a.r=Math.max(a.r,c.r);a.b=Math.max(a.b,c.b);a.x=(a.l+a.r)/2
}
let cols=[1,2,11].includes(n)?4:5
for(let i=0;i<big.length;i+=cols)big.splice(i,cols,...big.slice(i,i+cols).sort((a,b)=>a.x-b.x))
if(names.length!=big.length||coords.length!=names.length*3)throw Error(n+' '+names.length+' '+big.length+' '+coords.length)
for(let [j,o] of big.entries()){
let [cx,foot,size]=coords.slice(j*3,j*3+3),id='bay-'+n+'-'+(j+1),name=names[j]
if(['bay-11-3','bay-10-19','bay-3-3','bay-11-16'].includes(id)){if(fs.existsSync('stickers/'+id+'.png'))fs.unlinkSync('stickers/'+id+'.png');continue}
let W=o.r-o.l+1,H=o.b-o.t+1,density=Math.max(2,Math.min(32,Math.round(Math.max(W,H)*2/size)))
let width=Math.ceil((W+8)/density),height=Math.ceil((H+8)/density),a=width*density,b=height*density
let raw=Buffer.alloc(a*b*4)
for(let y=Math.max(0,o.t-3);y<=Math.min(h-1,o.b+3);y++)for(let x=Math.max(0,o.l-3);x<=Math.min(w-1,o.r+3);x++){
let p=x+y*w,k=labels[p],dst=(x-o.l+4+(y-o.t+4)*a)*4
if(k===o.id||(!k&&data[p*4+3]>6&&[1,-1,w,-w,w-1,w+1,1-w,-1-w].some(z=>labels[p+z]===o.id)))data.copy(raw,dst,p*4,p*4+4)
}
let file='stickers/'+id+'.png'
await sharp(raw,{raw:{width:a,height:b,channels:4}}).png().toFile(file)
let target=[Math.round((cx-width)/2),Math.round(foot/2-height)],layer=(n===7&&j>=10&&j<=13)?640:(n===11&&j===2)?300:foot
if(target[0]<0||target[1]<0||target[0]+width>768||target[1]+height>512)console.log('edge',id,target,width,height)
pieces.push({id,name,density,width,height,target,layer})
layers.push({input:await sharp(file).resize(width*2,height*2).png().toBuffer(),left:target[0]*2,top:target[1]*2,layer})
}}
await sharp('base.png').composite(layers.sort((a,b)=>a.layer-b.layer)).png().toFile('sources/test.png')
fs.writeFileSync('sources/list.json',JSON.stringify(pieces))




