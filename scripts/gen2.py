import re,os,json,csv,unicodedata,collections,math
PK='node_modules/argentina-map-react/dist/'
def slug(s): s=unicodedata.normalize('NFD',s or ''); s=''.join(c for c in s if unicodedata.category(c)!='Mn').lower(); return re.sub(r'[^a-z0-9]+',' ',s).strip()
def unesc(s): return s.encode('latin1','backslashreplace').decode('unicode_escape') if '\\x' in s else s
def parse(f):
    s=open(f).read(); ds=dict(re.findall(r'var (d\d*) = `([^`]*)`',s))
    items=[(m.group(1),unesc(m.group(2)),ds[m.group(3) or 'd']) for m in re.finditer(r'id: "([^"]+)", name: "([^"]+)", d(?:: (d\d+))?',s)]
    return items,re.findall(r'viewBox: "([^"]+)"',s)[0]
def rings(d):
    out=[]
    for sub in re.findall(r'M[^M]*',d):
        pts=[tuple(map(float,p)) for p in re.findall(r'(-?[\d.]+)[ ,](-?[\d.]+)',sub)]
        if pts: out.append(pts)
    return out
def rdp(pts,eps):
    if len(pts)<4: return pts
    a,b=pts[0],pts[-1]; dx,dy=b[0]-a[0],b[1]-a[1]; L=math.hypot(dx,dy) or 1e-9
    i,dm=0,0
    for k in range(1,len(pts)-1):
        p=pts[k]; d=abs(dy*(p[0]-a[0])-dx*(p[1]-a[1]))/L if (dx or dy) else math.hypot(p[0]-a[0],p[1]-a[1])
        if d>dm: i,dm=k,d
    if dm>eps: return rdp(pts[:i+1],eps)[:-1]+rdp(pts[i:],eps)
    return [a,b]
def simp(d,eps,dec):
    out=[]; cx=cy=0; area=0; best=None
    for r in rings(d):
        s=rdp(r,eps)
        if len(s)<3: continue
        out.append('M'+'L'.join(f'{x:.{dec}f} {y:.{dec}f}'.replace('.0 ',' ') for x,y in s)+'Z')
        A=sum(s[i][0]*s[(i+1)%len(s)][1]-s[(i+1)%len(s)][0]*s[i][1] for i in range(len(s)))/2
        if best is None or abs(A)>abs(best[0]):
            if abs(A)>1e-9:
                n=len(s); cr=[s[i][0]*s[(i+1)%n][1]-s[(i+1)%n][0]*s[i][1] for i in range(n)]
                Cx=sum((s[i][0]+s[(i+1)%n][0])*cr[i] for i in range(n))/(6*A)
                Cy=sum((s[i][1]+s[(i+1)%n][1])*cr[i] for i in range(n))/(6*A)
                best=(A,Cx,Cy)
    return ''.join(out),(round(best[1],2),round(best[2],2)) if best else (0,0)
PCODE={'Ciudad de Buenos Aires':'02','Buenos Aires':'06','Catamarca':'10','Córdoba':'14','Corrientes':'18','Chaco':'22','Chubut':'26','Entre Ríos':'30','Formosa':'34','Jujuy':'38','La Pampa':'42','La Rioja':'46','Mendoza':'50','Misiones':'54','Neuquén':'58','Río Negro':'62','Salta':'66','San Juan':'70','San Luis':'74','Santa Cruz':'78','Santa Fe':'82','Santiago del Estero':'86','Tucumán':'90','Tierra del Fuego':'94'}
PS={slug(k):v for k,v in PCODE.items()}; PS['caba']='02'
it,vb=parse(PK+'index.cjs')
provs=[]
for _,name,d in it:
    sd,c=simp(d,0.45,1); provs.append([PCODE[name],name,sd,c[0],c[1]])
deps={}; DEPNAME={}
for p in sorted(os.listdir(PK+'departamentos')):
    items,v=parse(PK+f'departamentos/{p}/index.cjs'); code=items[0][0][:2]
    w=float(v.split()[2]); eps=w/900; dec=2 if w<20 else 1
    L=[]
    for i,n,d in items:
        sd,c=simp(d,eps,dec); L.append([i,n,sd,c[0],c[1]]); DEPNAME[i]=n
    deps[code]={'vb':v,'list':L}
