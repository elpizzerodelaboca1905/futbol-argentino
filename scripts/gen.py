import csv,json,re,unicodedata,math,collections
U='datos/fuentes/'
def rd(f): return list(csv.DictReader(open(U+f,encoding='utf-8-sig')))
def slug(s): s=unicodedata.normalize('NFD',s); s=''.join(c for c in s if unicodedata.category(c)!='Mn').lower(); return re.sub(r'[^a-z0-9]+','-',s).strip('-')
rg=rd('clubes_regional_amateur_2026.csv'); af=rd('clubes_afiliados_directos_afa.csv'); cw=rd('clubes_mundial_de_clubes_2025.csv')
lg=rd('ligas_regionales_consejo_federal.csv'); cl=rd('clubes_ligas_regionales_argentinas.csv')
# catálogo existente
src=open('src/data.js').read()
arg=re.search(r"const ARG = `(.*?)`;",src,re.S).group(1).strip().split('\n')
existing={}; zones={}
for l in '''r_psur;1;All Boys de Santa Rosa
r_psur;1;Atlético Santa Rosa
r_psur;1;Ferro de General Pico
r_psur;1;All Boys de General Pico
r_psur;2;Atlético Villegas
r_psur;2;Santa Rita de Piedritas
r_psur;2;FC Trenque Lauquen
r_psur;3;Huracán de Ingeniero White
r_psur;3;Sarmiento de Pigüé
r_psur;3;Ferro de Olavarría
r_psur;4;Quilmes de Mar del Plata
r_psur;4;Deportivo Norte
r_psur;4;Defensores de Valeria del Mar
r_psur;5;Independiente de San Cayetano
r_psur;5;Ministerio
r_psur;5;Villa Díaz Vélez
r_psur;6;Embajadores de Olavarría
r_psur;6;Racing de Olavarría
r_psur;6;Balonpie de Bolívar
r_psur;7;Loma Negra
r_psur;7;Estudiantes de Olavarría
r_psur;7;El Fortín de Olavarría
r_psur;7;Argentinos de 25 de Mayo
r_pat;1;Cruz del Sur
r_pat;1;Estudiantes Unidos
r_pat;1;Puerto Moreno
r_pat;2;Chañar
r_pat;2;Río Grande de Neuquén
r_pat;2;Talleres de San Antonio Oeste
r_pat;2;Jorge Newbery de Carmen de Patagones
r_lnor;1;Crucero del Norte
r_lnor;1;Guaraní Antonio Franco'''.split('\n'):
    p=l.split(';'); existing[slug(p[2])]=p[2]
    if p[0]!='r_lnor': zones[slug(p[2])]=(p[0],p[1])
for l in arg:
    p=l.split(';'); existing[slug(p[2])]=p[2]
    if p[0].startswith('r_'): zones[slug(p[2])]=(p[0],p[1])
ext=re.findall(r"'([^']+)'",re.search(r"const EXT = \{(.*?)\};",src,re.S).group(1))
names=set(n for n in existing.values())|set(ext)
SMALL={'de','del','la','las','los','el','y','e'}; ACR={'AATEDYC','SOMISA','SOMRA','SETIA','FC','AC','CAI','PSM','FIDA','UMET','UAI','SC','FBC'}
EXP={'ATL.':'Atlético','ATL':'Atlético','DEP.':'Deportivo','SOC.':'Sociedad','ASOC.':'Asociación','F.C.':'FC','C.A.I.':'CAI','P.S.M.':'PSM','F.I.D.A.':'FIDA','J.':'J.'}
def title(n):
    n=n.replace('-MATADERO-','(Matadero)').replace('-COM.ACT.INFANTILES-','(Comisión de Actividades Infantiles)')
    out=[]
    for i,w in enumerate(n.split()):
        if w.upper() in EXP: out.append(EXP[w.upper()]); continue
        if w.upper().replace('.','') in ACR: out.append(w.upper().replace('.','')); continue
        lw=w.lower()
        out.append(lw if (lw in SMALL and i>0) else (lw[:1].upper()+lw[1:]))
    return ' '.join(out)
