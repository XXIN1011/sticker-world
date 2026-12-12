import sharp from 'sharp'
export async function atlas(n){
let {data,info:{width:w,height:h}}=await sharp('sources/'+n+'.png').ensureAlpha().raw().toBuffer({resolveWithObject:true}), labels=new Int32Array(w*h),list=[],stack=[]
for(let i=0;i<w*h;i++){
if(labels[i]||data[4*i+3]<75)continue
let id=list.length+1,l=w,r=0,t=h,b=0,m=0
stack.push(i);labels[i]=id
while(stack.length){
let j=stack.pop(),x=j%w,y=Math.floor(j/w)
m++;l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y)
for(let k of [j-1,j+1,j-w,j+w,j-w+1,j-w-1,j+w-1,j+w+1])if(!labels[k]&&data[k*4+3]>=75){labels[k]=id;stack.push(k)}
}
list.push({id,l,r,t,b,m,x:(l+r)/2,y:(t+b)/2})
}
let big=list.filter(o=>o.m>1400)
if(process.argv[1].endsWith("atlas.mjs"))console.log(n,w,h,big.length,big.map(o=>[o.l,o.t,o.r,o.b].join(',')).join(' '))
return {big,w,h,labels,data,list}
}
for(let i of process.argv.slice(2))await atlas(i)
