// A guard against common document and accessibility regressions. Canvas
// play, caption timing and keyboard paths still need independent testing.
import test from 'node:test'
import assert from 'node:assert/strict'
import axe from 'axe-core'
import {launch} from './client.mjs'
import {serve} from '../../scripts/serve.mjs'

test('axe checks on the site, trailer and game screens',async t=>{
  const local=process.env.BASE_URL?null:await serve()
  t.after(()=>{local?.server.close()})
  const base=process.env.BASE_URL||local.url
  const browser=await launch()
  t.after(()=>browser.close())
  const p=await browser.newPage({reducedMotion:'reduce'})
  async function page(path){
    await p.goto(base+path)
    await p.addScriptTag({content:axe.source})
    await p.evaluate(()=>document.fonts.ready)
  }
  const check=async name=>{
    const failures=await p.evaluate(async()=>{
      const {violations}=await window.axe.run(document)
      return violations.map(x=>[x.id,x.nodes.slice(0,3).map(a=>[a.target,a.failureSummary])])
    })
    assert.deepEqual(failures,[],name+' · '+JSON.stringify(failures))
  }
  const click=tag=>p.locator('[data-do='+tag+']:visible').first().click()
  await page('')
  await check('landing')
  for(const type of ['touch','mouse','gamepad']){
    await p.locator('#'+type+'-tab').click()
    await check(type)
  }
  await p.locator('#knock').click()
  await p.locator('#breakfast').click()
  await check('window and voice')
  await p.locator('#zoom').click()
  await check('gallery')
  await p.keyboard.press('Escape')
  await p.locator('.hero a.film-link').click()
  await check('film')
  await page('trailer/')
  await check('transcript')
  await page('play/')
  await p.locator('#title').waitFor()
  await check('title')
  await click('help')
  await check('help')
  await click('back')
  await click('settings')
  await check('settings')
  await click('back')
  await click('start')
  await check('playing')
  await click('pause')
  await check('pause')
  await click('restart')
  await check('restart')
})