REGMAP={'Patagonia':'Patagónica'}
# mapeo a clubes ya cargados (identidad única)
M={('HURACAN','Ingeniero White'):'Huracán de Ingeniero White',('BALONPIE','Bolivar'):'Balonpie de Bolívar',('SARMIENTO','Pigue'):'Sarmiento de Pigüé',('DEFENSORES','Valeria del Mar'):'Defensores de Valeria del Mar',('ATLÉTICO VILLEGAS','General Villegas'):'Atlético Villegas',('SANTA RITA','Piedritas'):'Santa Rita de Piedritas',('DEP. NORTE','Mar del Plata'):'Deportivo Norte',('QUILMES','Mar del Plata'):'Quilmes de Mar del Plata',('MINISTERIO DE OBRAS PUBLICAS','Quequen'):'Ministerio',('VILLA DIAZ VELEZ','Necochea'):'Villa Díaz Vélez',('INDEPENDIENTE','San Cayetano'):'Independiente de San Cayetano',('FERRO CARRIL SUD','Olavarría'):'Ferro de Olavarría',('ESTUDIANTES','Olavarría'):'Estudiantes de Olavarría',('RACING AC','Olavarría'):'Racing de Olavarría',('EL FORTÍN','Olavarría'):'El Fortín de Olavarría',('LOMA NEGRA','Olavarría'):'Loma Negra',('EMBAJADORES','Olavarría'):'Embajadores de Olavarría',('FUTBOL CLUB','Trenque Lauquen'):'FC Trenque Lauquen',('ARGENTINO','25 de Mayo'):'Argentinos de 25 de Mayo',('ALL BOYS','Santa Rosa'):'All Boys de Santa Rosa',('ATLÉTICO SANTA ROSA','Santa Rosa'):'Atlético Santa Rosa',('FERRO CARRIL OESTE','General Pico'):'Ferro de General Pico',('ALL BOYS','Trenel'):'All Boys de General Pico',('CRUZ DEL SUR','Bariloche'):'Cruz del Sur',('ESTUDIANTES UNIDOS','Bariloche'):'Estudiantes Unidos',('PUERTO MORENO','Bariloche'):'Puerto Moreno',('ATL. SAN PATRICIO','San Patricio del Chañar'):'Chañar',('RÍO GRANDE','Neuquén'):'Río Grande de Neuquén',('TALLERES','San Antonio Oeste'):'Talleres de San Antonio Oeste',('JORGE NEWBERY','Carmen de Patagones - Bs.As.'):'Jorge Newbery de Carmen de Patagones',('CRUCERO DEL NORTE','Garupá'):'Crucero del Norte',('GUARANÍ ANTONIO FRANCO','Posadas'):'Guaraní Antonio Franco'}
RENAME={'Chañar':'Atlético San Patricio del Chañar','All Boys de General Pico':'All Boys de Trenel'}
FUS=[{'a':'Chañar (ANBariloche, sin localidad)','b':'ATL. SAN PATRICIO, San Patricio del Chañar (listado ADI)','estado':'Propuesta por localidad: revisar'},
     {'a':'All Boys (General Pico) según La Capital','b':'ALL BOYS, Trenel, Liga de General Pico (listado ADI)','estado':'Misma identidad; localidad corregida a Trenel'}]
HOM=[{'a':'Estrella del Sur (Primera C 2026, 442)','b':'ESTRELLA DEL SUR, Alejandro Korn (Regional 2026, ADI)','estado':'Homónimos en la misma provincia: se mantienen separados hasta confirmar'}]
REG=[]; used=collections.Counter()
for r in rg:
    key=(r['nombre'],r['localidad']); region=REGMAP.get(r['region'],r['region'])
    old=M.get(key)
    if old:
        cid=slug(old); disp=RENAME.get(old,old)
    else:
        t=title(r['nombre']); disp=t
        if slug(t) in {slug(n) for n in names} or any(slug(title(x['nombre']))==slug(t) and x is not r for x in rg): disp=f"{t} ({r['localidad'] or r['provincia']})"
        cid=slug(disp if disp!=t else t+' '+(r['localidad'] or r['provincia']))
    while cid in used: cid+='-2'
    used[cid]+=1; names.add(disp)
    z=zones.get(cid)
    REG.append({'id':cid,'name':disp,'raw':r['nombre'],'loc':r['localidad'],'prov':r['provincia'].replace(' Del ',' del '),'region':region,'liga':r['liga_origen'],'fed':r['federacion_origen'],'obs':r['observaciones'],'zone':(z[1] if z else None)})
