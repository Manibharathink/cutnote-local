"""Offline end-to-end tests. Requires Playwright and Chromium."""
import csv
import io
import re
import json
import os
import time
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

root=Path(__file__).resolve().parents[1]
sample=root/'examples/crossing.webm'
def download(page,selector):
    with page.expect_download(timeout=4500) as capture:
        page.locator(selector).click()
    return capture.value.path().read_bytes()

def wait_for_position(page, predicate):
    until=time.monotonic()+5
    while time.monotonic()<until:
        now=page.locator('video').evaluate('v=>v.paused?-1:v.currentTime')
        if now>=0 and predicate(now):return
        time.sleep(0.02)
    raise AssertionError(f'Playback did not reach expected position. Last value {now}')

def exercise(browser, filename, width):
    page=browser.new_page(viewport={'width':width,'height':840},accept_downloads=True)
    page.set_default_timeout(4500)
    errors=[]
    external=[]
    page.on("pageerror",lambda e:errors.append(str(e)))
    page.on("request",lambda r:external.append(r.url) if r.url.startswith(('http:','https:')) else None)
    page.on("dialog",lambda d:d.accept())
    page.goto((root/filename).as_uri())
    el=page.locator
    expect(el('article')).to_have_count(3)
    assert download(page,'#export')==(root/'examples/crossing-review.csv').read_bytes()
    el('#help').click()
    expect(el('#guide')).to_be_visible()
    el('#close').click()
    el('button[aria-label^="Loop"]').click()
    wait_for_position(page,lambda t:t>5)
    wait_for_position(page,lambda t:t>6)
    wait_for_position(page,lambda t:t<5.8)
    el('button[aria-label^="Loop"]').click()
    assert el('video').evaluate('v=>v.paused')
    el('#file').set_input_files(sample)
    expect(el('#mode')).to_have_text('LOCAL')
    expect(el('article')).to_have_count(0)
    assert el('#export').is_disabled()
    el('#overlay').click()
    wait_for_position(page,lambda t:t>0.1)
    page.keyboard.press('m')
    expect(el('#note')).to_be_focused()
    assert el('video').evaluate('v=>v.paused')
    assert el('#start').input_value()!=''
    el('#note').fill('பாட்டு, "சரி"\nHold')
    el('#kind').select_option('Sound')
    page.keyboard.press('Control+Enter')
    expect(el('article')).to_have_count(1)
    el('#seek').focus()
    el('#seek').press('Home')
    el('#seek').press('ArrowRight')
    page.keyboard.press('i')
    expect(el('#start')).to_have_value('00:00:00.100')
    el('#seek').press('ArrowRight')
    page.keyboard.press('o')
    expect(el('#end')).to_have_value('00:00:00.200')
    el('#note').fill('=IMAGE("unsafe")')
    el('#end').fill('0.01')
    el('#add').click()
    expect(el('#flash')).to_contain_text('after the start')
    expect(el('article')).to_have_count(1)
    el('#end').fill('1.755')
    el('#add').click()
    expect(el('article')).to_have_count(2)
    rows=list(csv.DictReader(io.StringIO(download(page,'#export').decode('utf-8-sig'))))
    sound=next(row for row in rows if row['Category']=='Sound')
    assert sound['Note']=='பாட்டு, "சரி"\nHold'
    edit=next(row for row in rows if row['Category']=='Cut')
    assert (edit['In_ms'],edit['Out_ms'],edit['Length_ms'])==('100','1755','1655')
    assert edit['Note'].startswith("'=")
    el('article').filter(has_text='IMAGE').locator('.stamp').click()
    expect(el('#now')).to_have_text('00:00:00.100')
    el('article').filter(has_text='IMAGE').locator('[aria-label^="Edit"]').click()
    el('#note').fill('<img src=x> | மெதுவாக')
    el('#add').click()
    assert el('article img').count()==0
    el('article').filter(has_text='மெதுவாக').locator('[aria-label^="Mark"]').click()
    el('#share').click()
    summary=el('#summaryText').input_value()
    assert 'பாட்டு' in summary and 'மெதுவாக' not in summary and sample.name not in summary
    el('#copy').click()
    expect(el('#copyStatus')).to_have_text(re.compile('Copied|selected text'))
    el('#endSummary').click()
    el('[data-filter="Open"]').click()
    expect(el('article')).to_have_count(1)
    assert len(list(csv.DictReader(io.StringIO(download(page,'#export').decode('utf-8-sig')))))==2
    el('[aria-label^="Delete"]').click()
    expect(el('article')).to_have_count(0)
    el('#flash button').click()
    expect(el('article')).to_have_count(1)
    el('[data-filter="All"]').click()
    saved=download(page,'#save')
    obj=json.loads(saved)
    assert len(obj['notes'])==2 and obj['clip']['size']==sample.stat().st_size
    assert any(n['done'] and 'மெதுவாக' in n['text'] for n in obj['notes'])
    # A broken video, a corrupt session and another clip must preserve the loaded review.
    el('#file').set_input_files({'name':'broken.webm','mimeType':'video/webm','buffer':b'bad-media'})
    expect(el('#flash')).to_contain_text('Cannot decode')
    expect(el('article')).to_have_count(2)
    el('#file').set_input_files({'name':'bad.txt','mimeType':'text/plain','buffer':b'no'})
    expect(el('#flash')).to_contain_text('non-empty video')
    el('#import').set_input_files({'name':'bad.json','mimeType':'application/json','buffer':b'{'})
    expect(el('#flash')).to_contain_text('Invalid JSON')
    el('#import').set_input_files(root/'examples/crossing.json')
    expect(el('#flash')).to_contain_text('Different clip')
    expect(el('article')).to_have_count(2)
    el('#file').set_input_files(sample)
    expect(el('article')).to_have_count(0)
    el('#import').set_input_files({'name':'review.json','mimeType':'application/json','buffer':saved})
    expect(el('article')).to_have_count(2)
    assert download(page,'#save')==saved
    for w in (320,375,412,560,761,851,1000,1450):
        page.set_viewport_size({'width':w,'height':820})
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'),w
        assert page.evaluate('Array.from(document.querySelectorAll(".panel, .marks, .controls, .session, .formbottom, .asideTop")).every(x=>x.scrollWidth<=x.clientWidth+1)'),w
    el('#demo').click()
    expect(el('#mode')).to_have_text('DEMO')
    expect(el('article')).to_have_count(3)
    assert not errors,errors
    assert not external,external
    page.close()
    print('PASS',filename,width,flush=True)

if __name__=='__main__':
    with sync_playwright() as p:
        b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'))
        for file in ('index.html','dist/Cutnote-Local.html'):
            for width in (1366,390):
                exercise(b,file,width)
        b.close()
