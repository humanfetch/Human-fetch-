from pathlib import Path
from playwright.sync_api import sync_playwright
import json
p=Path(__file__).resolve().parents[1]; html=(p/'dist/index.html').read_text(); chapters=json.loads((p/'reference/chapters.json').read_text())
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox']); page=b.new_page(viewport={'width':360,'height':800}); errs=[]; page.on('pageerror',lambda err:errs.append(str(err))); mode='origin'
 page.route('http://hf.local/**',lambda r:r.fulfill(status=200,content_type='text/html',body=html))
 try:page.goto('http://hf.local/',timeout=5000);page.get_by_role('heading',name='Good Dog Guildhouse').wait_for(timeout=3000)
 except Exception as e:
  print('Normal navigation blocked:',str(e).splitlines()[0]);mode='direct DOM';page.close();page=b.new_page(viewport={'width':360,'height':800});page.on('pageerror',lambda err:errs.append(str(err)));page.set_content(html,timeout=15000)
 print('Test mode:',mode)
 def click(text):page.get_by_role('button',name=text,exact=True).first.click(timeout=5000)
 click('Urgent help');assert page.get_by_text('Immediate danger or serious concern').is_visible();click('Practice');assert page.get_by_text('All real-world practice is blocked:',exact=False).is_visible();page.get_by_role('button',name='CTIE-F001',exact=False).first.click();assert page.get_by_text('Not available for practice',exact=True).is_visible(); print('PASS urgent support, curriculum and blocked skill detail')
 click('Hero');page.locator('[data-name]').fill('Biscuit');page.locator('[data-name]').press('Tab');page.locator('[data-preset]').select_option('husky');page.locator('[data-field="ears"]').select_option('asymmetric');click('Wardrobe');page.locator('[data-field="collar"]').select_option('HF-COS-COLLAR-02');assert page.get_by_role('heading',name='Biscuit').is_visible();print('PASS hero name, preset, customization, wardrobe')
 click('Adventure');click('Open chapters');click('Continue adventure')
 for i,c in enumerate(chapters):
  for clue in c['clues']:page.locator(f'.hotspot[data-value="{clue["id"]}"]').click(timeout=5000)
  click(next(o['label']['en'] for o in c['options'] if not o['ok']))
  if i==1:click('Rotate selector');click('Rotate selector')
  click(c['options'][0]['label']['en'])
  if i<3:click('Continue to next chapter')
 assert page.get_by_role('heading',name='The mystery is solved').is_visible();print('PASS all 12 hotspots, 4 wrong choices, selector, all 4 chapters')
 click('Journey');page.locator('#note').fill('A fictional mystery solved.');click('Save note');assert page.get_by_text('A fictional mystery solved.',exact=True).is_visible();click('Hero');click('My dogs');click('Create another dog');page.locator('[data-name]').fill('Second');page.locator('[data-name]').press('Tab');click('Journey');assert page.get_by_text('0/4 chapters resolved',exact=True).is_visible();assert not page.get_by_text('A fictional mystery solved.',exact=True).count();click('Hero');click('My dogs');click('Switch to this dog');click('Journey');assert page.get_by_text('4/4 chapters resolved',exact=True).is_visible();assert page.get_by_text('A fictional mystery solved.',exact=True).is_visible();print('PASS local profile, story and note isolation')
 click('Guild');click('العربية');assert page.locator('html').get_attribute('dir')=='rtl';assert page.locator('.brand strong').get_attribute('dir')=='ltr';print('PASS Arabic RTL and brand direction')
 for w in [320,360,768]:
  page.set_viewport_size({'width':w,'height':800});assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1'),w
 page.set_viewport_size({'width':360,'height':800});page.screenshot(path=str(p/'dist/preview_ar.png'),full_page=True);click('English');page.screenshot(path=str(p/'dist/preview_en.png'),full_page=True);print('PASS 320/360/768 width checks (Guildhouse)')
 if mode=='origin':
  page.reload();click('Journey');assert page.get_by_text('4/4 chapters resolved',exact=True).is_visible();print('PASS origin reload persistence')
 else:print('NOT TESTED: native browser storage persistence, reload, normal navigation')
 click('Journey');page.screenshot(path=str(p/'dist/preview_journey.png'),full_page=True);click('Hero');page.screenshot(path=str(p/'dist/preview_hero.png'),full_page=True)
 click('Guild');click('Settings door');page.locator('#import-file').set_input_files({'name':'bad.json','mimeType':'application/json','buffer':b'not json'});page.get_by_text('Invalid backup; existing data unchanged.').wait_for(timeout=5000);click('Journey');assert page.get_by_text('4/4 chapters resolved',exact=True).is_visible();print('PASS invalid file import preserves existing state')
 page.evaluate("location.hash='T05'");page.get_by_text('That route is not implemented in this build.').wait_for();assert page.get_by_role('heading',name='Good Dog Guildhouse').is_visible();print('PASS unavailable route fails to Guildhouse without opening practice')
 # Verify all implemented route adapters render at 320 and 360 px, in both languages.
 implemented=['H01','H02','A01','A03','A04','L01','L02','T09','J01','J04','D01','D02','D03','D04','E01','S01','S03','S04','S05']
 for language in ['en','ar']:
  if page.locator('html').get_attribute('lang')!=language:click('العربية' if language=='ar' else 'English')
  for rid in implemented:
   page.evaluate('(id)=>location.hash=id',rid);page.wait_for_function('(id)=>document.documentElement.dataset.route===id',arg=rid)
   for w in [320,360]:
    page.set_viewport_size({'width':w,'height':800});assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1'),(rid,w,language)
 print('PASS 76 route/language/width checks (19 route adapters × 2 languages × 2 widths)')
 assert not errs,errs;print('PASS no page errors');b.close()
