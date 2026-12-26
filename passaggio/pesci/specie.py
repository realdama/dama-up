# chiave | nome | altri nomi | nome scientifico | gruppo | sezione | (nome FAO se diverso)
S = """
alici|Alici|Acciughe|Engraulis encrasicolus|pesce|azzurro
sarde|Sarde|Sardine|Sardina pilchardus|pesce|azzurro
alaccia|Alaccia|Sardella grossa|Sardinella aurita|pesce|azzurro
papalina|Papalina|Spratto, saraghina|Sprattus sprattus|pesce|azzurro
aringa|Aringa||Clupea harengus|pesce|azzurro
sgombro|Sgombro|Maccarello, lacerto|Scomber scombrus|pesce|azzurro
lanzardo|Lanzardo|Sgombro cavallo, sgombro occhione|Scomber colias|pesce|azzurro
sugarello|Sugarello|Suro, sauro|Trachurus trachurus|pesce|azzurro
aguglia|Aguglia||Belone belone|pesce|azzurro
costardella|Costardella|Luccio sauro|Scomberesox saurus|pesce|azzurro
pesce-sciabola|Pesce sciabola|Spatola, pesce bandiera|Lepidopus caudatus|pesce|azzurro
tonno-rosso|Tonno rosso||Thunnus thynnus|pesce|tonni
tonno-pinna-gialla|Tonno pinna gialla||Thunnus albacares|pesce|tonni
alalunga|Alalunga|Tonno bianco|Thunnus alalunga|pesce|tonni
tonno-obeso|Tonno obeso|Bigeye|Thunnus obesus|pesce|tonni
tonnetto|Tonnetto striato|Skipjack|Katsuwonus pelamis|pesce|tonni
alletterato|Alletterato|Tonnella, tonnetto|Euthynnus alletteratus|pesce|tonni
tombarello|Biso|Tombarello|Auxis rochei|pesce|tonni
palamita|Palamita||Sarda sarda|pesce|tonni
pesce-spada|Pesce spada||Xiphias gladius|pesce|tonni
aguglia-imperiale|Aguglia imperiale|Marlin del Mediterraneo|Tetrapturus belone|pesce|tonni
ricciola|Ricciola||Seriola dumerili|pesce|tonni
hamachi|Ricciola giapponese|Hamachi, buri|Seriola quinqueradiata|pesce|tonni
lampuga|Lampuga|Capone, mahi-mahi|Coryphaena hippurus|pesce|tonni
leccia|Leccia|Leccia bastarda|Lichia amia|pesce|tonni
leccia-stella|Leccia stella||Trachinotus ovatus|pesce|tonni
spigola|Spigola|Branzino|Dicentrarchus labrax|pesce|pregiati
orata|Orata||Sparus aurata|pesce|pregiati
dentice|Dentice||Dentex dentex|pesce|pregiati
pagro|Pagro||Pagrus pagrus|pesce|pregiati
pagello|Pagello fragolino|Fragolino, pagello|Pagellus erythrinus|pesce|pregiati
occhialone|Occhialone|Pezzogna, rovello|Pagellus bogaraveo|pesce|pregiati
mormora|Mormora||Lithognathus mormyrus|pesce|pregiati
sarago|Sarago|Sarago maggiore|Diplodus sargus|pesce|pregiati
sarago-pizzuto|Sarago pizzuto||Diplodus puntazzo|pesce|pregiati
sarago-testa-nera|Sarago testa nera|Sarago fasciato|Diplodus vulgaris|pesce|pregiati
sparaglione|Sparaglione|Sarago sparaglione|Diplodus annularis|pesce|pregiati
tanuta|Tanuta|Cantaro|Spondyliosoma cantharus|pesce|pregiati
occhiata|Occhiata||Oblada melanurus|pesce|pregiati|Oblada melanura
salpa|Salpa|Sarpa|Sarpa salpa|pesce|pregiati
boga|Boga|Vopa|Boops boops|pesce|pregiati
menola|Menola|Mennola|Spicara maena|pesce|pregiati
zerro|Zerro||Spicara smaris|pesce|pregiati
triglia-scoglio|Triglia di scoglio||Mullus surmuletus|pesce|pregiati
triglia-fango|Triglia di fango||Mullus barbatus|pesce|pregiati
ombrina|Ombrina||Umbrina cirrosa|pesce|pregiati
bocca-doro|Ombrina boccadoro|Bocca d’oro|Argyrosomus regius|pesce|pregiati
corvina|Corvina|Corvo|Sciaena umbra|pesce|pregiati
cernia|Cernia|Cernia bruna|Epinephelus marginatus|pesce|pregiati
cernia-bianca|Cernia bianca||Epinephelus aeneus|pesce|pregiati
cernia-fondale|Cernia di fondale|Dotto|Polyprion americanus|pesce|pregiati
san-pietro|San Pietro|Pesce San Pietro|Zeus faber|pesce|scoglio
rana-pescatrice|Rana pescatrice|Coda di rospo|Lophius piscatorius|pesce|scoglio
rana-budego|Rana pescatrice nera|Budego|Lophius budegassa|pesce|scoglio
gallinella|Gallinella|Mazzola|Chelidonichthys lucerna|pesce|scoglio
coccio|Capone coccio|Coccio, cappone|Chelidonichthys cuculus|pesce|scoglio
scorfano|Scorfano|Scorfano rosso|Scorpaena scrofa|pesce|scoglio
scorfano-nero|Scorfano nero||Scorpaena porcus|pesce|scoglio
scorfano-fondale|Scorfano di fondale||Helicolenus dactylopterus|pesce|scoglio
tracina|Tracina|Tracina drago|Trachinus draco|pesce|scoglio
pesce-prete|Pesce prete|Lucerna, bocca in cielo|Uranoscopus scaber|pesce|scoglio
pesce-balestra|Pesce balestra||Balistes capriscus|pesce|scoglio
pesce-pappagallo|Pesce pappagallo|Scaro|Sparisoma cretense|pesce|scoglio
tordo|Tordo|Tordo marvizzo|Labrus viridis|pesce|scoglio
cefalo|Cefalo|Muggine|Mugil cephalus|pesce|scoglio
cefalo-dorato|Cefalo dorato|Lotregano|Chelon auratus|pesce|scoglio|Liza aurata
murena|Murena||Muraena helena|pesce|scoglio
grongo|Grongo|Gronco|Conger conger|pesce|scoglio
latterino|Latterino|Acquadella|Atherina boyeri|pesce|scoglio
cicerello|Cicerello||Gymnammodytes cicerelus|pesce|scoglio
rossetto|Rossetto||Aphia minuta|pesce|scoglio
pesce-castagna|Pesce castagna||Brama brama|pesce|scoglio
sogliola|Sogliola||Solea solea|pesce|piatti
platessa|Platessa||Pleuronectes platessa|pesce|piatti
passera|Passera di mare|Pianuzza|Platichthys flesus|pesce|piatti
rombo|Rombo|Rombo chiodato|Scophthalmus maximus|pesce|piatti|Psetta maxima
rombo-liscio|Rombo liscio|Soaso|Scophthalmus rhombus|pesce|piatti
suacia|Suacia|Zanchetta|Arnoglossus laterna|pesce|piatti
halibut|Halibut||Hippoglossus hippoglossus|pesce|piatti
nasello|Nasello|Merluzzo nostrano|Merluccius merluccius|pesce|merluzzi
merluzzo|Merluzzo bianco|Cod, baccalà|Gadus morhua|pesce|merluzzi
eglefino|Eglefino|Haddock, asinello|Melanogrammus aeglefinus|pesce|merluzzi
carbonaro|Merluzzo carbonaro||Pollachius virens|pesce|merluzzi
molva|Molva||Molva molva|pesce|merluzzi
merlano|Merlano|Molo|Merlangius merlangus|pesce|merluzzi
potassolo|Potassolo|Melù|Micromesistius poutassou|pesce|merluzzi
cappellano|Cappellano|Merluzzetto, busbana|Trisopterus capelanus|pesce|merluzzi|Trisopterus minutus
musdea|Musdea|Mostella|Phycis phycis|pesce|merluzzi
pollack|Merluzzo d’Alaska|Pollack d’Alaska|Gadus chalcogrammus|pesce|merluzzi
black-cod|Carbonaro dell’Alaska|Black cod|Anoplopoma fimbria|pesce|merluzzi
salmone|Salmone||Salmo salar|pesce|dolce
salmone-rosso|Salmone rosso|Sockeye|Oncorhynchus nerka|pesce|dolce
trota|Trota iridea|Trota salmonata|Oncorhynchus mykiss|pesce|dolce
trota-fario|Trota fario|Trota di mare|Salmo trutta|pesce|dolce
salmerino|Salmerino||Salvelinus alpinus|pesce|dolce
lavarello|Lavarello|Coregone|Coregonus lavaretus|pesce|dolce
agone|Agone|Missoltino, cheppia|Alosa agone|pesce|dolce
persico|Persico reale||Perca fluviatilis|pesce|dolce
lucioperca|Lucioperca|Sandra|Sander lucioperca|pesce|dolce
persico-trota|Persico trota|Black bass|Micropterus salmoides|pesce|dolce
luccio|Luccio||Esox lucius|pesce|dolce
carpa|Carpa||Cyprinus carpio|pesce|dolce
tinca|Tinca||Tinca tinca|pesce|dolce
pesce-gatto|Pesce gatto||Ameiurus melas|pesce|dolce
anguilla|Anguilla|Capitone, bisato|Anguilla anguilla|pesce|dolce
storione|Storione|Storione siberiano|Acipenser baerii|pesce|dolce
storione-cobice|Storione cobice|Storione dell’Adriatico|Acipenser naccarii|pesce|dolce
storione-beluga|Storione beluga|Storione ladano|Huso huso|pesce|dolce
persico-nilo|Persico del Nilo|Persico africano|Lates niloticus|pesce|dolce
pangasio|Pangasio||Pangasianodon hypophthalmus|pesce|dolce|Pangasius hypophthalmus
tilapia|Tilapia|Tilapia del Nilo|Oreochromis niloticus|pesce|dolce
palombo|Palombo||Mustelus mustelus|pesce|squali
verdesca|Verdesca||Prionace glauca|pesce|squali
gattuccio|Gattuccio||Scyliorhinus canicula|pesce|squali
spinarolo|Spinarolo||Squalus acanthias|pesce|squali
razza|Razza|Arzilla, razza chiodata|Raja clavata|pesce|squali
gambero-rosso|Gambero rosso||Aristaeomorpha foliacea|crostacei|gamberi
gambero-viola|Gambero viola||Aristeus antennatus|crostacei|gamberi
gambero-rosa|Gambero rosa|Gambero bianco|Parapenaeus longirostris|crostacei|gamberi
mazzancolla|Mazzancolla||Penaeus kerathurus|crostacei|gamberi
mazzancolla-tropicale|Mazzancolla tropicale|Gambero vannamei|Penaeus vannamei|crostacei|gamberi
black-tiger|Gambero gigante|Black tiger|Penaeus monodon|crostacei|gamberi
gambero-argentino|Gambero argentino||Pleoticus muelleri|crostacei|gamberi
carabinero|Carabinero|Gambero rosso atlantico|Aristaeopsis edwardsiana|crostacei|gamberi|Plesiopenaeus edwardsianus
gambero-boreale|Gambero boreale||Pandalus borealis|crostacei|gamberi
gambero-grigio|Gambero grigio|Schia|Crangon crangon|crostacei|gamberi
gambero-fiume|Gambero di fiume|Gambero della Louisiana|Procambarus clarkii|crostacei|gamberi
scampo|Scampo||Nephrops norvegicus|crostacei|gamberi
canocchia|Canocchia|Pannocchia, cicala|Squilla mantis|crostacei|gamberi
aragosta|Aragosta||Palinurus elephas|crostacei|granchi
astice|Astice|Astice europeo, lupicante|Homarus gammarus|crostacei|granchi
astice-americano|Astice americano|Astice canadese|Homarus americanus|crostacei|granchi
magnosa|Magnosa|Cicala grande di mare|Scyllarides latus|crostacei|granchi
granseola|Granseola|Grancevola|Maja squinado|crostacei|granchi
granciporro|Granciporro|Favollo atlantico|Cancer pagurus|crostacei|granchi
granchio-blu|Granchio blu||Callinectes sapidus|crostacei|granchi
granchio-reale|Granchio reale|King crab|Paralithodes camtschaticus|crostacei|granchi
moeca|Granchio verde|Moeca, masaneta|Carcinus aestuarii|crostacei|granchi
percebes|Percebes|Piede di cane|Pollicipes pollicipes|crostacei|granchi
calamaro|Calamaro||Loligo vulgaris|molluschi|cefalopodi
calamaretto|Calamaretto|Calamaretto spillo|Alloteuthis media|molluschi|cefalopodi
totano|Totano||Todarodes sagittatus|molluschi|cefalopodi
totano-volante|Totano mediterraneo|Totano volante|Illex coindetii|molluschi|cefalopodi
seppia|Seppia||Sepia officinalis|molluschi|cefalopodi
seppiolina|Seppiolina||Sepiola rondeletii|molluschi|cefalopodi
polpo|Polpo|Polpo verace|Octopus vulgaris|molluschi|cefalopodi
polpessa|Polpessa||Callistoctopus macropus|molluschi|cefalopodi|Octopus macropus
moscardino|Moscardino|Moscardino bianco|Eledone cirrhosa|molluschi|cefalopodi
moscardino-muschiato|Moscardino muschiato||Eledone moschata|molluschi|cefalopodi
cozze|Cozze|Mitili|Mytilus galloprovincialis|molluschi|conchiglie
cozza-atlantica|Cozza atlantica|Moules|Mytilus edulis|molluschi|conchiglie
cozza-pelosa|Cozza pelosa||Modiolus barbatus|molluschi|conchiglie
vongole|Vongola verace|Vongola|Ruditapes decussatus|molluschi|conchiglie
vongola-filippina|Vongola filippina|Verace filippina|Ruditapes philippinarum|molluschi|conchiglie
lupini|Lupino|Vongola comune|Chamelea gallina|molluschi|conchiglie
tellina|Tellina|Arsella|Donax trunculus|molluschi|conchiglie
cannolicchio|Cannolicchio|Cappalunga|Solen marginatus|molluschi|conchiglie
fasolaro|Fasolaro||Callista chione|molluschi|conchiglie
tartufo-mare|Tartufo di mare|Verrucosa|Venus verrucosa|molluschi|conchiglie
cuore|Cuore di mare|Cocciola|Acanthocardia tuberculata|molluschi|conchiglie
ostriche|Ostrica|Ostrica piatta, belon|Ostrea edulis|molluschi|conchiglie
ostrica-concava|Ostrica concava|Ostrica giapponese|Magallana gigas|molluschi|conchiglie|Crassostrea gigas
cappasanta|Cappasanta|Capasanta|Pecten jacobaeus|molluschi|conchiglie
cappasanta-atlantica|Cappasanta atlantica|Saint-Jacques|Pecten maximus|molluschi|conchiglie
canestrello|Canestrello||Aequipecten opercularis|molluschi|conchiglie|Chlamys opercularis
murice|Murice|Garusolo, scuncillo|Bolinus brandaris|molluschi|conchiglie
buccino|Buccino|Lumaca di mare atlantica|Buccinum undatum|molluschi|conchiglie
lumachina|Lumachina di mare|Bombetto|Tritia mutabilis|molluschi|conchiglie|Nassarius mutabilis
patella|Patella||Patella caerulea|molluschi|conchiglie
abalone|Orecchia di mare|Abalone|Haliotis tuberculata|molluschi|conchiglie
riccio|Riccio di mare||Paracentrotus lividus|altro|altro
limone-mare|Limone di mare|Uovo di mare|Microcosmus sabatieri|altro|altro
cetriolo-mare|Cetriolo di mare|Oloturia|Holothuria tubulosa|altro|altro
"""
L=[]
for r in S.strip().splitlines():
    p=r.split('|'); L.append(dict(k=p[0],nome=p[1],altri=p[2],latino=p[3],gruppo=p[4],sez=p[5],fao_nome=p[6] if len(p)>6 else p[3]))
