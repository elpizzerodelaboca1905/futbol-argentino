import re,json,csv,pickle,unicodedata,collections,os,sys

IDX,DEPIDX,DEPNAME,PCODE=pickle.load(open('scripts/geo.pkl','rb'))
def slug(s): s=unicodedata.normalize('NFD',s or ''); s=''.join(c for c in s if unicodedata.category(c)!='Mn').lower(); return re.sub(r'[^a-z0-9]+',' ',s).strip()
def jsid(s): return slug(s).replace(' ','-')
PS={slug(k):v for k,v in PCODE.items()}; PS['caba']='02'
GBA={'sarandi':'Avellaneda','wilde':'Avellaneda','dock sud':'Avellaneda','isla maciel':'Avellaneda','gerli':'Lanús','remedios de escalada':'Lanús','valentin alsina':'Lanús','lanus':'Lanús','banfield':'Lomas de Zamora','temperley':'Lomas de Zamora','lomas de zamora':'Lomas de Zamora','adrogue':'Almirante Brown','burzaco':'Almirante Brown','claypole':'Almirante Brown','glew':'Almirante Brown','berazategui':'Berazategui','quilmes':'Quilmes','bernal':'Quilmes','ezeiza':'Ezeiza','tristan suarez':'Ezeiza','san justo':'La Matanza','isidro casanova':'La Matanza','laferrere':'La Matanza','ciudad evita':'La Matanza','tapiales':'La Matanza','villa raffo':'Tres de Febrero','villa sarmiento':'Morón','caseros':'Tres de Febrero','jose ingenieros':'Tres de Febrero','munro':'Vicente López','florida':'Vicente López','los polvorines':'Malvinas Argentinas','san miguel':'San Miguel','libertad':'Merlo','merlo':'Merlo','parque san martin':'Merlo','villa lynch':'General San Martín','loma hermosa':'Tres de Febrero','villa ballester':'General San Martín','jose leon suarez':'General San Martín','villa maipu':'General San Martín','ingeniero maschwitz':'Escobar','belen de escobar':'Escobar','benavidez':'Tigre','victoria':'San Fernando','esteban echeverria':'Esteban Echeverría','monte grande':'Esteban Echeverría','el jaguel':'Esteban Echeverría','moron':'Morón','ituzaingo':'Ituzaingó','san isidro':'San Isidro','pilar':'Pilar','florencio varela':'Florencio Varela','san juan bautista ex florencio varela':'Florencio Varela','ensenada':'Ensenada','berisso':'Berisso','marcos paz':'Marcos Paz','general rodriguez':'General Rodríguez','canuelas':'Cañuelas','lujan':'Luján','jauregui':'Luján','campana':'Campana','zarate':'Zárate','mercedes':'Mercedes','lobos':'Lobos','brandsen':'Brandsen','muniz':'San Miguel','tortuguitas':'Malvinas Argentinas','uribelarrea':'Cañuelas','los hornos':'La Plata','gonnet':'La Plata','alejandro korn':'San Vicente','avellaneda':'Avellaneda','la plata':'La Plata','tigre':'Tigre','junin':'Junín','adolfo sourdeaux':'Malvinas Argentinas','adolfo soudeaux':'Malvinas Argentinas','ranelagh':'Berazategui','villa urquiza':None}
CABA={'la boca':'02028','nueva pompeya':'02028','boedo':'02035','liniers':'02063','la paternal':'02105','barracas':'02028','parque patricios':'02028','nunez':'02091','floresta':'02070','villa crespo':'02105','mataderos':'02063','caballito':'02042','agronomia':'02105','belgrano':'02091','villa soldati':'02056','parque avellaneda':'02063','villa devoto':'02077','villa lugano':'02056','villa urquiza':'02084'}
ABBR={'s s de jujuy':'san salvador de jujuy','com rivadavia':'comodoro rivadavia','comrivadavia':'comodoro rivadavia','s f valle catamarca':'san fernando del valle de catamarca','s r n oran':'san ramon de la nueva oran','c casares':'carlos casares','s j metan':'san jose de metan','lib gral san martin ledesma':'libertador general san martin','sgo del estero':'santiago del estero','rio mayo chubut':'rio mayo','carmen de patagones bs as':'carmen de patagones','villalonga bs as':'villalonga','san nicolas':'san nicolas de los arroyos','monte grande pdo esteban echeverria':'monte grande','wilde pdo avellaneda':'wilde','el jaguel pdo esteban echeverria':'el jaguel','bariloche':'san carlos de bariloche','rio cuarto':'rio cuarto','s m de tucuman':'san miguel de tucuman','santiago del estero':'santiago del estero','santa rosa':'santa rosa','general pico':'general pico','neuquen':'neuquen','cutral co':'cutral co'}
MAN={'ingeniero white':('06','Bahía Blanca'),'valeria del mar':('06','Pinamar'),'quequen':('06','Necochea'),'nicanor otamendi':('06','General Alvarado'),'carmen de patagones':('06','Patagones'),'villalonga':('06','Patagones'),'rio mayo':('26','Río Senguer'),'mar del tuyu':('06','La Costa'),'general madariaga':('06','General Juan Madariaga'),'nueve de julio':('06','9 de Julio'),'veinticinco de mayo':('06','25 de Mayo'),'salvador mazza':('66','General José de San Martín'),'j j castelli':('22','General Güemes'),'villa krause':('70','Rawson'),'media agua':('70','Sarmiento'),'palmira':('50','San Martín'),'gobernador virasoro':('18','Santo Tomé'),'san pedro de jujuy':('38','San Pedro'),'suardi':('82','San Cristóbal'),'colonia silvio pellico':('14','General San Martín'),'eugenio bustos':('50','San Carlos'),'corral de bustos':('14','Marcos Juárez'),'villa general san martin':('70','Albardón'),'san antonio de paclin':('10','Paclín'),'villa de poman':('10','Pomán')}
NUM={'nueve':'9','veinticinco':'25','nueve de julio':'9 de julio','tres arroyos':'tres arroyos'}
LOCS=collections.defaultdict(list)
for (pc,n),ds in IDX.items(): LOCS[pc].append((n,ds))
def dept(loc,prov,sede=None,club_in_caba=False):
    pc=PS.get(slug(prov))
    l=slug(loc); l=ABBR.get(l,l)
    if l in MAN:
        p2,dn=MAN[l]; s=DEPIDX.get((p2,slug(dn)))
        if s: return sorted(s)[0],'tabla manual de localidades'
    r=_dept(loc,prov,club_in_caba)
    if r[0] or not pc or not l: 
        if r[0] or not sede: return r
    if pc and l and not r[0]:
        hits=set()
        for n,ds in LOCS[pc]:
            if len(l)>=5 and (n.startswith(l+' ') or n.endswith(' '+l) or l.startswith(n+' ')): hits|=ds
        if len(hits)==1: return hits.pop(),'localidad aproximada (revisar)'
    if sede:
        d,h=dept(sede,prov)
        if d: return d,'sede de su liga'
    return None,'pendiente'
