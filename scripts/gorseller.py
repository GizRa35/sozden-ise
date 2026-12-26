"""App Store görselleri: gerçek uygulama ekranları (web derlemesi) + tek cümlelik vaat. 1290x2796"""
import http.server,threading,functools,os,base64
from playwright.sync_api import sync_playwright
H=type('H',(http.server.SimpleHTTPRequestHandler,),{'log_message':lambda *a:None})
s=http.server.ThreadingHTTPServer(('127.0.0.1',8098),functools.partial(H,directory='/tmp/web'));threading.Thread(target=s.serve_forever,daemon=True).start()
T={'tr':(['Devam','Örnek toplantıyla dene','Konuşma metni','Kapat','Görevler','Kişiye göre'],['Toplantıda konuşulan <m>işler unutulmasın</m>','Sen konuş, <m>görev listesi</m> hazır olsun','Kim, ne yapacak? <m>Herkesin listesi ayrı</m>']),
'en':(['Continue','Try a sample meeting','Transcript','Close','Tasks','By person'],['Never lose a task <m>said in a meeting</m>','You talk, the <m>task list</m> writes itself','Who does what? <m>A list for everyone</m>']),
'de':(['Weiter','Mit Beispiel testen','Transkript','Schließen','Aufgaben','Nach Person'],['Keine Aufgabe aus <m>Meetings vergessen</m>','Du redest, die <m>Aufgabenliste</m> entsteht','Wer macht was? <m>Eine Liste für jeden</m>']),
'es':(['Continuar','Probar con un ejemplo','Transcripción','Cerrar','Tareas','Por persona'],['Que no se olvide <m>lo hablado en la reunión</m>','Tú hablas, <m>la lista de tareas</m> se hace','¿Quién hace qué? <m>Una lista para cada uno</m>']),
'fr':(['Continuer','Essayer un exemple','Transcription','Fermer','Tâches','Par personne'],['N’oublie plus <m>ce qui est dit en réunion</m>','Tu parles, <m>la liste des tâches</m> s’écrit','Qui fait quoi ? <m>Une liste pour chacun</m>'])}
F=lambda p:base64.b64encode(open(p,'rb').read()).decode()
font=F('node_modules/@expo-google-fonts/schibsted-grotesk/800ExtraBold/SchibstedGrotesk_800ExtraBold.ttf')
os.makedirs('store/screenshots',exist_ok=True)
BG=[('#1A1F3D','#fff','#FFE04A','#1A1F3D'),('#FFE04A','#1A1F3D','#fff','#1A1F3D'),('#EEF1F7','#1A1F3D','#8EE3B4','#1A1F3D')]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    for l,(w,heads) in T.items():
        c=b.new_context(viewport={'width':393,'height':790},device_scale_factor=3);g=c.new_page()
        g.goto(f'http://127.0.0.1:8098/?dil={l}');g.wait_for_timeout(2000)
        g.get_by_text(w[0],exact=True).click();g.wait_for_timeout(500);g.get_by_text(w[1],exact=True).click();g.wait_for_timeout(2200)
        sh=[None]*3
        sh[1]=g.screenshot();g.get_by_text(w[2],exact=True).click();g.wait_for_timeout(500);sh[0]=g.screenshot()
        g.get_by_label(w[3],exact=True).first.click();g.wait_for_timeout(800);g.get_by_role('tab',name=w[4]).click();g.wait_for_timeout(400);g.get_by_text(w[5],exact=True).click();g.wait_for_timeout(600);sh[2]=g.screenshot()
        q=b.new_page(viewport={'width':1290,'height':2796})
        for i in range(3):
            bg,fg,pen,on=BG[i]
            t=heads[i].replace('<m>','<span>').replace('</m>','</span>')
            q.set_content(f'''<style>@font-face{{font-family:S;src:url(data:font/ttf;base64,{font})}}body{{margin:0;width:1290px;height:2796px;background:{bg};overflow:hidden}}
h1{{font:800 118px/1.16 S;letter-spacing:-3px;color:{fg};margin:150px 90px 0;height:430px;text-wrap:balance}}span{{background:{pen};color:{on};box-decoration-break:clone;-webkit-box-decoration-break:clone;padding:0 18px;margin:0 -4px;border-radius:10px}}
.f{{position:absolute;left:115px;top:690px;width:1020px;height:2250px;border:20px solid #0C0F22;border-radius:120px 120px 0 0;overflow:hidden;background:#EEF1F7;box-shadow:0 40px 90px #0004}}img{{width:1020px;display:block;margin-top:70px}}</style><h1>{t}</h1><div class=f><img src="data:image/png;base64,{base64.b64encode(sh[i]).decode()}"></div>''')
            q.wait_for_timeout(300);q.screenshot(path=f'store/screenshots/iphone-{l}-{i+1}.png')
        c.close();q.close()
    b.close()
