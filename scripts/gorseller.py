"""App Store görselleri: gerçek uygulama ekranları (web derlemesi, örnek veri) + tek cümlelik vaat. 1290x2796.
Çalıştırma (GitHub ubuntu): EXPO_PUBLIC_DENEME=1 npx expo export --platform web --output-dir /tmp/web && python3 scripts/gorseller.py"""
import base64, functools, http.server, os, threading
from playwright.sync_api import sync_playwright

H = type('H', (http.server.SimpleHTTPRequestHandler,), {'log_message': lambda *a: None})
s = http.server.ThreadingHTTPServer(('127.0.0.1', 8098), functools.partial(H, directory='/tmp/web'))
threading.Thread(target=s.serve_forever, daemon=True).start()

# Sıra: ana vaat, hız/kolaylık, sonuç
T = {
    'tr': ['Plağını günde <m>22 saat</m> tak, takibi bize bırak', 'Çıkarınca tek dokunuş, <m>kilit ekranında sayaç</m>', 'İlerlemeni <m>gün gün</m> gör'],
    'en': ['Hit your <m>22 hours</m> a day, without counting', 'One tap when they’re out, <m>timer on your Lock Screen</m>', 'See your progress <m>day by day</m>'],
    'de': ['Täglich <m>22 Stunden</m> schaffen, ohne zu zählen', 'Ein Tipp beim Rausnehmen, <m>Timer auf dem Sperrbildschirm</m>', 'Deinen Fortschritt <m>Tag für Tag</m> sehen'],
    'es': ['Llega a tus <m>22 horas</m> al día sin contar', 'Un toque al quitarlas, <m>contador en la pantalla bloqueada</m>', 'Mira tu progreso <m>día a día</m>'],
    'fr': ['Atteins tes <m>22 heures</m> par jour sans compter', 'Un geste quand tu les retires, <m>minuteur sur l’écran verrouillé</m>', 'Vois tes progrès <m>jour après jour</m>'],
    'pt': ['Chegue às <m>22 horas</m> por dia sem contar', 'Um toque ao tirar, <m>cronômetro na tela bloqueada</m>', 'Veja seu progresso <m>dia a dia</m>'],
}
URLS = ['', '&ekran=disarida', '&sekme=history']
BG = [('#0E3B32', '#FFFFFF', '#3FD6A4', '#0E3B32'), ('#22B585', '#FFFFFF', '#0E3B32', '#FFFFFF'), ('#F2FAF6', '#0E3B32', '#BFF0DC', '#0E3B32')]
font = base64.b64encode(open('node_modules/@expo-google-fonts/plus-jakarta-sans/800ExtraBold/PlusJakartaSans_800ExtraBold.ttf', 'rb').read()).decode()
os.makedirs('store/screenshots', exist_ok=True)

with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    for l, heads in T.items():
        shots = []
        for u in URLS:
            c = b.new_context(viewport={'width': 393, 'height': 790}, device_scale_factor=3)
            g = c.new_page()
            g.goto(f'http://127.0.0.1:8098/?dil={l}{u}')
            g.wait_for_timeout(2600)
            shots.append(g.screenshot())
            c.close()
        q = b.new_page(viewport={'width': 1290, 'height': 2796})
        for i in range(3):
            bg, fg, pen, on = BG[i]
            t = heads[i].replace('<m>', '<span>').replace('</m>', '</span>')
            q.set_content(f'''<style>@font-face{{font-family:S;src:url(data:font/ttf;base64,{font})}}body{{margin:0;width:1290px;height:2796px;background:{bg};overflow:hidden}}
h1{{font:800 112px/1.18 S;letter-spacing:-3px;color:{fg};margin:150px 90px 0;height:430px;text-wrap:balance}}span{{background:{pen};color:{on};box-decoration-break:clone;-webkit-box-decoration-break:clone;padding:0 18px;margin:0 -4px;border-radius:14px}}
.f{{position:absolute;left:115px;top:690px;width:1020px;height:2250px;border:20px solid #08211C;border-radius:120px 120px 0 0;overflow:hidden;background:#F2FAF6;box-shadow:0 40px 90px #0005}}img{{width:1020px;display:block;margin-top:70px}}</style><h1>{t}</h1><div class=f><img src="data:image/png;base64,{base64.b64encode(shots[i]).decode()}"></div>''')
            q.wait_for_timeout(300)
            q.screenshot(path=f'store/screenshots/iphone-{l}-{i + 1}.png')
        q.close()
    # Abonelik inceleme görseli: Pro ekranı
    c = b.new_context(viewport={'width': 393, 'height': 852}, device_scale_factor=3)
    g = c.new_page()
    g.goto('http://127.0.0.1:8098/?dil=en&odeme=1')
    g.wait_for_timeout(3000)
    g.screenshot(path='store/review-premium.png')
    c.close()
    b.close()
print('görseller hazır')