def _dept(loc,prov,club_in_caba=False):
    pc=PS.get(slug(prov))
    l=slug(loc); l=ABBR.get(l,l)
    if l in CABA and (pc in ('02','06') or club_in_caba): return CABA[l],'barrio de CABA'
    if not pc: return None,'pendiente'
    if pc=='06' and l in GBA and GBA[l]:
        s=DEPIDX.get(('06',slug(GBA[l])))
        if s: return sorted(s)[0],'localidad del conurbano → partido'
    for key in [l,l.replace('gral ','general '),l.replace('pto ','puerto '),re.sub(r'^villa ','',l)]:
        s=IDX.get((pc,key))
        if s: return sorted(s)[0],('localidad (INDEC)' if len(s)==1 else 'localidad repetida en la provincia (revisar)')
        s=DEPIDX.get((pc,key))
        if s: return sorted(s)[0],'nombre de departamento'
    return None,'pendiente'
# --- clubes existentes
src=open('src/data.js').read()
PROVN=dict(re.findall(r"(\w+): '([^']+)'",re.search(r"const PROV = \{(.*?)\};",src).group(1)))
arg=re.search(r"const ARG = `(.*?)`;",src,re.S).group(1).strip().split('\n')
D2=json.loads(open('src/data2.js').read()[len('var DATA2 = '):-2])
EX=[]
for l in arg:
    p=l.split(';'); EX.append({'id':jsid(p[2]),'name':p[2],'city':p[3],'prov':PROVN.get(p[4],p[4]),'alias':[]})