# Patagónica: zonas conocidas por ANBariloche
for x in REG:
    if x['region']=='Patagónica' and x['zone']=='2': x['zone']='2'
# zonas: conocidas + generadas
byr=collections.defaultdict(list)
for x in REG: byr[x['region']].append(x)
for reg,L in byr.items():
    known=collections.defaultdict(list); rest=[]
    for x in L: (known[x['zone']].append(x) if x['zone'] else rest.append(x))
    rest.sort(key=lambda x:(x['prov'],slug(x['liga'] or x['fed']),x['loc']))
    k=len(rest); g=math.ceil(k/4) if k else 0; threes=g*4-k
    zs=[]; i=0
    for j in range(g):
        s=3 if j>=g-threes else 4; zs.append(rest[i:i+s]); i+=s
    n=0
    for zk in sorted(known): n+=1; [x.__setitem__('z',n) or x.__setitem__('zk',1) for x in known[zk]]
    for Z in zs:
        n+=1
        for x in Z: x['z']=n; x['zk']=0
for x in REG: x.pop('zone',None)
# afiliados directos
AM={'ARGENTINO':'argentino-de-rosario','ARMENIO':'deportivo-armenio','ARSENAL Fútbol Club':'arsenal-de-sarandi','BARRANCAS UMET Fútbol Club':'barrancas-fc','BROWN':'brown-de-adrogue','BUENOS AIRES CITY Football Club':'buenos-aires-city','CENTRAL CÓRDOBA':'central-cordoba-de-rosario','DEFENSORES DE CAMBACERES':'cambaceres','ESPAÑOL DE LA REPUBLICA ARGENTINA':'deportivo-espanol','ESTUDIANTES':'estudiantes-de-buenos-aires','FERRO CARRIL MIDLAND':'deportivo-midland','GENERAL LAMADRID':'lamadrid','GIMNASIA Y ESGRIMA DE LA PLATA':'gimnasia-y-esgrima-la-plata','ITALIANO':'sportivo-italiano','JUSTO JOSÉ DE URQUIZA':'j-j-urquiza','LAFERRERE':'deportivo-laferrere','LEANDRO N. ALEM':'l-n-alem','MERLO':'deportivo-merlo','MORÓN':'deportivo-moron','PARAGUAYO':'deportivo-paraguayo','RIESTRA Asociación de Fomento BARRIO COLON':'deportivo-riestra','SAN LORENZO DE ALMAGRO':'san-lorenzo','SAN MARTÍN':'san-martin-de-burzaco','Sportivo BARRACAS':'sportivo-barracas','TALLERES':'talleres-de-remedios-de-escalada','TÉMPERLEY':'temperley','VÉLEZ SÁRSFIELD':'velez-sarsfield','NEWELL\'S OLD BOYS':'newell-s-old-boys','SACACHISPAS Fútbol Club':'sacachispas','BOCA JUNIORS':'boca-juniors','CHACARITA JUNIORS':'chacarita-juniors','ARGENTINOS JUNIORS':'argentinos-juniors','RACING CLUB':'racing-club','RIVER PLATE':'river-plate','DEFENSA Y JUSTICIA':'defensa-y-justicia','ALMIRANTE BROWN':'almirante-brown'}
AMB={'PILAR':'Ambiguo: puede ser Real Pilar (Primera B) o Atlético Pilar (Promocional). Sin fusionar.','GENERAL MITRE':'Sin inscripción en divisiones 2026 cargadas. Se crea como club del catálogo.'}
ex=set(existing)|set(slug(x) for x in ext)
AF=[]
for r in af:
    n=r['nombre']; cid=AM.get(n) or (slug(n) if slug(n) in ex else None)
    note=AMB.get(n,'')
    if n=='PILAR': cid=None
    if n=='GENERAL MITRE': cid='general-mitre-sarandi'
    AF.append({'n':n,'loc':r['localidad'],'fi':r['futbol_interior_id'],'id':cid,'note':note})