json.dump({'vb':vb,'provs':provs,'deps':deps},open('site/mapa.json','w'),ensure_ascii=False,separators=(',',':'))
print('mapa KB',os.path.getsize('site/mapa.json')//1024, len(DEPNAME))
# localidades INDEC
src=open('node_modules/argentina-utils/dist/localidades-7L6QESZD.cjs').read()
LOC=[(a,unesc(b)) for a,b in re.findall(r'\["(\d{8})", "([^"]*)"\]',src)]
print('localidades',len(LOC))
IDX=collections.defaultdict(set)
for lid,n in LOC: IDX[(lid[:2],slug(n))].add(lid[:5])
DEPIDX=collections.defaultdict(set)
for i,n in DEPNAME.items(): DEPIDX[(i[:2],slug(n))].add(i)
ABBR={'s s de jujuy':'san salvador de jujuy','com rivadavia':'comodoro rivadavia','s f valle catamarca':'san fernando del valle de catamarca','s r n oran':'san ramon de la nueva oran','c casares':'carlos casares','s j metan':'san jose de metan','lib gral san martin ledesma':'libertador general san martin','sgo del estero':'santiago del estero','termas de rio hondo':'termas de rio hondo','rio mayo chubut':'rio mayo','carmen de patagones bs as':'carmen de patagones','villalonga bs as':'villalonga','pronunciamiento':'pronunciamiento','frias':'frias','quequen':'quequen','bolivar':'bolivar','pigue':'pigue','gualeguaychu':'gualeguaychu','parana':'parana','san nicolas':'san nicolas de los arroyos','junin':'junin','la plata':'la plata','zarate':'zarate','rio gallegos':'rio gallegos','monte grande pdo esteban echeverria':'monte grande','wilde pdo avellaneda':'wilde','el jaguel pdo esteban echeverria':'el jaguel'}
CABA={'la boca':'02028','nueva pompeya':'02028','boedo':'02035','liniers':'02063','la paternal':'02105','barracas':'02028','parque patricios':'02028','nunez':'02091','floresta':'02070','villa crespo':'02105','mataderos':'02063','caballito':'02042','agronomia':'02105','belgrano':'02091','villa soldati':'02056','parque avellaneda':'02063','villa devoto':'02077','villa lugano':'02056','villa urquiza':'02084','ciudad de buenos aires':None,'buenos aires':None}
def dept(loc,prov,sede=None):
    pc=PS.get(slug(prov))
    if not pc: return None,'pendiente'
    l=slug(loc); l=ABBR.get(l,l)
    if pc=='02' or (pc=='06' and l in CABA and CABA[l]):
        if l in CABA: return (CABA[l],'barrio de CABA') if CABA[l] else (None,'pendiente')
    for key in [l, l.replace('gral ','general '), l.replace('pto ','puerto ')]:
        s=IDX.get((pc,key))
        if s: return (sorted(s)[0],'localidad (INDEC)' if len(s)==1 else 'localidad repetida en la provincia (revisar)')
        s=DEPIDX.get((pc,key))
        if s: return sorted(s)[0],'nombre de departamento'
    if sede:
        d,h=dept(sede,prov)
        if d: return d,'sede de su liga'
    return None,'pendiente'
json.dump({'PCODE':PCODE},open('scripts/pcode.json','w'),ensure_ascii=False)
import pickle; pickle.dump((IDX,DEPIDX,DEPNAME,PCODE),open('scripts/geo.pkl','wb'))
# tests
for t in [('Laboulaye','Córdoba'),('Villa María','Córdoba'),('S.S. de Jujuy','Jujuy'),('La Boca','CABA'),('Rafaela','Santa Fe'),('Avellaneda','Buenos Aires'),('Sarandí','Buenos Aires'),('Florencio Varela','Buenos Aires'),('Mar del Plata','Buenos Aires')]:
    d,h=dept(*t); print(t, d, DEPNAME.get(d), h)
