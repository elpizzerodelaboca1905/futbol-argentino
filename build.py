"""Arma site/index.html a partir de src/. Uso: python3 build.py"""
s=open('src/shell.html').read()
s=s.replace('<script>/*@@DATA@@*/</script>','<script>/*@@DATA@@*/</script>\n<script>/*@@DATA2@@*/</script>')
for k,f in [('DATA2','data2.js'),('DATA','data.js'),('ENGINE','engine.js'),('UI','ui.js')]:
    s=s.replace('/*@@%s@@*/'%k, open('src/'+f).read().replace('</script','<\\/script'),1)
import base64
for k,f,t in [('LOGO','img/logo.webp','webp'),('FAVICON','img/favicon.png','png')]:
    s=s.replace('@@%s@@'%k,'data:image/%s;base64,'%t+base64.b64encode(open('src/'+f,'rb').read()).decode())
open('site/index.html','w').write(s); print('site/index.html', len(s)//1024, 'KB')
