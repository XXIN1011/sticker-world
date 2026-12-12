import { test, expect } from '@playwright/test'
import service from '../src/service/scene.json' with { type: 'json' }
import { Player } from './player'

test('乐意效劳 · 分区揭贴、恢复、合成与收藏', async ({page,isMobile})=>{
  test.setTimeout(360000)
  const errors:string[]=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.emulateMedia({reducedMotion:'reduce'})
  const player=new Player(page,isMobile,service)
  await page.goto('./?kit=service')
  const proof=process.env.VISUAL_CAPTURE ? 'art-check/service/'+(isMobile?'mobile':'desktop') : ''
  if(proof) {
    await page.locator('.print-aperture img').evaluate((img:HTMLImageElement)=>img.decode())
    await page.screenshot({path:proof+'-home.png',fullPage:true})
  }
  await page.getByRole('button',{name:'放大成品预览'}).click()
  await page.locator('#reference-in').click()
  await expect(page.locator('#reference-zoom')).toHaveText('150%')
  await page.locator('#reference-close').click()
  await player.start({navigate:false})
  await player.count(0)
  if(proof) await page.screenshot({path:proof+'-desk.png',fullPage:true})
  const saved=()=>expect(page.locator('#save-status')).toHaveText('已保存到此浏览器')
  const first=service.pieces[0]
  await player.drag(await player.sheet(first),await player.board(first))
  await player.count(1)
  await page.locator('#undo').click()
  await player.count(0)
  let count=0
  const pages=isMobile?[0,1,6,service.pages.length-1]:service.pages.map((_,i)=>i)
  for(const index of pages){
    const spec=service.pages[index]
    await page.locator('#sheet-select').selectOption(String(index))
    await expect(page.locator('#page-number')).toHaveText((index+1)+' / '+service.pages.length)
    await page.locator('#region-select').selectOption(spec.region)
    await saved()
    if(index===1) {
      if(proof) {
        await page.waitForTimeout(350)
        await page.screenshot({path:proof+'-bank.png',fullPage:true})
        await page.locator('#sheet-window').screenshot({path:proof+'-bank-sheet.png'})
      }
      await page.locator('#sheet-detail').click()
      await expect(page.locator('.sheet-grid canvas')).toHaveCount(service.pieces.filter(p=>p.page===index).length)
      if(proof) await page.screenshot({path:proof+'-bank-large.png'})
      const firstCard = page.locator('.sheet-grid button').first()
      await firstCard.click()
      await expect(page.locator('.sheet-grid button:visible')).toHaveCount(1)
      await firstCard.click()
      await page.getByRole('button',{name:'关闭贴纸大图'}).click()
    }
    const camera=await page.evaluate(version=>new Promise<{x:number,y:number,scale:number}>((resolve,reject)=>{
      const request=indexedDB.open('sticker-atelier',1)
      request.onsuccess=()=>{
        const db=request.result
        const get=db.transaction('works').objectStore('works').get('service:'+version)
        get.onsuccess=()=>{resolve(get.result.progress.camera);db.close()}
        get.onerror=()=>reject(get.error)
      }
    }),service.version)
    const rect=(await page.locator('#board-window').boundingBox())!
    const scale=camera.scale*Math.min(rect.width/service.width,rect.height/service.height)
    const pieces=service.pieces.filter(p=>p.page===index)
    for(const piece of pieces) {
      const to={x:rect.x+rect.width/2+(piece.target[0]+piece.pick[0]-camera.x)*scale,
        y:rect.y+rect.height/2+(piece.target[1]+piece.pick[1]-camera.y)*scale+(isMobile?29:0)}
      await player.drag(await player.sheet(piece),to)
      count++
      if(count!==service.pieces.length) await expect(page.locator('#count'),piece.name+' '+piece.id).toHaveText(count+' / '+service.pieces.length)
    }
    if(index===0) {
      await saved()
      await page.reload()
      await player.start({navigate:false,label:'继续贴'})
      await player.count(count)
      await expect(page.locator('#region-select')).toHaveValue(spec.region)
      await page.locator('#reference').click()
      await page.locator('#reference-region').click()
      await expect(page.locator('#reference-zoom')).not.toHaveText('100%')
      await page.locator('#reference-close').click()
    }
    if(proof && (index===0||index===6||index===27)) await page.screenshot({path:proof+'-page-'+index+'.png',fullPage:true})
  }
  if(!isMobile){
    await expect(page.locator('#actual-work')).toBeVisible()
    const differences=await page.locator('#actual-work').evaluate(async(canvas:HTMLCanvasElement)=>{
      const img=new Image()
      img.src='./service/reference.webp'
      await img.decode()
      const w=canvas.width,h=canvas.height,copy=document.createElement('canvas')
      copy.width=w
      copy.height=h
      const ctx=copy.getContext('2d')!
      ctx.drawImage(img,0,0)
      const expected=ctx.getImageData(0,0,w,h).data
      const actual=canvas.getContext('2d')!.getImageData(0,0,w,h).data
      let changed=0
      for(let i=0;i<expected.length;i++) changed+=Math.abs(actual[i]-expected[i])
      return changed/(w*h*3)
    })
    // Browser and libvips use different downsampling kernels.
    expect(differences).toBeLessThan(4)
    if(proof) await page.screenshot({path:proof+'-finished.png',fullPage:true})
    await page.getByRole('button',{name:'放大作品'}).click()
    await expect(page.locator('#reference-scroll img')).toHaveAttribute('src',/^data:image\/png/)
    await page.locator('#reference-close').click()
    await page.locator('#collect').click()
    await saved()
    await page.reload()
    await page.locator('#album').click()
    await expect(page.getByRole('img',{name:/作品：乐意效劳/})).toBeVisible()
  }
  expect(errors).toEqual([])
})
