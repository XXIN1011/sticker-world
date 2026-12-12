import sharp from 'sharp'
import fs from 'node:fs'
const s=JSON.parse(fs.readFileSync('layout.json')),d='../../../art-check/kits/tide-town/'
async function grid(items,w,h,cols,name){
let pics=[]
for(let [i,file] of items.entries())pics.push({input:await sharp(file).resize(w-4,h-4,{fit:'contain',background:'#0000'}).png().toBuffer(),left:i%cols*w,top:Math.floor(i/cols)*h})
await sharp({create:{width:w*cols,height:h*Math.ceil(items.length/cols),channels:3,background:'#a6c3be'}}).composite(pics).png().toFile(d+name+'.png')
}
await grid(s.pages.map(p=>d+'page-'+p.id+'.png'),360,252,4,'papers')
for(let i=0;i<200;i+=50){
let pics=[]
for(let [j,p] of s.pieces.slice(i,i+50).entries())for(let k of [0,1]){
let input=await sharp('stickers/'+p.id+'.png').resize(120,120,{fit:'contain',background:'#0000'}).flatten({background:k?'#fff':'#000'}).png().toBuffer()
pics.push({input,left:j%5*240+k*120,top:Math.floor(j/5)*120})
}
await sharp({create:{width:1200,height:1200,channels:3,background:'white'}}).composite(pics).png().toFile(d+'edges'+i+'.png')
}
