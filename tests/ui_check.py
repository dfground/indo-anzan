"""画面の確認。実行: python3 tests/ui_check.py [画像の保存先]
エラーと見切れがないこと、全部の技と仕上げを最後まで解けること、記録が守られることを見る。"""
import functools, http.server, json, os, sys, threading
from playwright.sync_api import sync_playwright

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../app/src/main/assets")
OUT = sys.argv[1] if len(sys.argv) > 1 else None
KEY = "indo.log.v1"

class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(H, directory=ROOT))
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = f"http://127.0.0.1:{srv.server_port}/index.html"

with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path=os.environ.get("CHROME", "/usr/bin/google-chrome"), args=["--no-sandbox"])
    for name, w, h in [("phone", 360, 740), ("short", 360, 560), ("large", 412, 915)]:
        pg = b.new_context(viewport={"width": w, "height": h}, has_touch=True).new_page(); errs = []
        pg.on("pageerror", lambda e: errs.append(str(e)))
        pg.on("console", lambda m: errs.append(m.text) if m.type == "error" and "favicon" not in m.location.get("url", "") else None)
        pg.clock.install()

        def look(tag):
            over = pg.evaluate("""() => [...document.querySelectorAll('main *')].filter(e => e.getClientRects().length && (e.getBoundingClientRect().right > innerWidth + 1 || e.getBoundingClientRect().left < -1 || e.scrollWidth > e.clientWidth + 1 && e.clientWidth && e.tagName !== 'TEXTAREA')).map(e => e.outerHTML.slice(0, 90))""")
            assert not over, (name, tag, over)
            assert pg.evaluate("document.documentElement.scrollWidth <= innerWidth"), (name, tag)
            if OUT: pg.screenshot(path=f"{OUT}/{name}_{tag}.png", full_page=True)
        def inview(sel):
            r = pg.locator(sel).bounding_box(); assert r["y"] >= 0 and r["y"] + r["height"] <= h, (name, sel, r)
        def prob(): return tuple(map(int, pg.inner_text("#q").split("×")))
        def enter(v):
            for d in str(v): pg.click(f'[data-d="{d}"]')
            assert pg.inner_text("#in") == str(v); pg.clock.run_for(2500); pg.click("#ans")
        def log(): return json.loads(pg.evaluate(f"localStorage.getItem('{KEY}')") or '{"log":[]}')["log"]

        pg.goto(URL); look("home0")
        # 学ぶ: 1問目だけ間違える
        for id in pg.evaluate("TRICKS.map(x=>x.id)"):
            pg.click(f'[data-id="{id}"]'); look(f"learn_{id}"); pg.click("#start")
            for i in range(5):
                x, y = prob(); inview("#ans"); inview("#q"); assert pg.is_disabled("#ans")
                if i == 0:
                    if id == "teens":
                        look("ask"); pg.click('[data-d="0"]'); assert pg.inner_text("#in") == ""
                        pg.click('[data-d="7"]'); pg.click("#del"); assert pg.inner_text("#in") == ""
                    enter(x * y - 1); assert f"答えは {x*y}" in pg.inner_text("#verdict"); inview("#next"); look(f"wrong_{id}"); pg.click("#next")
                else:
                    enter(x * y); assert pg.inner_text("#okmsg").startswith("正解"); assert pg.is_hidden("#tell"); pg.clock.run_for(900)
            assert "4問正解" in pg.inner_text("#score"); look(f"end_{id}") if id == "teens" else None
            pg.click("#toHome")
        L = log(); assert len(L) == 50 and all(e[1] == "l" and 2400 < e[6] < 4000 for e in L), L[:6]
        # 仕上げ: 4回。答えるたびに技を示す
        seen2 = False
        for r in range(4):
            pg.click("#mix") if r == 0 else pg.click("#again")
            for i in range(5):
                x, y = prob(); enter(x * y if i else 1); pg.wait_for_selector("#tell")
                assert "向いている技" in pg.inner_text("#how") and f"\n{x*y}" in pg.inner_text("#how"); inview("#next")
                multi = pg.locator(".trick").count() > 1
                if i == 1 or multi and not seen2: look("mix2" if multi else "mix")
                seen2 |= multi; pg.click("#next")
        look("end_mix"); assert len(log()) == 70 and sum(e[1] == "m" for e in log()) == 20
        # 裏にあるあいだは時間に数えない
        hide = "v=>{Object.defineProperty(document,'hidden',{value:v,configurable:true});document.dispatchEvent(new Event('visibilitychange'))}"
        pg.click("#again"); pg.clock.run_for(1000); pg.evaluate(hide, True); pg.clock.run_for(60000); pg.evaluate(hide, False)
        enter(5); assert log()[-1][6] < 4500, log()[-1]
        # 戻るボタンと、途中でやめたときの記録
        assert pg.evaluate("appBack()") is True and pg.is_visible("#home") and pg.evaluate("appBack()") is False
        pg.reload(); assert len(log()) == 71 and "4/5" in pg.inner_text("#list"); look("home1")
        # 書き出し、取り込み
        pg.click("#goData"); pg.click("#copy"); s = pg.input_value("#io"); assert len(json.loads(s)["log"]) == 71; look("data")
        pg.click("#take"); assert "0問" in pg.inner_text("#ioMsg") and len(log()) == 71
        pg.evaluate("localStorage.clear()"); pg.reload(); pg.click("#goData"); pg.fill("#io", s); pg.click("#take")
        assert "71問" in pg.inner_text("#ioMsg") and log() == json.loads(s)["log"]
        pg.fill("#io", s[:-5]); pg.click("#take"); assert "読み取れません" in pg.inner_text("#ioMsg") and len(log()) == 71
        # 読めない記録を上書きしない
        bad = s[:-9]; pg.evaluate("([k,v])=>localStorage.setItem(k,v)", [KEY, bad]); pg.reload(); assert pg.is_visible("#homeWarn"); look("broken")
        pg.click("#mix"); enter(5); assert pg.evaluate(f"localStorage.getItem('{KEY}')") == bad
        pg.click("#quit"); pg.click("#goData"); pg.click("#copy"); assert pg.input_value("#io") == bad
        pg.fill("#io", s); pg.click("#take"); assert len(log()) == 72 and pg.evaluate("localStorage.getItem('indo.log.broken')") == bad and pg.is_hidden("#dataWarn")
        # 保存できないときは知らせる
        pg.evaluate("() => { Storage.prototype.setItem = () => { throw new Error('full') } }"); pg.click("#dataBack"); pg.click("#mix"); enter(5); pg.click("#quit"); assert "保存できません" in pg.inner_text("#homeWarn")
        assert not errs, errs
        print("OK", name)
    b.close()
