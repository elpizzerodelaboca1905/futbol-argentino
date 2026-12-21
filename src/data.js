/* ===== Datos base: temporada 2026 ===== */
var DATA = (function () {
  const PROV = { CABA: 'CABA', BA: 'Buenos Aires', CBA: 'Córdoba', SF: 'Santa Fe', ER: 'Entre Ríos', MZA: 'Mendoza', SJ: 'San Juan', SL: 'San Luis', TUC: 'Tucumán', SDE: 'Santiago del Estero', SAL: 'Salta', JUJ: 'Jujuy', CHA: 'Chaco', FOR: 'Formosa', MIS: 'Misiones', COR: 'Corrientes', LP: 'La Pampa', RN: 'Río Negro', NQN: 'Neuquén', CHU: 'Chubut', CAT: 'Catamarca', LR: 'La Rioja', SC: 'Santa Cruz', TDF: 'Tierra del Fuego' };
  const PROV_REG = { CABA: 'AMBA', BA: 'AMBA', CBA: 'Centro', SF: 'Litoral Sur', ER: 'Litoral Sur', MZA: 'Cuyo', SJ: 'Cuyo', SL: 'Cuyo', TUC: 'Norte', SDE: 'Norte', SAL: 'Norte', JUJ: 'Norte', CAT: 'Norte', LR: 'Norte', CHA: 'Litoral Norte', FOR: 'Litoral Norte', MIS: 'Litoral Norte', COR: 'Litoral Norte', LP: 'Pampeana Sur', RN: 'Patagónica', NQN: 'Patagónica', CHU: 'Patagónica', SC: 'Patagónica', TDF: 'Patagónica' };
  const REGIONS = ['Centro', 'Cuyo', 'Litoral Norte', 'Litoral Sur', 'Norte', 'Pampeana Norte', 'Pampeana Sur', 'Patagónica'];

  const SRC = {
    prom26: { label: 'Wikipedia (fuente AFA) · Liga Profesional 2026: tabla de descenso por promedios e interzonales', url: 'https://en.wikipedia.org/wiki/2026_AFA_Liga_Profesional_de_F%C3%BAtbol' },
    lpf27w: { label: 'Wikipedia · Campeonato de Primera División 2027 (sistema de disputa)', url: 'https://es.wikipedia.org/wiki/Campeonato_de_Primera_Divisi%C3%B3n_2027_(Argentina)' },
    lpf27: { label: 'Buenos Aires Herald · AFA aprueba el formato de 30 equipos en tabla única (2027)', url: 'https://buenosairesherald.com/sports/football/afa-approves-new-30-team-round-robin-format-for-argentine-league' },
    lpf27b: { label: 'El Sol · La Liga Profesional confirmó el nuevo formato para 2027', url: 'https://www.elsol.com.ar/deportes/la-liga-profesional-confirmo-el-nuevo-formato-del-futbol-argentino-para-2027/' },
    tdc: { label: 'Wikipedia · Trofeo de Campeones de la Liga Profesional', url: 'https://es.wikipedia.org/wiki/Trofeo_de_Campeones_de_la_Liga_Profesional' },
    supa: { label: 'Wikipedia · Supercopa Argentina', url: 'https://es.wikipedia.org/wiki/Supercopa_Argentina' },
    supi: { label: 'Wikipedia · Supercopa Internacional', url: 'https://es.wikipedia.org/wiki/Supercopa_Internacional' },
    recc: { label: 'Wikipedia · Recopa de Campeones (pendiente de confirmación)', url: 'https://es.wikipedia.org/wiki/Recopa_de_Campeones' },
    afa_pn: { label: 'AFA · Boletín Especial 6823, Reglamento Primera Nacional 2026', url: 'https://assets1.afa.com.ar/2026/Lau/Boletin-Especial-6823---Reglamento-del-Campeonato-de-Primera-Nacional-2026.pdf' },
    afa_ca: { label: 'AFA · Boletín Especial 6812, Copa Argentina (clasificación)', url: 'https://assets1.afa.com.ar/2025/Boletin-Especial-6812---Clasificacion-y-Sistema-de-Disputa-Copa-Argentina-2027.pdf' },
    p442: { label: '442 Perfil · Fútbol argentino 2026 al detalle (LPF, PN, B, C)', url: 'https://442.perfil.com/noticias/futbol/futbol-argentino-2026-al-detalles-liga-profesional-ascenso-equipo-de-la-familia-de-lionel-messi.phtml' },
    andino: { label: 'Sitio Andino · Zonas Primera Nacional 2026', url: 'https://www.sitioandino.com.ar/andino-sports/cuando-debutan-el-tomba-y-maipu-la-primera-nacional-2026-n5714391' },
    uno: { label: 'Diario UNO · Zonas Federal A 2026 (Consejo Federal)', url: 'https://www.diariouno.com.ar/ovacion/futbol/los-rivales-huracan-las-heras-atletico-san-martin-y-fadep-el-torneo-federal-2026-n1529756' },
    infobae: { label: 'Infobae · Promocional Amateur 2026, zonas y formato', url: 'https://www.infobae.com/deportes/2026/04/22/mandarina-control-orientado-y-buenos-aires-city-los-nuevos-clubes-del-torneo-promocional-amateur-que-brindara-un-ascenso-a-la-primera-c/' },
    mdp: { label: 'La Capital MdP · Regional Amateur 2026, Región Pampeana Sur', url: 'https://www.lacapitalmdp.com/quilmes-y-deportivo-norte-tienen-fixture-y-formato-para-el-regional-amateur/' },
    misiones: { label: 'Misiones Online · Regional Amateur 2026, Litoral Norte', url: 'https://misionesonline.net/?p=6860' },
    bariloche: { label: 'ANBariloche · Regional Amateur 2026, Patagónica (Lifuba)', url: 'https://www.anbariloche.com.ar/noticias/2026/07/22/111895-tres-equipos-de-bariloche-iran-por-el-sueno-del-federal-a-en-el-regional-amateur' },
    adi: { label: 'Ascenso del Interior (citado por LM Neuquén) · Regional 2026', url: 'https://www.lmneuquen.com/deportes/novedades-y-mas-ascensos-los-que-jueguen-el-regional-amateur-n1246793' },
    tai: { label: 'Cadena 3 · Torneo Argentino del Interior 2027', url: 'https://www.cadena3.com/noticia/deportes/detalles-del-nuevo-torneo-argentino-del-interior-ascensos-y-estructura_527079' },
    espn_lib: { label: 'ESPN · Clasificados Libertadores 2026', url: 'https://espndeportes.espn.com/futbol/copa-libertadores/nota/_/id/15261506/los-clasificados-a-la-libertadores-2026' },
    fifa_ic: { label: 'FIFA+ · Copa Intercontinental 2025', url: 'https://www.plus.fifa.com/en/showcase/1c8ec406-11b3-4935-a95d-c83849fdd9b0' },
    lib26: { label: 'Telemundo · Final Libertadores 2026', url: 'https://www.telemundo.com/deportes/deportes-noticias/palmeiras-es-campeon-de-la-copa-libertadores-2026-tras-vencer-a-estudi-rcna611720' },
    adi_lista: { label: 'Ascenso del Interior · Listado final Regional 2026 (245 habilitados)', url: 'https://www.ascensodelinterior.com.ar/noticias/36571/listado-con-242-equipos-habilitados-para-disputar-el-torneo-regional-federal-amateur-2026/' },
    adi_fixture: { label: 'Ascenso del Interior · Fixture Regional 2026', url: 'https://www.ascensodelinterior.com.ar/noticias/36626/el-fixture-del-torneo-regional-2026/' },
    afa_reg: { label: 'AFA · Lanzamiento Regional 2026 (246 clubes)', url: 'https://www.afa.com.ar/es/posts/torneo-regional-federal-amateur-2026' },
    fi_dir: { label: 'Fútbol Interior · Afiliados directos AFA (2 páginas)', url: 'https://www.futbolinterior.com.ar/escudos/ppal/afa.php?cod=a&id=1' },
    fifa_cwc: { label: 'FIFA · Mundial de Clubes 2025, grupos oficiales', url: 'https://www.fifa.com/en/tournaments/mens/club-world-cup/usa-2025/articles/teams-dates-venue-groups-draw-matches-tickets' },
    fi_ligas: { label: 'Fútbol Interior · Directorio provincial de ligas', url: 'https://www.futbolinterior.com.ar/escudos/ppal/interior2.php?cod2=5' },
    homol: { label: 'Ascenso del Interior · Ligas homologadas al 29/07/2026', url: 'https://www.ascensodelinterior.com.ar/noticias/36342/listado-de-ligas-y-federaciones-homologadas-al-dia-29-de-julio-de-2026' },
    art41: { label: 'AFA · Reglamento Consejo Federal, art. 41 (regionalización)', url: 'https://assets1.afa.com.ar/Banners/Boletin-6586-Complementario-01-x-Reglamento-General-Consejo-Federal-1.pdf#page=16' },
    ic26: { label: '442 Perfil · Derbi de las Américas 2026', url: 'https://442.perfil.com/noticias/futbol/palmeiras-y-toluca-por-la-copa-intercontinental-derbi-de-las-americas.phtml' }
  };

  // div;zona;Nombre;Ciudad;PROV;región opcional;fuente
  const ARG = `
lpf;A;Boca Juniors;La Boca;CABA
lpf;A;Central Córdoba;Santiago del Estero;SDE
lpf;A;Defensa y Justicia;Florencio Varela;BA
lpf;A;Deportivo Riestra;Nueva Pompeya;CABA
lpf;A;Estudiantes de La Plata;La Plata;BA
lpf;A;Gimnasia y Esgrima de Mendoza;Mendoza;MZA
lpf;A;Independiente;Avellaneda;BA
lpf;A;Instituto;Córdoba;CBA
lpf;A;Lanús;Lanús;BA
lpf;A;Newell's Old Boys;Rosario;SF
lpf;A;Platense;Florida;BA
lpf;A;San Lorenzo;Boedo;CABA
lpf;A;Talleres;Córdoba;CBA
lpf;A;Unión;Santa Fe;SF
lpf;A;Vélez Sarsfield;Liniers;CABA
lpf;B;Aldosivi;Mar del Plata;BA;Pampeana Sur
lpf;B;Argentinos Juniors;La Paternal;CABA
lpf;B;Atlético Tucumán;San Miguel de Tucumán;TUC
lpf;B;Banfield;Banfield;BA
lpf;B;Barracas Central;Barracas;CABA
lpf;B;Belgrano;Córdoba;CBA
lpf;B;Estudiantes de Río Cuarto;Río Cuarto;CBA
lpf;B;Gimnasia y Esgrima La Plata;La Plata;BA
lpf;B;Huracán;Parque Patricios;CABA
lpf;B;Independiente Rivadavia;Mendoza;MZA
lpf;B;River Plate;Núñez;CABA
lpf;B;Racing Club;Avellaneda;BA
lpf;B;Rosario Central;Rosario;SF
lpf;B;Sarmiento;Junín;BA;Pampeana Norte
lpf;B;Tigre;Victoria;BA
pn;A;Acassuso;San Isidro;BA
pn;A;All Boys;Floresta;CABA
pn;A;Almirante Brown;Isidro Casanova;BA
pn;A;Central Norte;Salta;SAL
pn;A;Chaco For Ever;Resistencia;CHA
pn;A;Ciudad de Bolívar;Bolívar;BA;Pampeana Sur
pn;A;Colón;Santa Fe;SF
pn;A;Defensores de Belgrano;Núñez;CABA
pn;A;Deportivo Madryn;Puerto Madryn;CHU
pn;A;Deportivo Morón;Morón;BA
pn;A;Estudiantes de Buenos Aires;Caseros;BA
pn;A;Ferro Carril Oeste;Caballito;CABA
pn;A;Godoy Cruz;Godoy Cruz;MZA
pn;A;Los Andes;Lomas de Zamora;BA
pn;A;Atlético Mitre;Santiago del Estero;SDE
pn;A;Racing de Córdoba;Córdoba;CBA
pn;A;San Miguel;Los Polvorines;BA
pn;A;San Telmo;Isla Maciel;BA
pn;B;Agropecuario;Carlos Casares;BA;Pampeana Norte
pn;B;Almagro;José Ingenieros;BA
pn;B;Atlanta;Villa Crespo;CABA
pn;B;Atlético de Rafaela;Rafaela;SF
pn;B;Chacarita Juniors;Villa Maipú;BA
pn;B;Colegiales;Munro;BA
pn;B;Deportivo Maipú;Maipú;MZA
pn;B;Gimnasia y Esgrima de Jujuy;San Salvador de Jujuy;JUJ
pn;B;Gimnasia y Tiro;Salta;SAL
pn;B;Güemes;Santiago del Estero;SDE
pn;B;Deportivo Midland;Libertad;BA
pn;B;Nueva Chicago;Mataderos;CABA
pn;B;Patronato;Paraná;ER
pn;B;Quilmes;Quilmes;BA
pn;B;San Martín de San Juan;San Juan;SJ
pn;B;San Martín de Tucumán;San Miguel de Tucumán;TUC
pn;B;Temperley;Temperley;BA
pn;B;Tristán Suárez;Tristán Suárez;BA
b;-;Argentino de Merlo;Merlo;BA
b;-;Argentino de Quilmes;Quilmes;BA
b;-;Arsenal de Sarandí;Sarandí;BA
b;-;Brown de Adrogué;Adrogué;BA
b;-;Camioneros;Esteban Echeverría;BA
b;-;Comunicaciones;Agronomía;CABA
b;-;Defensores Unidos;Zárate;BA
b;-;Deportivo Laferrere;Laferrere;BA
b;-;Deportivo Armenio;Ingeniero Maschwitz;BA
b;-;Deportivo Merlo;Merlo;BA
b;-;Dock Sud;Dock Sud;BA
b;-;Excursionistas;Belgrano;CABA
b;-;Flandria;Jáuregui;BA
b;-;Ituzaingó;Ituzaingó;BA
b;-;Liniers;San Justo;BA
b;-;Real Pilar;Pilar;BA
b;-;San Martín de Burzaco;Burzaco;BA
b;-;Sportivo Italiano;Ciudad Evita;BA
b;-;Talleres de Remedios de Escalada;Remedios de Escalada;BA
b;-;UAI Urquiza;Villa Lynch;BA
b;-;Villa Dálmine;Campana;BA
b;-;Villa San Carlos;Berisso;BA
c;A;Argentino de Rosario;Rosario;SF;AMBA
c;A;Berazategui;Berazategui;BA
c;A;Centro Español;Villa Raffo;BA
c;A;Cambaceres;Ensenada;BA
c;A;Deportivo Paraguayo;Marcos Paz;BA
c;A;Estrella del Sur;;BA
c;A;J. J. Urquiza;Loma Hermosa;BA
c;A;Juventud Unida;San Miguel;BA
c;A;L. N. Alem;General Rodríguez;BA
c;A;Lugano;Tapiales;BA
c;A;Mercedes;Mercedes;BA
c;A;Puerto Nuevo;Campana;BA
c;A;Sacachispas;Villa Soldati;CABA
c;A;Victoriano Arenas;Valentín Alsina;BA
c;B;Atlas;General Rodríguez;BA
c;B;Cañuelas;Cañuelas;BA
c;B;Central Ballester;José León Suárez;BA
c;B;Central Córdoba de Rosario;Rosario;SF;AMBA
c;B;Claypole;Claypole;BA
c;B;Deportivo Español;Parque Avellaneda;CABA
c;B;El Porvenir;Gerli;BA
c;B;Fénix;Pilar;BA
c;B;Lamadrid;Villa Devoto;CABA
c;B;Leones de Rosario;Rosario;SF;AMBA
c;B;Luján;Luján;BA
c;B;Muñiz;Muñiz;BA
c;B;Sportivo Barracas;Barracas;CABA
c;B;Yupanqui;Villa Lugano;CABA
prom;A;Náutico Hacoaj;Tigre;BA
prom;A;Estrella de Berisso;Berisso;BA
prom;A;Provincial de Lobos;Lobos;BA
prom;A;Atlético Pilar;Pilar;BA
prom;A;Defensores de Glew;Glew;BA
prom;A;SAT;;BA
prom;A;Juventud de Bernal;Bernal;BA
prom;A;Deportivo Metalúrgico;;BA
prom;B;Control Orientado;Benavídez;BA
prom;B;Everton de La Plata;La Plata;BA
prom;B;Las Mandarinas;Brandsen;BA
prom;B;Belgrano de Zárate;Zárate;BA
prom;B;Alumni de Los Hornos;Los Hornos;BA
prom;B;Barrancas FC;;BA
prom;B;Buenos Aires City;;BA
prom;B;Ezeiza FC;Ezeiza;BA
prom;B;Uribelarrea FC;Uribelarrea;BA
fa;1;El Linqueño;Lincoln;BA;Pampeana Norte
fa;1;Gimnasia y Esgrima de Chivilcoy;Chivilcoy;BA;Pampeana Norte
fa;1;Independiente de Chivilcoy;Chivilcoy;BA;Pampeana Norte
fa;1;Douglas Haig;Pergamino;BA;Pampeana Norte
fa;1;Escobar FC;Belén de Escobar;BA;Pampeana Norte
fa;1;Defensores de Belgrano de Villa Ramallo;Villa Ramallo;BA;Pampeana Norte
fa;1;Gimnasia y Esgrima de Concepción del Uruguay;Concepción del Uruguay;ER
fa;1;Sportivo Las Parejas;Las Parejas;SF
fa;1;9 de Julio de Rafaela;Rafaela;SF
fa;1;Sportivo Belgrano;San Francisco;CBA
fa;2;Juventud Antoniana;Salta;SAL
fa;2;Tucumán Central;San Miguel de Tucumán;TUC
fa;2;San Martín de Formosa;Formosa;FOR
fa;2;Sol de América;Formosa;FOR
fa;2;Sarmiento de Resistencia;Resistencia;CHA
fa;2;Defensores de Puerto Vilelas;Puerto Vilelas;CHA
fa;2;Sarmiento de La Banda;La Banda;SDE
fa;2;Bartolomé Mitre;Posadas;MIS
fa;2;Boca Unidos;Corrientes;COR
fa;3;Cipolletti;Cipolletti;RN
fa;3;Deportivo Rincón;Rincón de los Sauces;NQN
fa;3;Huracán Las Heras;Las Heras;MZA
fa;3;Atlético San Martín;San Martín;MZA
fa;3;FADEP;Mendoza;MZA
fa;3;Juventud Unida Universitario;San Luis;SL
fa;3;Costa Brava;General Pico;LP
fa;3;Atenas de Río Cuarto;Río Cuarto;CBA
fa;3;Deportivo Argentino de Monte Maíz;Monte Maíz;CBA
fa;4;Germinal;Rawson;CHU
fa;4;Guillermo Brown;Puerto Madryn;CHU
fa;4;Sol de Mayo;Viedma;RN
fa;4;Olimpo;Bahía Blanca;BA;Pampeana Sur
fa;4;Villa Mitre;Bahía Blanca;BA;Pampeana Sur
fa;4;Santamarina;Tandil;BA;Pampeana Sur
fa;4;Círculo Deportivo;Nicanor Otamendi;BA;Pampeana Sur
fa;4;Alvarado;Mar del Plata;BA;Pampeana Sur
fa;4;Kimberley;Mar del Plata;BA;Pampeana Sur
`;
  const DIV_SRC = { lpf: 'p442', pn: 'andino', b: 'p442', c: 'p442', prom: 'infobae', fa: 'uno' };

  // Clubes extranjeros (rivales). Participación 2026 no verificada: catálogo de demostración.
  const EXT = {
    BRA: ['Flamengo', 'Palmeiras', 'Botafogo', 'Fluminense', 'São Paulo', 'Corinthians', 'Atlético Mineiro', 'Internacional', 'Grêmio', 'Cruzeiro', 'Fortaleza', 'Bahia', 'Vasco da Gama', 'Bragantino', 'Santos', 'Mirassol', 'Vitória'],
    URU: ['Peñarol', 'Nacional (URU)', 'Defensor Sporting', 'Liverpool (URU)', 'Danubio', 'Boston River', 'Racing (URU)', 'Montevideo Wanderers', 'Cerro Largo'],
    PAR: ['Olimpia', 'Cerro Porteño', 'Libertad', 'Guaraní (PAR)', 'Nacional (PAR)', 'Sportivo Luqueño', 'Sportivo Trinidense', '2 de Mayo', 'Sportivo Ameliano'],
    CHI: ['Colo-Colo', 'Universidad de Chile', 'Universidad Católica', 'Palestino', 'Coquimbo Unido', 'Everton (CHI)', 'Cobresal', 'Huachipato', 'Ñublense'],
    COL: ['Atlético Nacional', 'Millonarios', 'América de Cali', 'Junior', 'Independiente Santa Fe', 'Deportes Tolima', 'Independiente Medellín', 'Once Caldas', 'Deportivo Cali'],
    ECU: ['LDU Quito', 'Independiente del Valle', 'Barcelona SC', 'Emelec', 'Aucas', 'Universidad Católica (ECU)', 'Deportivo Cuenca', 'El Nacional', 'Orense', 'Macará'],
    PER: ['Universitario', 'Alianza Lima', 'Sporting Cristal', 'Melgar', 'Cienciano', 'Cusco FC', 'Alianza Atlético', 'Sport Huancayo', 'ADT'],
    BOL: ['Bolívar', 'The Strongest', 'Always Ready', 'Blooming', 'San Antonio Bulo Bulo', 'Nacional Potosí', 'Oriente Petrolero', 'Wilstermann', 'Aurora'],
    VEN: ['Caracas', 'Deportivo Táchira', 'Monagas', 'Carabobo', 'Academia Puerto Cabello', 'Universidad Central', 'Metropolitanos', 'Deportivo La Guaira'],
    ESP: ['Real Madrid', 'Barcelona', 'Atlético de Madrid'], ENG: ['Manchester City', 'Liverpool', 'Arsenal', 'Chelsea'], GER: ['Bayern München', 'Borussia Dortmund'], FRA: ['Paris Saint-Germain'], ITA: ['Inter', 'Juventus', 'Milan', 'Napoli'], POR: ['Benfica', 'Porto', 'Sporting CP'], AUT: ['Salzburg'], NED: ['Ajax', 'PSV'],
    MEX: ['Cruz Azul', 'Monterrey', 'Pachuca', 'Club América', 'Tigres UANL', 'Toluca'], USA: ['Seattle Sounders', 'LAFC', 'Inter Miami', 'Columbus Crew'],
    KSA: ['Al Hilal', 'Al Ahli', 'Al Nassr'], JPN: ['Urawa Red Diamonds', 'Kawasaki Frontale'], KOR: ['Ulsan HD'], UAE: ['Al Ain'], CHN: ['Shanghai Port'],
    EGY: ['Al Ahly', 'Pyramids', 'Zamalek'], TUN: ['Espérance de Tunis'], RSA: ['Mamelodi Sundowns'], MAR: ['Wydad', 'RS Berkane'],
    NZL: ['Auckland City'], NCL: ['Hienghène Sport']
  };
  const CONF = { BRA: 'CONMEBOL', URU: 'CONMEBOL', PAR: 'CONMEBOL', CHI: 'CONMEBOL', COL: 'CONMEBOL', ECU: 'CONMEBOL', PER: 'CONMEBOL', BOL: 'CONMEBOL', VEN: 'CONMEBOL', ARG: 'CONMEBOL', ESP: 'UEFA', ENG: 'UEFA', GER: 'UEFA', FRA: 'UEFA', ITA: 'UEFA', POR: 'UEFA', AUT: 'UEFA', NED: 'UEFA', MEX: 'CONCACAF', USA: 'CONCACAF', KSA: 'AFC', JPN: 'AFC', KOR: 'AFC', UAE: 'AFC', CHN: 'AFC', EGY: 'CAF', TUN: 'CAF', RSA: 'CAF', MAR: 'CAF', NZL: 'OFC', NCL: 'OFC' };
  const BASE_R = { BRA: 76, URU: 66, PAR: 65, CHI: 64, COL: 67, ECU: 66, PER: 62, BOL: 58, VEN: 56, ESP: 88, ENG: 88, GER: 85, FRA: 87, ITA: 84, POR: 80, AUT: 75, NED: 78, MEX: 73, USA: 69, KSA: 72, JPN: 69, KOR: 67, UAE: 66, CHN: 64, EGY: 69, TUN: 66, RSA: 68, MAR: 66, NZL: 50, NCL: 46 };
  const BIG = { 'Boca Juniors': 9, 'River Plate': 10, 'Racing Club': 7, 'Independiente': 5, 'San Lorenzo': 4, 'Vélez Sarsfield': 6, 'Estudiantes de La Plata': 7, 'Talleres': 6, 'Rosario Central': 6, "Newell's Old Boys": 3, 'Lanús': 5, 'Argentinos Juniors': 5, 'Huracán': 3, 'Belgrano': 3, 'Platense': 2, 'Independiente Rivadavia': 3, 'Defensa y Justicia': 2, 'Flamengo': 8, 'Palmeiras': 8, 'Botafogo': 5, 'Real Madrid': 4, 'Manchester City': 4, 'Paris Saint-Germain': 4, 'Bayern München': 3, 'Barcelona': 3, 'Liverpool': 3, 'Inter': 2, 'Arsenal': 2, 'Chelsea': 2, 'Al Hilal': 4, 'Al Ahly': 4, 'Cruz Azul': 2, 'Monterrey': 2, 'Toluca': 2, 'LDU Quito': 4, 'Independiente del Valle': 5, 'Olimpia': 2, 'Peñarol': 3, 'Nacional (URU)': 3, 'Atlético Nacional': 3, 'Universitario': 2, 'Bolívar': 3 };
  const LVL_R = { lpf: 72, pn: 62, b: 55, fa: 54, c: 48, prom: 40 };

  return { PROV, PROV_REG, REGIONS, SRC, ARG, DIV_SRC, EXT, CONF, BASE_R, BIG, LVL_R,
    HIST: {
      // Tabla de promedios: puntos y partidos en Primera por temporada (fuente: AFA vía Wikipedia, tabla de descenso 2026).
      // 2024 = 41 partidos (Copa de la Liga + Liga), 2025 = 32. Solo cuentan las temporadas en Primera.
      prom: { lpf: { 2024: { pj: 41, pts: { "Boca Juniors": 67, "River Plate": 70, "Rosario Central": 47, "Argentinos Juniors": 56, "Vélez Sarsfield": 76, "Lanús": 59, "Racing Club": 70, "Independiente": 63, "Huracán": 62, "Estudiantes de La Plata": 63, "Independiente Rivadavia": 46, "Barracas Central": 49, "Talleres": 72, "Defensa y Justicia": 58, "Gimnasia y Esgrima La Plata": 48, "Instituto": 53, "Unión": 60, "San Lorenzo": 45, "Belgrano": 49, "Platense": 57, "Tigre": 39, "Deportivo Riestra": 48, "Newell's Old Boys": 49, "Atlético Tucumán": 50, "Central Córdoba": 42, "Sarmiento": 35, "Banfield": 41 } }, 2025: { pj: 32, pts: { "Boca Juniors": 62, "River Plate": 53, "Rosario Central": 66, "Argentinos Juniors": 57, "Vélez Sarsfield": 40, "Lanús": 50, "Racing Club": 53, "Independiente": 47, "Huracán": 47, "Estudiantes de La Plata": 42, "Independiente Rivadavia": 43, "Barracas Central": 49, "Talleres": 34, "Defensa y Justicia": 38, "Gimnasia y Esgrima La Plata": 38, "Instituto": 34, "Unión": 39, "San Lorenzo": 51, "Belgrano": 37, "Platense": 35, "Tigre": 49, "Deportivo Riestra": 52, "Newell's Old Boys": 33, "Atlético Tucumán": 34, "Central Córdoba": 42, "Sarmiento": 35, "Banfield": 35, "Aldosivi": 33 } } } },
      // Parejas de clásicos (interzonales 2026, sorteo AFA del 10/12/2025). Se usan para la fecha de clásicos.
      parejas: [ ["Newell's Old Boys", "Rosario Central"], ["Huracán", "San Lorenzo"], ["Aldosivi", "Defensa y Justicia"], ["Independiente", "Racing Club"], ["Belgrano", "Talleres"], ["Argentinos Juniors", "Platense"], ["Sarmiento", "Unión"], ["Barracas Central", "Deportivo Riestra"], ["Banfield", "Lanús"], ["Boca Juniors", "River Plate"], ["Estudiantes de Río Cuarto", "Instituto"], ["Tigre", "Vélez Sarsfield"], ["Estudiantes de La Plata", "Gimnasia y Esgrima La Plata"], ["Atlético Tucumán", "Central Córdoba"], ["Gimnasia y Esgrima de Mendoza", "Independiente Rivadavia"] ],
      comp: { lib: { 2025: 'Flamengo' }, sud: { 2025: 'Lanús' }, ic: { 2025: 'Paris Saint-Germain' }, ca: { 2025: 'Independiente Rivadavia' }, tdc: { 2025: 'Estudiantes de La Plata' }, ac1_lpf: { 2025: 'Platense' }, ac2_lpf: { 2025: 'Estudiantes de La Plata' }, anual_lpf: { 2025: 'Rosario Central' } },
      ext: { UCL: { 2025: 'Paris Saint-Germain' }, CONCACAF: { 2025: 'Cruz Azul', 2026: 'Toluca' }, AAP: { 2025: 'Pyramids', 2026: 'Mamelodi Sundowns' } },
      // Clasificados argentinos reales a la Libertadores 2026 (ESPN): grupos + Fase 2
      lib2026: { grupos: ['Rosario Central', 'Boca Juniors', 'Platense', 'Estudiantes de La Plata', 'Independiente Rivadavia'], fase2: ['Argentinos Juniors'] }
    } };
})();