for x in D2['REG']: EX.append({'id':x['id'],'name':x['name'],'city':x['loc'],'prov':x['prov'],'alias':[x['raw']]})
EX.append({'id':'general-mitre-sarandi','name':'General Mitre','city':'Sarandí','prov':'Buenos Aires','alias':['GENERAL MITRE']})
FI={a['id']:a['fi'] for a in D2['AF'] if a['id']}
DEPT={}; how=collections.Counter()
for c in EX:
    d,h=dept(c['city'],c['prov'],club_in_caba=c['prov']=='CABA')
    DEPT[c['id']]=[d,h]; how[h]+=1
print('existentes',how)
print([ (c['name'],c['city'],c['prov']) for c in EX if not DEPT[c['id']][0]][:40])
# --- ligas y clubes locales
LG=json.load(open('site/ligas.json')); CL=json.load(open('datos/clubes_ligas.json'))
SMALL={'de','del','la','las','los','el','y','e'}
def title(n):
    out=[]
    for i,w in enumerate(n.split()):
        lw=w.lower()
        if re.fullmatch(r'[A-ZÁÉÍÓÚÑ]{1,4}\.?',w) and len(w)<=3 and lw not in SMALL and lw not in ('san','sol','uno','ola','oro','luz','rio','mar','sur','paz'): out.append(w.replace('.','')); continue
        out.append(lw if (lw in SMALL and i>0) else lw[:1].upper()+lw[1:])
    return ' '.join(out)
key=lambda pc,n,c:(pc,slug(n),slug(c))
EXK={}
for c in EX:
    pc=PS.get(slug(c['prov']));
    for n in [c['name']]+c['alias']: EXK.setdefault(key(pc,title(n),c['city']),c['id'])
FIX={v:k for k,v in FI.items()}
groups=collections.OrderedDict()
for i,(li,fi,name,loc,vk) in enumerate(CL):
    k=('fi',fi) if fi else ('n',li,slug(name))
    g=groups.setdefault(k,{'fi':fi,'name':name,'loc':loc,'ligas':[],'vk':vk})
    if li not in g['ligas']: g['ligas'].append(li)
    if not g['loc'] and loc: g['loc']=loc
names=collections.Counter(slug(title(g['name'])) for g in groups.values())
exnames=set(slug(c['name']) for c in EX)|set(slug(n) for n in re.findall(r"'([^']+)'",re.search(r"const EXT = \{(.*?)\};",src,re.S).group(1)))
OUT=[]; LINK=[]; usedids=set(c['id'] for c in EX); hc=collections.Counter()
for g in groups.values():
    L=LG[g['ligas'][0]]; prov=L[3]; pc=PS.get(slug(prov))
    t=title(g['name'])
    m=FIX.get(g['fi']) or EXK.get(key(pc,t,g['loc']))
    d,h=dept(g['loc'],prov,sede=L[2])
    if m:
        LINK.append([m,g['ligas'],g['fi']]); continue
    disp=t if names[slug(t)]==1 and slug(t) not in exnames else f"{t} ({g['loc'] or L[2].title()})"
    cid=('fi-'+g['fi']) if g['fi'] else 'loc-'+jsid(t+' '+L[1])
    while cid in usedids: cid+='-2'
    usedids.add(cid); hc[h]+=1
    OUT.append([cid,disp,g['loc'],prov,L[4],g['fi'],d,h,g['ligas'],g['name']])
print('locales',len(OUT),'vinculados a existentes',len(LINK),hc)
json.dump({'clubs':OUT,'links':LINK},open('site/clubes_locales.json','w'),ensure_ascii=False,separators=(',',':'))
# ligas con departamento de sede
LGD=[]
for L in LG:
    d,h=dept(L[2],L[3]); LGD.append(d)
json.dump({'sedeDept':LGD},open('scripts/ligas_dept.json','w'))
print('ligas sin depto',sum(1 for d in LGD if not d),[ (L[1],L[2],L[3]) for L,d in zip(LG,LGD) if not d][:15])
s=open('src/data2.js').read(); D2['DEPT']=DEPT; D2['LIGADEPT']=LGD; D2['PCODE']=PCODE; D2['DEPN']=DEPNAME
open('src/data2.js','w').write('var DATA2 = '+json.dumps(D2,ensure_ascii=False)+';\n')
print('KB',os.path.getsize('site/clubes_locales.json')//1024)
lab=[o for o in OUT if 81 in [0] ]