miss=[a['n'] for a in AF if not a['id'] or (a['id'] not in ex and a['id']!='general-mitre-sarandi')]
print('afil sin match',miss)
CM={'SE Palmeiras':'palmeiras','FC Porto':'porto','Al Ahly FC':'al-ahly','Inter Miami CF':'inter-miami','Paris Saint-Germain':'paris-saint-germain','Atlético de Madrid':'atletico-de-madrid','Botafogo':'botafogo','Seattle Sounders FC':'seattle-sounders','FC Bayern München':'bayern-munchen','Auckland City FC':'auckland-city','CA Boca Juniors':'boca-juniors','SL Benfica':'benfica','CR Flamengo':'flamengo','Espérance Sportive de Tunis':'esperance-de-tunis','Chelsea FC':'chelsea','Los Angeles FC':'lafc','CA River Plate':'river-plate','Urawa Red Diamonds':'urawa-red-diamonds','CF Monterrey':'monterrey','FC Internazionale Milano':'inter','Fluminense FC':'fluminense','Borussia Dortmund':'borussia-dortmund','Ulsan HD':'ulsan-hd','Mamelodi Sundowns FC':'mamelodi-sundowns','Manchester City':'manchester-city','Wydad AC':'wydad','Al Ain FC':'al-ain','Juventus FC':'juventus','Real Madrid CF':'real-madrid','Al Hilal':'al-hilal','CF Pachuca':'pachuca','FC Salzburg':'salzburg'}
CW=[{'g':r['grupo'],'a':r['asociacion'],'conf':r['confederacion'],'n':r['nombre'],'id':CM[r['nombre']]} for r in cw]
print('cwc sin match',[c['n'] for c in CW if c['id'] not in ex])
# ligas y vínculos (archivos aparte)
LI=[]; idx={}
for i,r in enumerate(lg):
    idx[r['liga_id']]=i; m=re.search(r'cod=(\d+)',r['liga_url'])
    LI.append([r['liga_id'],r['liga'],r['sede'],r['provincia_liga'],r['region'],r['respaldo_afiliacion'],1 if r['homologacion_2026_fuente_url'] else 0,r['observaciones'],int(r['clubes_registrados']),r['liga_url']])
VK={'afiliado en directorio de liga':0,'integrante según despacho de afiliación':1,'participante según fuente local':2}
CL=[[idx[r['liga_id']],r['club_id_fuente'].replace('fi_club_',''),r['club'],r['localidad_club'],VK[r['vinculo_liga']]] for r in cl]
json.dump(LI,open('site/ligas.json','w'),ensure_ascii=False,separators=(',',':'))
json.dump(CL,open('datos/clubes_ligas.json','w'),ensure_ascii=False,separators=(',',':'))
regc=collections.Counter(x['region'] for x in REG)
COUNTS={'reg':len(REG),'regAfa':246,'regPorRegion':regc,'ligas':len(LI),'ligasPend':sum(1 for l in LI if not l[4]),'ligasHomol':sum(l[6] for l in LI),'vinculos':len(CL),'clubesDistintos':len(set(c[1] for c in CL if c[1])),'sinId':sum(1 for c in CL if not c[1]),'directos':len(AF),'cwc':len(CW),'ligasPorRegion':collections.Counter(l[4] or 'Por confirmar' for l in LI),'vincPorRegion':collections.Counter((LI[c[0]][4] or 'Por confirmar') for c in CL)}
open('src/data2.js','w').write('var DATA2 = '+json.dumps({'REG':REG,'AF':AF,'CW':CW,'FUS':FUS,'HOM':HOM,'COUNTS':COUNTS},ensure_ascii=False)+';\n')
print(regc, COUNTS['clubesDistintos'], COUNTS['sinId'])
import os; print(os.path.getsize('site/ligas.json'),os.path.getsize('datos/clubes_ligas.json'),os.path.getsize('src/data2.js'))
print([ (x['name'],x['z']) for x in REG if x['region']=='Pampeana Sur'][:6], [x['name'] for x in REG][:15])
