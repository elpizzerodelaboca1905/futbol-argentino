"""Arma site/index.html a partir de src/. Uso: python3 build.py"""
s=open('src/shell.html').read()
s=s.replace('<script>/*@@DATA@@*/</script>','<script>/*@@DATA@@*/</script>\n<script>/*@@DATA2@@*/</script>')
for k,f in [('DATA2','data2.js'),('DATA','data.js'),('ENGINE','engine.js'),('UI','ui.js'),('MINI','mini.js')]:  # mini.js va adentro del bloque de ui.js
    s=s.replace('/*@@%s@@*/'%k, open('src/'+f).read().replace('</script','<\\/script'),1)
import base64
for k,f,t in [('LOGO','img/logo.webp','webp'),('FAVICON','img/favicon.png','png')]:
    s=s.replace('@@%s@@'%k,'data:image/%s;base64,'%t+base64.b64encode(open('src/'+f,'rb').read()).decode())
esq=open('src/img/esquina.svg').read()
i=esq.index('>')+1; body=esq[i:esq.rindex('</svg>')]
var={'TL':'', 'TR':'translate(140 0) scale(-1 1)', 'BL':'translate(0 140) scale(1 -1)', 'BR':'translate(140 140) scale(-1 -1)'}
for k,t in var.items():
    svg=esq[:i]+('<g transform="%s">'%t if t else '<g>')+body+'</g></svg>'
    s=s.replace('@@ESQ_%s@@'%k,'data:image/svg+xml;base64,'+base64.b64encode(svg.encode()).decode())
s=s.replace('@@FILETE@@','data:image/svg+xml;base64,'+base64.b64encode(open('src/img/filete.svg','rb').read()).decode())
open('site/index.html','w').write(s); print('site/index.html', len(s)//1024, 'KB')
