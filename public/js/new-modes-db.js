/**
 * Base de dades de contingut 100% en català per als 4 nous modes de LA COLLA:
 * - DITES_DB: dites, refranys i mots catalans curiosos (per endevinar i enganyar!)
 * - BOMBA_PROMPTS_DB: reptes ràpids de paraules per al mode Bomba
 * - QUI_COLLA_DB: preguntes hiperlocals de votació («Qui de la colla...?»)
 * - PREU_JUST_DB: estimacions numèriques reals i divertides
 *
 * Packs vàlids: 'barcelona' | 'girona' | 'banyoles' | 'costa_brava' | 'sobretaula' | 'festa' | 'nadal'
 * Nivells de rauxa (spice): 'vermut' | 'correfoc' | 'raval'
 */

export const DITES_DB = [
  // --- GIRONA ---
  {
    id: 'dt1',
    spice: 'vermut',
    pack: 'girona',
    kind: 'dita',
    prompt: { ca: 'Què vol dir la dita «Fer salat»?' },
    answer: { ca: 'Arribar tard o perdre’s l’inici d’un acte' },
    fakeHints: [
      { ca: 'Posar massa sal a l’escudella expressament' },
      { ca: 'Anar a buscar la tramuntana al Barri Vell' },
      { ca: 'Quedar-se sense diners després del vermut' }
    ]
  },
  {
    id: 'dt2',
    spice: 'vermut',
    pack: 'girona',
    kind: 'mot',
    prompt: { ca: 'Què significa el mot «llampat» (molt dit a Girona i l’Empordà)?' },
    answer: { ca: 'Persona mig esverada, guillada o tocada del bolet' },
    fakeHints: [
      { ca: 'Alumne que arriba corrents a la classe' },
      { ca: 'Que porta una camisa de colors massa vius' },
      { ca: 'Peix fregit típic del riu Onyar' }
    ]
  },
  {
    id: 'dt3',
    spice: 'vermut',
    pack: 'girona',
    kind: 'mot',
    prompt: { ca: 'Què vol dir el mot «badoc»?' },
    answer: { ca: 'Persona distreta que es queda mirant encantada' },
    fakeHints: [
      { ca: 'Qui sempre es demana el segon plat més car' },
      { ca: 'Bastó curt per pujar les escales de la Catedral' },
      { ca: 'Tipus de galeta seca que es mulla amb ratafia' }
    ]
  },
  {
    id: 'dt4',
    spice: 'correfoc',
    pack: 'girona',
    kind: 'dita',
    prompt: { ca: 'Què significa «Estar amb la mosca al nas»?' },
    answer: { ca: 'Desconfiar d’algú o sospitar alguna cosa estranya' },
    fakeHints: [
      { ca: 'Tenir al·lèrgia durant el Temps de Flors' },
      { ca: 'Anar refredat quan arriben les Fires de Sant Narcís' },
      { ca: 'Estar tan distret que no notes ni un insecte' }
    ]
  },
  {
    id: 'dt5',
    spice: 'correfoc',
    pack: 'girona',
    kind: 'dita',
    prompt: { ca: 'Què vol dir «En boca tancada no hi entren mosques»?' },
    answer: { ca: 'Val més callar que ficar la pota parlant massa' },
    fakeHints: [
      { ca: 'No badallis mai passejant per la Devesa' },
      { ca: 'Tanca les finestres quan arriba Sant Narcís' },
      { ca: 'Menja ràpid abans que es refredi el plat' }
    ]
  },
  {
    id: 'dt6',
    spice: 'raval',
    pack: 'girona',
    kind: 'mot',
    prompt: { ca: 'Què és un «brètol»?' },
    answer: { ca: 'Persona fresca, entremaliada o poc de fiar' },
    fakeHints: [
      { ca: 'Barret rodó de pagès per protegir-se del sol' },
      { ca: 'Tros de pedra llisa de la muralla antiga' },
      { ca: 'Entrepà de botifarra freda per fer ruta' }
    ]
  },

  // --- BANYOLES ---
  {
    id: 'dt7',
    spice: 'vermut',
    pack: 'banyoles',
    kind: 'dita',
    prompt: { ca: 'Què significa «Ser una ànima de càntir»?' },
    answer: { ca: 'Ser molt innocent, ingenu o massa confiat' },
    fakeHints: [
      { ca: 'Tenir una veu molt potent quan cantes' },
      { ca: 'Passar molt temps al voltant de l’Estany' },
      { ca: 'Guardar secrets dins un armari de fang' }
    ]
  },
  {
    id: 'dt8',
    spice: 'vermut',
    pack: 'banyoles',
    kind: 'dita',
    prompt: { ca: 'Què vol dir «Anar a pams»?' },
    answer: { ca: 'Avançar a poc a poc, amb cura i pas a pas' },
    fakeHints: [
      { ca: 'Mesurar una pesquera amb les mans obertes' },
      { ca: 'Córrer la volta a l’Estany sense sabatilles' },
      { ca: 'Demanar la ració més petita del menú' }
    ]
  },
  {
    id: 'dt9',
    spice: 'vermut',
    pack: 'banyoles',
    kind: 'mot',
    prompt: { ca: 'Què vol dir el mot «llèpol»?' },
    answer: { ca: 'Llaminer, que li encanten els dolços i bons menjars' },
    fakeHints: [
      { ca: 'Vent suau que mou les canyes de Porqueres' },
      { ca: 'Qui s’adorm ràpid després de dinar' },
      { ca: 'Bambes molt desgastades de fer senderisme' }
    ]
  },
  {
    id: 'dt10',
    spice: 'correfoc',
    pack: 'banyoles',
    kind: 'dita',
    prompt: { ca: 'Què vol dir «Ploure sobre mullat»?' },
    answer: { ca: 'Acumular un problema nou damunt d’un que ja tenies' },
    fakeHints: [
      { ca: 'Tornar a remull dins l’Estany després de dutxar-se' },
      { ca: 'Posar salsa extra sobre unes braves xopes' },
      { ca: 'Anar a buscar bolets dos dies seguits' }
    ]
  },
  {
    id: 'dt11',
    spice: 'correfoc',
    pack: 'banyoles',
    kind: 'mot',
    prompt: { ca: 'Què és un «taral·lirot»?' },
    answer: { ca: 'Persona despistada que té el cap ple de pardals' },
    fakeHints: [
      { ca: 'Ocell nocturn que viu prop de la Draga' },
      { ca: 'Barca petita per travessar d’una riba a l’altra' },
      { ca: 'Instrument de percussió de les cercaviles' }
    ]
  },
  {
    id: 'dt12',
    spice: 'raval',
    pack: 'banyoles',
    kind: 'mot',
    prompt: { ca: 'Què vol dir un «esguerro»?' },
    answer: { ca: 'Una cosa mal feta, un nyap o un desperfecte' },
    fakeHints: [
      { ca: 'Salt molt alt que es fa des d’una pesquera' },
      { ca: 'Peix estrany que ningú gosa pescar' },
      { ca: 'Una riallada llarga que talla la conversa' }
    ]
  },

  // --- COSTA BRAVA ---
  {
    id: 'dt13',
    spice: 'vermut',
    pack: 'costa_brava',
    kind: 'dita',
    prompt: { ca: 'Què vol dir «Nedar i guardar la roba»?' },
    answer: { ca: 'Treure profit d’una situació sense arriscar ni mullar-se' },
    fakeHints: [
      { ca: 'Amagar la motxilla darrere un pi a la caleta' },
      { ca: 'Banyar-se amb sabatilles per no tallar-se amb garotes' },
      { ca: 'Estalviar en la tovallola del càmping' }
    ]
  },
  {
    id: 'dt14',
    spice: 'vermut',
    pack: 'costa_brava',
    kind: 'dita',
    prompt: { ca: 'Què significa «A l’estiu, tota cuca viu»?' },
    answer: { ca: 'Amb el bon temps tothom surt al carrer i s’anima' },
    fakeHints: [
      { ca: 'No deixis menjar obert dins la tenda de càmping' },
      { ca: 'Els mosquits de l’Empordà no dormen mai' },
      { ca: 'A la platja hi ha més vida sota les pedres' }
    ]
  },
  {
    id: 'dt15',
    spice: 'correfoc',
    pack: 'costa_brava',
    kind: 'dita',
    prompt: { ca: 'Què vol dir «Estar tocat de la tramuntana»?' },
    answer: { ca: 'Estar una mica boig, alterat o guillat' },
    fakeHints: [
      { ca: 'Tenir els cabells completament despentinats' },
      { ca: 'No poder plegar el para-sol a Cadaqués' },
      { ca: 'Haver conduït massa hores pel Cap de Creus' }
    ]
  },
  {
    id: 'dt16',
    spice: 'correfoc',
    pack: 'costa_brava',
    kind: 'dita',
    prompt: { ca: 'Què significa «Cel rogent, pluja o vent»?' },
    answer: { ca: 'Quan el cel es torna vermellós, canviarà el temps' },
    fakeHints: [
      { ca: 'És el millor moment per fer una foto a Begur' },
      { ca: 'Avisa que les garotes estan al seu millor punt' },
      { ca: 'Si el sol baixa vermell, la paella sortirà salada' }
    ]
  },
  {
    id: 'dt17',
    spice: 'vermut',
    pack: 'costa_brava',
    kind: 'dita',
    prompt: { ca: 'Què vol dir «Dormir a la palla»?' },
    answer: { ca: 'Badar i deixar escapar una oportunitat per descuit' },
    fakeHints: [
      { ca: 'Passar la nit gratis en una cala de Tossa' },
      { ca: 'Tenir son després d’una cantada d’havaneres' },
      { ca: 'No portar màrfega quan vas de càmping' }
    ]
  },
  {
    id: 'dt18',
    spice: 'raval',
    pack: 'costa_brava',
    kind: 'dita',
    prompt: { ca: 'Què significa «D’allà on no n’hi ha, no en raja»?' },
    answer: { ca: 'No es pot esperar intel·ligència o recursos on no n’hi ha' },
    fakeHints: [
      { ca: 'En una cala petita no hi caben dues barques' },
      { ca: 'Quan s’acaba el porró, toca baixar al bar' },
      { ca: 'Si no hi ha ombra, no hi posis la nevera' }
    ]
  },

  // --- BARCELONA ---
  {
    id: 'dt19',
    spice: 'vermut',
    pack: 'barcelona',
    kind: 'dita',
    prompt: { ca: 'Què vol dir «Anar de bòlit»?' },
    answer: { ca: 'Anar molt accelerat, atabalat i sense temps per res' },
    fakeHints: [
      { ca: 'Anar a jugar a bitlles per la Diagonal' },
      { ca: 'Caminar fent esses per esquivar turistes' },
      { ca: 'Fer un transbord llarguíssim a Passeig de Gràcia' }
    ]
  },
  {
    id: 'dt20',
    spice: 'vermut',
    pack: 'barcelona',
    kind: 'dita',
    prompt: { ca: 'Què significa «Fer campana»?' },
    answer: { ca: 'Faltar a classe o saltar-se una obligació d’amagat' },
    fakeHints: [
      { ca: 'Arribar puntual quan toquen les dotze a la plaça' },
      { ca: 'Tocar el timbre del veí i sortir corrents' },
      { ca: 'Demanar una ronda cridant fort al cambrer' }
    ]
  },
  {
    id: 'dt21',
    spice: 'correfoc',
    pack: 'barcelona',
    kind: 'dita',
    prompt: { ca: 'Què vol dir «Aixecar la camisa»?' },
    answer: { ca: 'Enganyar algú o cobrar-li molt més del que toca' },
    fakeHints: [
      { ca: 'Estendre la roba al balcó de l’Eixample' },
      { ca: 'Estar orgullós de com vas vestit' },
      { ca: 'Abaixar-se per passar una porta del Gòtic' }
    ]
  },
  {
    id: 'dt22',
    spice: 'correfoc',
    pack: 'barcelona',
    kind: 'dita',
    prompt: { ca: 'Què vol dir «Fer la viu-viu»?' },
    answer: { ca: 'Anar tirant com es pot, improvisant sobre la marxa' },
    fakeHints: [
      { ca: 'Sortir de festa quatre nits seguides sense dormir' },
      { ca: 'Imitar la sirena d’una ambulància per broma' },
      { ca: 'Pujar i baixar del metro fins a trobar seient' }
    ]
  },
  {
    id: 'dt23',
    spice: 'vermut',
    pack: 'barcelona',
    kind: 'mot',
    prompt: { ca: 'Què vol dir el mot «garrepa»?' },
    answer: { ca: 'Gasiu, que li costa molt deixar anar un duro' },
    fakeHints: [
      { ca: 'Bossa de roba per baixar al mercat del barri' },
      { ca: 'Persona que sempre ocupa dos seients al bus' },
      { ca: 'Entrepà petit de formatge que fan als forns' }
    ]
  },
  {
    id: 'dt24',
    spice: 'raval',
    pack: 'barcelona',
    kind: 'dita',
    prompt: { ca: 'Què vol dir «Anar a can Pistraus»?' },
    answer: { ca: 'Anar molt lluny o a un lloc perdut i imprecís' },
    fakeHints: [
      { ca: 'Entrar al bar més car del Born un divendres' },
      { ca: 'Visitar el pis d’un amic sense ascensor al cinquè' },
      { ca: 'Perdre el darrer tren cap a l’aeroport' }
    ]
  },

  // --- SOBRETAULA ---
  {
    id: 'dt25',
    spice: 'vermut',
    pack: 'sobretaula',
    kind: 'mot',
    prompt: { ca: 'Què és un «tastaolletes»?' },
    answer: { ca: 'Persona inconstant que ho prova tot però no acaba res' },
    fakeHints: [
      { ca: 'Qui sempre roba croquetes directament de la cuina' },
      { ca: 'Cullera petita de fusta per tastar l’escudella' },
      { ca: 'Client que demana mostra de cada gelat' }
    ]
  },
  {
    id: 'dt26',
    spice: 'vermut',
    pack: 'sobretaula',
    kind: 'dita',
    prompt: { ca: 'Què vol dir «Fer el ronso»?' },
    answer: { ca: 'Remolonejar, fer mandra o allargar una feina expressament' },
    fakeHints: [
      { ca: 'Tallar el fuet en rodanxes massa gruixudes' },
      { ca: 'Roncar al sofà mentre fan les notícies' },
      { ca: 'Remenar les olives dins del plat sense agafar-ne cap' }
    ]
  },
  {
    id: 'dt27',
    spice: 'vermut',
    pack: 'sobretaula',
    kind: 'mot',
    prompt: { ca: 'Què vol dir «panxacontent»?' },
    answer: { ca: 'Persona conformista que viu tranquil·la i sense manies' },
    fakeHints: [
      { ca: 'Estat de felicitat després de repetir canelons' },
      { ca: 'Ninot de fusta que riu quan li toques el ventre' },
      { ca: 'Qui paga el compte abans que arribi el cafè' }
    ]
  },
  {
    id: 'dt28',
    spice: 'correfoc',
    pack: 'sobretaula',
    kind: 'dita',
    prompt: { ca: 'Què significa «Fer-ne un gra massa»?' },
    answer: { ca: 'Exagerar una cosa o passar-se una mica del compte' },
    fakeHints: [
      { ca: 'Posar massa arròs a la cassola de diumenge' },
      { ca: 'Tenir un gra just el dia de la foto familiar' },
      { ca: 'Deixar una propina tan gran que espanta el cambrer' }
    ]
  },
  {
    id: 'dt29',
    spice: 'correfoc',
    pack: 'sobretaula',
    kind: 'mot',
    prompt: { ca: 'Què és un «estirabot»?' },
    answer: { ca: 'Una frase o resposta brusca i completament fora de lloc' },
    fakeHints: [
      { ca: 'La primera abraçada forta després de mesos' },
      { ca: 'Una migdiada imprevista en una cadira de plàstic' },
      { ca: 'Tall de fuet mal tallat que queda molt llarg' }
    ]
  },
  {
    id: 'dt30',
    spice: 'raval',
    pack: 'sobretaula',
    kind: 'dita',
    prompt: { ca: 'Què vol dir «Pixar fora de test»?' },
    answer: { ca: 'Sortir-se del tema o fer una sortida desencertada' },
    fakeHints: [
      { ca: 'No encertar la data quan fas un examen' },
      { ca: 'Regar massa les plantes del balcó un diumenge' },
      { ca: 'Equivocar-se de porta en tornar a casa de nit' }
    ]
  },

  // --- FESTA ---
  {
    id: 'dt31',
    spice: 'vermut',
    pack: 'festa',
    kind: 'mot',
    prompt: { ca: 'Què vol dir «gatzara»?' },
    answer: { ca: 'Festa sorollosa, xerinola i alegria esbojarrada' },
    fakeHints: [
      { ca: 'La jaqueta gruixuda que portes a l’hivern' },
      { ca: 'La ressaca suau del diumenge al matí' },
      { ca: 'Petita discussió pel torn del karaoke' }
    ]
  },
  {
    id: 'dt32',
    spice: 'vermut',
    pack: 'festa',
    kind: 'dita',
    prompt: { ca: 'Què vol dir «Tocar el dos»?' },
    answer: { ca: 'Marxar ràpidament d’un lloc sense entretenir-se' },
    fakeHints: [
      { ca: 'Abaixar el volum de l’altaveu a les dues' },
      { ca: 'Ballar només dues cançons seguides i seure' },
      { ca: 'Demanar dos gots de cop per estalviar cues' }
    ]
  },
  {
    id: 'dt33',
    spice: 'correfoc',
    pack: 'festa',
    kind: 'dita',
    prompt: { ca: 'Què vol dir «Fer el préssec»?' },
    answer: { ca: 'Fer el ridícul o quedar com un babau en públic' },
    fakeHints: [
      { ca: 'Posar-se vermell quan et canten per l’aniversari' },
      { ca: 'Anar a buscar beguda gratis fent cara de pena' },
      { ca: 'Ballar molt lentament mentre sona rumba' }
    ]
  },
  {
    id: 'dt34',
    spice: 'correfoc',
    pack: 'festa',
    kind: 'mot',
    prompt: { ca: 'Què és un «capsigrany»?' },
    answer: { ca: 'Persona curta de gambals, despistada o molt innocent' },
    fakeHints: [
      { ca: 'El cap d’una colla de diables novella' },
      { ca: 'Cop de cap involuntari ballant a la plaça' },
      { ca: 'Petard menut que fa més fum que soroll' }
    ]
  },
  {
    id: 'dt35',
    spice: 'raval',
    pack: 'festa',
    kind: 'dita',
    prompt: { ca: 'Què vol dir «Estar com un llum»?' },
    answer: { ca: 'Estar una mica boig o fer coses sense solta ni volta' },
    fakeHints: [
      { ca: 'Tenir una idea genial a les quatre de la matinada' },
      { ca: 'Anar amb una camisa reflectant a les barraques' },
      { ca: 'Quedar-se quiet mirant els focs artificials' }
    ]
  },
  {
    id: 'dt36',
    spice: 'raval',
    pack: 'festa',
    kind: 'mot',
    prompt: { ca: 'Què significa «gambada»?' },
    answer: { ca: 'Una errada grossa, una ficada de pota monumental' },
    fakeHints: [
      { ca: 'Plat de gambes pelades per compartir abans de ballar' },
      { ca: 'Salt estrany que fas en esquivar un petard' },
      { ca: 'Una cursa improvisada tornant cap a casa' }
    ]
  },

  // --- NADAL ---
  {
    id: 'dt37',
    spice: 'vermut',
    pack: 'nadal',
    kind: 'dita',
    prompt: { ca: 'Què recorda la dita «Per Nadal, un pas de pardal»?' },
    answer: { ca: 'Que els dies comencen a allargar-se una mica' },
    fakeHints: [
      { ca: 'Que els regals petits caben millor sota el Tió' },
      { ca: 'Que s’ha de caminar amb compte pel gel' },
      { ca: 'Que les neules s’acaben tan ràpid com arriben' }
    ]
  },
  {
    id: 'dt38',
    spice: 'vermut',
    pack: 'nadal',
    kind: 'dita',
    prompt: { ca: 'Què vol dir «Més content que un gínjol»?' },
    answer: { ca: 'Estar felicíssim i radiant d’alegria' },
    fakeHints: [
      { ca: 'Estar tan tip que no pots menjar ni una neula més' },
      { ca: 'Estar emocionat esperant que cagui el Tió' },
      { ca: 'Trobar l’única fava del tortell i riure' }
    ]
  },
  {
    id: 'dt39',
    spice: 'correfoc',
    pack: 'nadal',
    kind: 'dita',
    prompt: { ca: 'Què significa «Lligar els gossos amb llonganisses»?' },
    answer: { ca: 'Aparentar o prometre una riquesa exagerada i impossible' },
    fakeHints: [
      { ca: 'Fer un sopar tan gran que dura fins a Reis' },
      { ca: 'Preparar l’embotit casolà abans de Sant Esteve' },
      { ca: 'Subornar els nebots perquè s’estiguin quiets' }
    ]
  },
  {
    id: 'dt40',
    spice: 'correfoc',
    pack: 'nadal',
    kind: 'mot',
    prompt: { ca: 'Què és la «faramalla»?' },
    answer: { ca: 'Xerrameca buida, fer el fanfarró sense substància' },
    fakeHints: [
      { ca: 'Paper de regal brillant que sempre es trenca' },
      { ca: 'Barreja de galets i pilota dins la cassola' },
      { ca: 'Branquetes de molsa que cauen del pessebre' }
    ]
  },
  {
    id: 'dt41',
    spice: 'vermut',
    pack: 'nadal',
    kind: 'dita',
    prompt: { ca: 'Què vol dir la dita «Per Sant Esteve, un pas de llebre»?' },
    answer: { ca: 'Que després del solstici d’hivern el dia ja es va allargant mica en mica' },
    fakeHints: [
      { ca: 'Que els canelons s’han de menjar corrents abans que es refredin' },
      { ca: 'Que els convidats marxen de casa abans que arribi la sobretaula' },
      { ca: 'Que la neu arriba sempre de sobte per les festes de Nadal' }
    ]
  },
  {
    id: 'dt42',
    spice: 'vermut',
    pack: 'nadal',
    kind: 'dita',
    prompt: { ca: 'Què significa la tradició nadalenca «A qui li toca la fava, paga el tortell»?' },
    answer: { ca: 'La tradició del Tortell de Reis: qui troba la fava ha de pagar el tortell' },
    fakeHints: [
      { ca: 'Una norma antiga per repartir l’escudella a parts iguals' },
      { ca: 'Un avís per no explicar secrets al dinar de Nadal' },
      { ca: 'Que el carbó de Reis es reparteix entre tota la família' }
    ]
  },
  {
    id: 'dt43',
    spice: 'correfoc',
    pack: 'nadal',
    kind: 'mot',
    prompt: { ca: 'Què són unes «neules» en el context del Nadal català?' },
    answer: { ca: 'Galetes fines i enrotllades que es mengen per Nadal, sovint sucades en cava' },
    fakeHints: [
      { ca: 'Les boles daurades més petites que es pengen a l’arbre' },
      { ca: 'Un tipus de núvol fred que porta nevades als Pirineus' },
      { ca: 'Els versos secrets que diuen els pastorets a l’escenari' }
    ]
  },
  {
    id: 'dt44',
    spice: 'vermut',
    pack: 'nadal',
    kind: 'dita',
    prompt: { ca: 'Què vol dir la dita «Per Cap d’Any, un pas de gall»?' },
    answer: { ca: 'Que al tombant d’any la llum del dia continua guanyant minuts a poc a poc' },
    fakeHints: [
      { ca: 'Que qui arriba tard a les campanades ha de cantar el gall' },
      { ca: 'Que les neules i els torrons s’han de guardar fins a Carnestoltes' },
      { ca: 'Que després del tortell sempre toca passejar fins a la plaça' }
    ]
  }
];

export const BOMBA_PROMPTS_DB = [
  // --- GIRONA ---
  {
    id: 'bm1',
    spice: 'vermut',
    pack: 'girona',
    category: { ca: 'Coses que pots veure passejant pel Barri Vell de Girona' },
    examples: [{ ca: 'Escales de la Catedral' }, { ca: 'Muralles' }]
  },
  {
    id: 'bm2',
    spice: 'vermut',
    pack: 'girona',
    category: { ca: 'Colors o elements de les cases de l’Onyar i ponts de Girona' },
    examples: [{ ca: 'Pont Eiffel' }, { ca: 'Façana groga' }]
  },
  {
    id: 'bm3',
    spice: 'vermut',
    pack: 'girona',
    category: { ca: 'Coses típiques de Temps de Flors a Girona' },
    examples: [{ ca: 'Patis decorats' }, { ca: 'Cues per fer fotos' }]
  },
  {
    id: 'bm4',
    spice: 'correfoc',
    pack: 'girona',
    category: { ca: 'Excuses per no fer un petó al Cul de la Lleona' },
    examples: [{ ca: 'Està massa freda' }, { ca: 'Ja tinc prou sort' }]
  },
  {
    id: 'bm5',
    spice: 'correfoc',
    pack: 'girona',
    category: { ca: 'Coses que trobes a les Fires de Sant Narcís i la Devesa' },
    examples: [{ ca: 'Plàtans gegants' }, { ca: 'Barraques' }]
  },
  {
    id: 'bm6',
    spice: 'raval',
    pack: 'girona',
    category: { ca: 'Llocs o coses que et poden passar tornant de festa a la Devesa' },
    examples: [{ ca: 'Trepitjar fang' }, { ca: 'Perdre el grup' }]
  },

  // --- BANYOLES ---
  {
    id: 'bm7',
    spice: 'vermut',
    pack: 'banyoles',
    category: { ca: 'Coses que fas fent la volta a l’Estany de Banyoles' },
    examples: [{ ca: 'Mirar ànecs' }, { ca: 'Parar a una pesquera' }]
  },
  {
    id: 'bm8',
    spice: 'vermut',
    pack: 'banyoles',
    category: { ca: 'Paraules o llocs relacionats amb Banyoles i Porqueres' },
    examples: [{ ca: 'La Draga' }, { ca: 'Club Natació Banyoles' }]
  },
  {
    id: 'bm9',
    spice: 'vermut',
    pack: 'banyoles',
    category: { ca: 'Coses que floten o neden a l’Estany' },
    examples: [{ ca: 'Barca de rem' }, { ca: 'Ànec collverd' }]
  },
  {
    id: 'bm10',
    spice: 'correfoc',
    pack: 'banyoles',
    category: { ca: 'Proves "oficials" que existeix el Monstre de Banyoles' },
    examples: [{ ca: 'Una onada estranya' }, { ca: 'Un tronc sospitós' }]
  },
  {
    id: 'bm11',
    spice: 'correfoc',
    pack: 'banyoles',
    category: { ca: 'Coses que trobaries en una cabana neolítica de la Draga' },
    examples: [{ ca: 'Cistell de vímet' }, { ca: 'Arc de fusta' }]
  },

  // --- COSTA BRAVA ---
  {
    id: 'bm12',
    spice: 'vermut',
    pack: 'costa_brava',
    category: { ca: 'Pobles o caletes de la Costa Brava' },
    examples: [{ ca: 'Cadaqués' }, { ca: 'Calella de Palafrugell' }]
  },
  {
    id: 'bm13',
    spice: 'vermut',
    pack: 'costa_brava',
    category: { ca: 'Coses imprescindibles dins la bossa de platja' },
    examples: [{ ca: 'Crema solar' }, { ca: 'Ulleres de bussejar' }]
  },
  {
    id: 'bm14',
    spice: 'vermut',
    pack: 'costa_brava',
    category: { ca: 'Cosetes que et trobes caminant pel camí de ronda' },
    examples: [{ ca: 'Pins torts' }, { ca: 'Escales de pedra' }]
  },
  {
    id: 'bm15',
    spice: 'correfoc',
    pack: 'costa_brava',
    category: { ca: 'Coses que la tramuntana fa volar al Cap de Creus' },
    examples: [{ ca: 'Para-sol' }, { ca: 'Tovallola' }]
  },
  {
    id: 'bm16',
    spice: 'correfoc',
    pack: 'costa_brava',
    category: { ca: 'Situacions clàssiques d’un càmping d’estiu' },
    examples: [{ ca: 'Picada de mosquit' }, { ca: 'Picar les piquetes' }]
  },
  {
    id: 'bm17',
    spice: 'raval',
    pack: 'costa_brava',
    category: { ca: 'Tragèdies menors en una caleta de Begur o Tossa' },
    examples: [{ ca: 'Pisar una garota' }, { ca: 'Sense cobertura' }]
  },

  // --- BARCELONA ---
  {
    id: 'bm18',
    spice: 'vermut',
    pack: 'barcelona',
    category: { ca: 'Barris o places coneguts de Barcelona' },
    examples: [{ ca: 'Gràcia' }, { ca: 'El Born' }]
  },
  {
    id: 'bm19',
    spice: 'vermut',
    pack: 'barcelona',
    category: { ca: 'Parades del metro de Barcelona' },
    examples: [{ ca: 'Diagonal' }, { ca: 'Sants Estació' }]
  },
  {
    id: 'bm20',
    spice: 'correfoc',
    pack: 'barcelona',
    category: { ca: 'Excuses típiques de Rodalies quan el tren no arriba' },
    examples: [{ ca: 'Incidència tècnica' }, { ca: 'Senyalització avariada' }]
  },
  {
    id: 'bm21',
    spice: 'correfoc',
    pack: 'barcelona',
    category: { ca: 'Coses absurdament cares en un pis de l’Eixample' },
    examples: [{ ca: 'Un balcó de 1 m' }, { ca: 'Una plaça de moto' }]
  },
  {
    id: 'bm22',
    spice: 'raval',
    pack: 'barcelona',
    category: { ca: 'Coses que veus al metro de Barcelona passades les 2 AM' },
    examples: [{ ca: 'Algú amb un con' }, { ca: 'Kebab en equilibri' }]
  },

  // --- SOBRETAULA ---
  {
    id: 'bm23',
    spice: 'vermut',
    pack: 'sobretaula',
    category: { ca: 'Tapes o platets que mai falten a un bon vermut' },
    examples: [{ ca: 'Olives farcides' }, { ca: 'Patates braves' }]
  },
  {
    id: 'bm24',
    spice: 'vermut',
    pack: 'sobretaula',
    category: { ca: 'Ingredients d’un pa amb tomàquet o d’una calçotada' },
    examples: [{ ca: 'Oli d’oliva' }, { ca: 'Salsa romesco' }]
  },
  {
    id: 'bm25',
    spice: 'vermut',
    pack: 'sobretaula',
    category: { ca: 'Frases típiques d’una iaia catalana a la taula' },
    examples: [{ ca: 'Menja més!' }, { ca: 'No t’aprimis!' }]
  },
  {
    id: 'bm26',
    spice: 'correfoc',
    pack: 'sobretaula',
    category: { ca: 'Temes que encenen una discussió de sobretaula en 10 segons' },
    examples: [{ ca: 'Dividir el compte' }, { ca: 'Truita amb ceba' }]
  },
  {
    id: 'bm27',
    spice: 'raval',
    pack: 'sobretaula',
    category: { ca: 'Objectes inútils que tota casa catalana guarda en un calaix' },
    examples: [{ ca: 'Gomes elàstiques' }, { ca: 'Sobre de quètxup' }]
  },

  // --- FESTA ---
  {
    id: 'bm28',
    spice: 'vermut',
    pack: 'festa',
    category: { ca: 'Coses que no falten a una Festa Major de poble' },
    examples: [{ ca: 'Gegants' }, { ca: 'Orquestra de versions' }]
  },
  {
    id: 'bm29',
    spice: 'vermut',
    pack: 'festa',
    category: { ca: 'Grups o cantants clàssics de festa catalana' },
    examples: [{ ca: 'Sopa de Cabra' }, { ca: 'Oques Grasses' }]
  },
  {
    id: 'bm30',
    spice: 'correfoc',
    pack: 'festa',
    category: { ca: 'Roba o accessoris per sobreviure a un Correfoc' },
    examples: [{ ca: 'Mocador de coll' }, { ca: 'Roba de cotó' }]
  },
  {
    id: 'bm31',
    spice: 'raval',
    pack: 'festa',
    category: { ca: 'Excuses per dir "demà no puc quedar" després de festa' },
    examples: [{ ca: 'Tinc mal de cap' }, { ca: 'Fa molta calor' }]
  },
  {
    id: 'bm32',
    spice: 'raval',
    pack: 'festa',
    category: { ca: 'Coses que et dius a tu mateix abans de demanar l’última ronda' },
    examples: [{ ca: 'Aquesta i marxo' }, { ca: 'Aigua després!' }]
  },

  // --- NADAL ---
  {
    id: 'bm33',
    spice: 'vermut',
    pack: 'nadal',
    category: { ca: 'Menjars i postres sagrats del Nadal català' },
    examples: [{ ca: 'Escudella' }, { ca: 'Neules i torró' }]
  },
  {
    id: 'bm34',
    spice: 'vermut',
    pack: 'nadal',
    category: { ca: 'Figures o elements d’un pessebre català' },
    examples: [{ ca: 'El Caganer' }, { ca: 'Molsa de bosc' }]
  },
  {
    id: 'bm35',
    spice: 'correfoc',
    pack: 'nadal',
    category: { ca: 'Regals decebedors que et pot cagar el Tió' },
    examples: [{ ca: 'Carbó dolç' }, { ca: 'Un parell de mitjons' }]
  },
  {
    id: 'bm36',
    spice: 'correfoc',
    pack: 'nadal',
    category: { ca: 'Coses que passen durant el dinar de Sant Esteve' },
    examples: [{ ca: 'Canelons infinits' }, { ca: 'Cava a mitja tarda' }]
  },
  {
    id: 'bm37',
    spice: 'vermut',
    pack: 'nadal',
    category: { ca: 'Personatges o moments típics dels Pastorets' },
    examples: [{ ca: 'Lluquet i Rovelló' }, { ca: 'Satanàs amb fum' }]
  },
  {
    id: 'bm38',
    spice: 'correfoc',
    pack: 'nadal',
    category: { ca: 'Coses que sempre fallen durant les campanades de Cap d’Any' },
    examples: [{ ca: 'Començar pels quarts' }, { ca: 'Escanyar-se amb el raïm' }]
  },
  {
    id: 'bm39',
    spice: 'vermut',
    pack: 'nadal',
    category: { ca: 'Ingredients d’una bona escudella i carn d’olla' },
    examples: [{ ca: 'Galets gegants' }, { ca: 'La pilota' }]
  },
  {
    id: 'bm40',
    spice: 'vermut',
    pack: 'nadal',
    category: { ca: 'Sorpreses o rituals del Tortell i la nit de Reis' },
    examples: [{ ca: 'Trobar la fava' }, { ca: 'Carbó dolç' }]
  }
];

export const QUI_COLLA_DB = [
  // --- GIRONA ---
  { id: 'qc1', spice: 'vermut', pack: 'girona', prompt: { ca: 'Qui de la colla faria una cua de 50 minuts per fer-se una foto a Temps de Flors?' } },
  { id: 'qc2', spice: 'vermut', pack: 'girona', prompt: { ca: 'Qui acabaria esbufegant a la meitat de les escales de la Catedral de Girona?' } },
  { id: 'qc3', spice: 'correfoc', pack: 'girona', prompt: { ca: 'Qui faria el petó al Cul de la Lleona dues vegades «per assegurar-se»?' } },
  { id: 'qc4', spice: 'correfoc', pack: 'girona', prompt: { ca: 'Qui es perdria caminant pel Barri Vell amb el mapa obert?' } },
  { id: 'qc5', spice: 'vermut', pack: 'girona', prompt: { ca: 'Qui trauria 40 fotos idèntiques de les cases de l’Onyar des del pont Eiffel?' } },
  { id: 'qc6', spice: 'raval', pack: 'girona', prompt: { ca: 'Qui acabaria tancant les barraques de la Devesa per Fires de Sant Narcís sota la pluja?' } },

  // --- BANYOLES ---
  { id: 'qc7', spice: 'vermut', pack: 'banyoles', prompt: { ca: 'Qui convertiria una volta tranquil·la a l’Estany en una competició olímpica?' } },
  { id: 'qc8', spice: 'vermut', pack: 'banyoles', prompt: { ca: 'Qui compraria una pesquera a l’Estany si guanyés la loteria?' } },
  { id: 'qc9', spice: 'correfoc', pack: 'banyoles', prompt: { ca: 'Qui juraria haver vist el Monstre de Banyoles després d’un sol vermut?' } },
  { id: 'qc10', spice: 'correfoc', pack: 'banyoles', prompt: { ca: 'Qui seria el primer a bolcar una barca de rem davant Porqueres?' } },
  { id: 'qc11', spice: 'vermut', pack: 'banyoles', prompt: { ca: 'Qui s’apuntaria a viure una setmana sense mòbil a les cabanes neolítiques de la Draga?' } },
  { id: 'qc12', spice: 'raval', pack: 'banyoles', prompt: { ca: 'Qui es llançaria a l’Estany ple de roba a mitjanit per una aposta absurda?' } },

  // --- COSTA BRAVA ---
  { id: 'qc13', spice: 'vermut', pack: 'costa_brava', prompt: { ca: 'Qui baixaria a clavar la tovallola a una caleta de Begur a les 7 del matí?' } },
  { id: 'qc14', spice: 'vermut', pack: 'costa_brava', prompt: { ca: 'Qui arribaria amb xancletes a fer un tram exigent del camí de ronda?' } },
  { id: 'qc15', spice: 'correfoc', pack: 'costa_brava', prompt: { ca: 'Qui perdria el para-sol per la tramuntana a Cadaqués o al Cap de Creus?' } },
  { id: 'qc16', spice: 'correfoc', pack: 'costa_brava', prompt: { ca: 'Qui trigaria dues hores a muntar una tenda «automàtica» al càmping?' } },
  { id: 'qc17', spice: 'vermut', pack: 'costa_brava', prompt: { ca: 'Qui s’emocionaria cantant havaneres a Calella de Palafrugell?' } },
  { id: 'qc18', spice: 'raval', pack: 'costa_brava', prompt: { ca: 'Qui es menjaria mitja dotzena de garotes abans de preguntar què són?' } },

  // --- BARCELONA ---
  { id: 'qc19', spice: 'vermut', pack: 'barcelona', prompt: { ca: 'Qui faria veure que no parla anglès quan un turista li pregunta per la Sagrada Família?' } },
  { id: 'qc20', spice: 'correfoc', pack: 'barcelona', prompt: { ca: 'Qui faria servir el retard de Rodalies com a excusa encara que vingui caminant?' } },
  { id: 'qc21', spice: 'vermut', pack: 'barcelona', prompt: { ca: 'Qui trobaria encantador un pis de 28 m² a l’Eixample «per la llum del celobert»?' } },
  { id: 'qc22', spice: 'correfoc', pack: 'barcelona', prompt: { ca: 'Qui s’adormiria al metro de l’L3 i apareixeria a l’altra punta de la ciutat?' } },
  { id: 'qc23', spice: 'raval', pack: 'barcelona', prompt: { ca: 'Qui acabaria pagant 18 € per un còctel minúscul en una terrassa del Born?' } },
  { id: 'qc24', spice: 'raval', pack: 'barcelona', prompt: { ca: 'Qui començaria una discussió filosòfica dins un kebab del Raval a les 4 AM?' } },

  // --- SOBRETAULA ---
  { id: 'qc25', spice: 'vermut', pack: 'sobretaula', prompt: { ca: 'Qui es menjaria l’última patata brava mentre pregunta si algú més la vol?' } },
  { id: 'qc26', spice: 'vermut', pack: 'sobretaula', prompt: { ca: 'Qui treu la calculadora del mòbil per dividir un compte de 23,40 €?' } },
  { id: 'qc27', spice: 'correfoc', pack: 'sobretaula', prompt: { ca: 'Qui faria una migdiada «de 10 minuts» al sofà i es despertaria de nit?' } },
  { id: 'qc28', spice: 'correfoc', pack: 'sobretaula', prompt: { ca: 'Qui defensaria amb passió que l’allioli seu és el millor de Catalunya?' } },
  { id: 'qc29', spice: 'vermut', pack: 'sobretaula', prompt: { ca: 'Qui allargaria la sobretaula de diumenge fins que el cambrer apugés les cadires?' } },
  { id: 'qc30', spice: 'raval', pack: 'sobretaula', prompt: { ca: 'Qui deixaria anar un secret familiar enorme just abans del cafè i marxaria?' } },

  // --- FESTA ---
  { id: 'qc31', spice: 'vermut', pack: 'festa', prompt: { ca: 'Qui diu sempre «només una horeta i a casa» i acaba esmorzant xurros?' } },
  { id: 'qc32', spice: 'correfoc', pack: 'festa', prompt: { ca: 'Qui es ficaria just sota la pluja d’espurnes del Correfoc amb samarreta sintètica?' } },
  { id: 'qc33', spice: 'correfoc', pack: 'festa', prompt: { ca: 'Qui segrestaria el micròfon del karaoke per cantar Sopa de Cabra?' } },
  { id: 'qc34', spice: 'raval', pack: 'festa', prompt: { ca: 'Qui desapareixeria de la colla a la francesa sense enviar ni un missatge?' } },
  { id: 'qc35', spice: 'raval', pack: 'festa', prompt: { ca: 'Qui arribaria l’endemà a dinar amb ulleres de sol i zero explicacions?' } },
  { id: 'qc36', spice: 'vermut', pack: 'festa', prompt: { ca: 'Qui es faria amic íntim d’un grup de desconeguts a la cua dels lavabos?' } },

  // --- NADAL ---
  { id: 'qc37', spice: 'vermut', pack: 'nadal', prompt: { ca: 'Qui picaria el Tió amb més entusiasme que els nens petits?' } },
  { id: 'qc38', spice: 'vermut', pack: 'nadal', prompt: { ca: 'Qui s’atiparia de galets i pilota abans que arribés el segon plat?' } },
  { id: 'qc39', spice: 'correfoc', pack: 'nadal', prompt: { ca: 'Qui regalaria la pitjor broma possible a l’amic invisible?' } },
  { id: 'qc40', spice: 'correfoc', pack: 'nadal', prompt: { ca: 'Qui amagaria el Caganer en un lloc tan absurd que ningú el trobaria fins a Pasqua?' } },
  { id: 'qc41', spice: 'vermut', pack: 'nadal', prompt: { ca: 'Qui repetiria canelons de Sant Esteve tres cops i després diria «ara una infusió»?' } },
  { id: 'qc42', spice: 'raval', pack: 'nadal', prompt: { ca: 'Qui obriria una ampolla de cava contra el llum del menjador per Cap d’Any?' } },
  { id: 'qc43', spice: 'vermut', pack: 'nadal', prompt: { ca: 'Qui s’oferiria a fer de dimoni als Pastorets només per poder portar banyes i capa?' } },
  { id: 'qc44', spice: 'vermut', pack: 'nadal', prompt: { ca: 'Qui amagaria la fava del Tortell de Reis sota el tovalló per no haver de pagar-lo?' } },
  { id: 'qc45', spice: 'correfoc', pack: 'nadal', prompt: { ca: 'Qui començaria a menjar-se el raïm durant els quarts de Cap d’Any i després ho negaria?' } },
  { id: 'qc46', spice: 'vermut', pack: 'nadal', prompt: { ca: 'Qui continuaria menjant neules i torrons a finals de febrer com si res?' } }
];

export const PREU_JUST_DB = [
  // --- GIRONA ---
  {
    id: 'pj1',
    spice: 'vermut',
    pack: 'girona',
    question: { ca: 'Quants graons té en total l’escalinata de la Catedral de Girona?' },
    answer: 90,
    min: 30,
    max: 180,
    step: 1,
    unit: 'graons',
    note: { ca: 'En té 90 repartits en tres trams: 33, 28 i 29 graons.' }
  },
  {
    id: 'pj2',
    spice: 'vermut',
    pack: 'girona',
    question: { ca: 'En quin any va construir l’empresa Eiffel el Pont de les Peixateries Velles de Girona?' },
    answer: 1877,
    min: 1820,
    max: 1940,
    step: 1,
    unit: 'any',
    note: { ca: 'Va ser inaugurat el 1877 i va costar 22.500 pessetes.' }
  },
  {
    id: 'pj3',
    spice: 'vermut',
    pack: 'girona',
    question: { ca: 'Quantes hectàrees ocupa aproximadament el Parc de la Devesa de Girona?' },
    answer: 40,
    min: 5,
    max: 120,
    step: 1,
    unit: 'ha',
    note: { ca: 'Unes 40 ha amb prop de 2.500 plàtans monumentals (estimació).' }
  },
  {
    id: 'pj4',
    spice: 'correfoc',
    pack: 'girona',
    question: { ca: 'Quants plàtans hi ha aproximadament plantats al Parc de la Devesa de Girona?' },
    answer: 2500,
    min: 400,
    max: 6000,
    step: 50,
    unit: 'arbres',
    note: { ca: 'Hi viuen uns 2.500 plàtans aproximadament, molts centenaris.' }
  },
  {
    id: 'pj5',
    spice: 'vermut',
    pack: 'girona',
    question: { ca: 'Quants quilòmetres hi ha aprox. per carretera entre Barcelona i Girona?' },
    answer: 100,
    min: 40,
    max: 200,
    step: 5,
    unit: 'km',
    note: { ca: 'Aproximadament 100 km seguint l’AP-7.' }
  },

  // --- BANYOLES ---
  {
    id: 'pj6',
    spice: 'vermut',
    pack: 'banyoles',
    question: { ca: 'Quina llargada té aproximadament la volta habitual a peu a l’Estany de Banyoles?' },
    answer: 6.7,
    min: 2,
    max: 16,
    step: 0.1,
    unit: 'km',
    note: { ca: 'El perímetre a escala humana és de 6.650 m (aprox. 6,7 km).' }
  },
  {
    id: 'pj7',
    spice: 'vermut',
    pack: 'banyoles',
    question: { ca: 'Quantes pesqueres històriques envolten l’Estany de Banyoles?' },
    answer: 20,
    min: 5,
    max: 60,
    step: 1,
    unit: 'pesqueres',
    note: { ca: 'Hi ha un conjunt protegit de 20 pesqueres a la vora de l’Estany.' }
  },
  {
    id: 'pj8',
    spice: 'correfoc',
    pack: 'banyoles',
    question: { ca: 'Quina profunditat màxima arriba a tenir la cubeta més fonda de l’Estany de Banyoles?' },
    answer: 130,
    min: 20,
    max: 220,
    step: 2,
    unit: 'm',
    note: { ca: 'La mitjana és de 14,8 m, però la cubeta III baixa fins a uns 130 m!' }
  },
  {
    id: 'pj9',
    spice: 'vermut',
    pack: 'banyoles',
    question: { ca: 'Quants metres de llargada màxima fa l’Estany de Banyoles de punta a punta?' },
    answer: 2150,
    min: 500,
    max: 5000,
    step: 50,
    unit: 'm',
    note: { ca: 'Fa 2.150 metres de llargada màxima (poc més de 2 km).' }
  },
  {
    id: 'pj10',
    spice: 'correfoc',
    pack: 'banyoles',
    question: { ca: 'Quants anys d’antiguitat té aprox. el poblat neolític de la Draga a Banyoles?' },
    answer: 7300,
    min: 2000,
    max: 12000,
    step: 100,
    unit: 'anys',
    note: { ca: 'Restes conservades sota l’aigua de fa aproximadament 7.300 anys.' }
  },

  // --- COSTA BRAVA ---
  {
    id: 'pj11',
    spice: 'vermut',
    pack: 'costa_brava',
    question: { ca: 'Quants quilòmetres de litoral recorre la Costa Brava de Blanes a Portbou?' },
    answer: 214,
    min: 60,
    max: 420,
    step: 2,
    unit: 'km',
    note: { ca: 'Aproximadament 214 km de costa, cales i penya-segats.' }
  },
  {
    id: 'pj12',
    spice: 'vermut',
    pack: 'costa_brava',
    question: { ca: 'Quants quilòmetres fa aprox. el sender GR-92 (Camí de Ronda) per la Costa Brava?' },
    answer: 205,
    min: 50,
    max: 400,
    step: 5,
    unit: 'km',
    note: { ca: 'Més de 200 km dividits en una desena d’etapes (estimació).' }
  },
  {
    id: 'pj13',
    spice: 'vermut',
    pack: 'costa_brava',
    question: { ca: 'En quin any es va batejar públicament la costa gironina amb el nom de «Costa Brava»?' },
    answer: 1908,
    min: 1850,
    max: 1960,
    step: 1,
    unit: 'any',
    note: { ca: 'Ferran Agulló va popularitzar el nom el 1908 en un article.' }
  },
  {
    id: 'pj14',
    spice: 'correfoc',
    pack: 'costa_brava',
    question: { ca: 'Quin preu aprox. té una ració generosa de garotes a un restaurant de la Costa Brava?' },
    answer: 22,
    min: 6,
    max: 55,
    step: 1,
    unit: '€',
    note: { ca: 'Estimació orientativa segons temporada i local.' }
  },
  {
    id: 'pj15',
    spice: 'correfoc',
    pack: 'costa_brava',
    question: { ca: 'Quant costa aprox. una nit de càmping en parcel·la bàsica per a dues persones a l’agost?' },
    answer: 52,
    min: 15,
    max: 130,
    step: 1,
    unit: '€',
    note: { ca: 'Preu aproximat orientatiu en temporada alta.' }
  },

  // --- BARCELONA ---
  {
    id: 'pj16',
    spice: 'vermut',
    pack: 'barcelona',
    question: { ca: 'Quina altitud té el cim del Tibidabo sobre el nivell del mar?' },
    answer: 512,
    min: 200,
    max: 900,
    step: 2,
    unit: 'm',
    note: { ca: 'És el punt més alt de la serra de Collserola (512 m).' }
  },
  {
    id: 'pj17',
    spice: 'vermut',
    pack: 'barcelona',
    question: { ca: 'Quantes línies operen en total a la xarxa de metro de Barcelona?' },
    answer: 12,
    min: 4,
    max: 24,
    step: 1,
    unit: 'línies',
    note: { ca: '12 línies sumant els serveis integrats de metro.' }
  },
  {
    id: 'pj18',
    spice: 'vermut',
    pack: 'barcelona',
    question: { ca: 'En quin any van començar oficialment les obres de la Sagrada Família?' },
    answer: 1882,
    min: 1820,
    max: 1940,
    step: 1,
    unit: 'any',
    note: { ca: 'Va començar el 1882 i Gaudí en va assumir la direcció el 1883.' }
  },
  {
    id: 'pj19',
    spice: 'correfoc',
    pack: 'barcelona',
    question: { ca: 'Quin lloguer mensual aprox. es demana per un pis petit d’una habitació al centre de Barcelona?' },
    answer: 1250,
    min: 500,
    max: 2500,
    step: 25,
    unit: '€',
    note: { ca: 'Estimació orientativa del mercat urbà recent.' }
  },
  {
    id: 'pj20',
    spice: 'raval',
    pack: 'barcelona',
    question: { ca: 'Quant costa aprox. un còctel en una terrassa de moda del Born un dissabte a la nit?' },
    answer: 14,
    min: 5,
    max: 30,
    step: 1,
    unit: '€',
    note: { ca: 'Estimació orientativa; alguns locals cobren encara més.' }
  },

  // --- SOBRETAULA ---
  {
    id: 'pj21',
    spice: 'vermut',
    pack: 'sobretaula',
    question: { ca: 'Quant costa aprox. un vermut amb sifó i olives en una bodega de barri?' },
    answer: 4.5,
    min: 1.5,
    max: 12,
    step: 0.5,
    unit: '€',
    note: { ca: 'Preu orientatiu mitjà segons barri i marca.' }
  },
  {
    id: 'pj22',
    spice: 'vermut',
    pack: 'sobretaula',
    question: { ca: 'Quin preu aprox. té una ració de patates braves casolanes en una terrassa?' },
    answer: 6.5,
    min: 2.5,
    max: 15,
    step: 0.5,
    unit: '€',
    note: { ca: 'Estimació orientativa fora de zones hiperturístiques.' }
  },
  {
    id: 'pj23',
    spice: 'vermut',
    pack: 'sobretaula',
    question: { ca: 'Quant pesa aprox. un fuet estàndard dels que es venen al supermercat?' },
    answer: 170,
    min: 60,
    max: 450,
    step: 10,
    unit: 'g',
    note: { ca: 'Normalment ronda entre els 150 i els 180 grams (aprox.).' }
  },
  {
    id: 'pj24',
    spice: 'correfoc',
    pack: 'sobretaula',
    question: { ca: 'Quant costa aprox. un menú de calçotada complet en una masia de cap de setmana?' },
    answer: 42,
    min: 18,
    max: 85,
    step: 1,
    unit: '€',
    note: { ca: 'Preu orientatiu amb calçots, carn, vi, crema i cafè.' }
  },

  // --- FESTA ---
  {
    id: 'pj25',
    spice: 'vermut',
    pack: 'festa',
    question: { ca: 'Quant costa aprox. un got reutilitzable + cervesa a una barraca de Festa Major?' },
    answer: 4,
    min: 1,
    max: 10,
    step: 0.5,
    unit: '€',
    note: { ca: 'Estimació orientativa (sovint 3 € la beguda + 1 € el got).' }
  },
  {
    id: 'pj26',
    spice: 'correfoc',
    pack: 'festa',
    question: { ca: 'Quants metres pot arribar a fer d’alçada un gegant clàssic de Festa Major?' },
    answer: 3.8,
    min: 1.5,
    max: 6.5,
    step: 0.1,
    unit: 'm',
    note: { ca: 'La majoria se situen entre 3,5 i 4 metres aproximadament.' }
  },
  {
    id: 'pj27',
    spice: 'correfoc',
    pack: 'festa',
    question: { ca: 'Quants segons dura aprox. la traca final d’una Festa Major de poble petit?' },
    answer: 45,
    min: 10,
    max: 180,
    step: 5,
    unit: 'segons',
    note: { ca: 'Estimació orientativa; a les ciutats grans encara més!' }
  },
  {
    id: 'pj28',
    spice: 'raval',
    pack: 'festa',
    question: { ca: 'Quants minuts es pot arribar a fer cua aprox. al lavabo portàtil d’un concert ple?' },
    answer: 18,
    min: 2,
    max: 60,
    step: 1,
    unit: 'minuts',
    note: { ca: 'Estimació humorística però dolorosament realista.' }
  },

  // --- NADAL ---
  {
    id: 'pj29',
    spice: 'vermut',
    pack: 'nadal',
    question: { ca: 'Quants raïms es mengen per tradició durant les campanades de Cap d’Any?' },
    answer: 12,
    min: 3,
    max: 30,
    step: 1,
    unit: 'raïms',
    note: { ca: 'Un per cada campanada de mitjanit!' }
  },
  {
    id: 'pj30',
    spice: 'vermut',
    pack: 'nadal',
    question: { ca: 'En quina data se celebra tradicionalment Sant Esteve (dia dels canelons)?' },
    answer: 26,
    min: 20,
    max: 31,
    step: 1,
    unit: 'des.',
    note: { ca: 'El 26 de desembre, festiu a Catalunya.' }
  },
  {
    id: 'pj31',
    spice: 'correfoc',
    pack: 'nadal',
    question: { ca: 'Quants euros costa aprox. una barra bona de torró artesà de Xixona o d’Agramunt?' },
    answer: 11,
    min: 3,
    max: 28,
    step: 1,
    unit: '€',
    note: { ca: 'Preu aproximat orientatiu en pastisseria o botiga especialitzada.' }
  },
  {
    id: 'pj32',
    spice: 'correfoc',
    pack: 'nadal',
    question: { ca: 'Quants dies falten des del primer diumenge d’Advent fins a Nadal aproximadament?' },
    answer: 25,
    min: 10,
    max: 45,
    step: 1,
    unit: 'dies',
    note: { ca: 'Varia entre 22 i 28 dies segons el calendari de cada any (aprox. 25).' }
  },
  {
    id: 'pj33',
    spice: 'vermut',
    pack: 'nadal',
    question: { ca: 'Quants diners costa aprox. un Tortell de Reis artesanal per a 6–8 persones a una pastisseria catalana?' },
    answer: 32,
    min: 12,
    max: 60,
    step: 2,
    unit: '€',
    note: { ca: 'Depèn de si és de massapà, nata o trufa (orientatiu ~28–36 €).' }
  },
  {
    id: 'pj34',
    spice: 'vermut',
    pack: 'nadal',
    question: { ca: 'Quina data exacta marca el dia dels Reis Mags i el Tortell?' },
    answer: 6,
    min: 1,
    max: 15,
    step: 1,
    unit: 'gener',
    note: { ca: 'El 6 de gener és l’Epifania i el dia del Tortell de Reis.' }
  },
  {
    id: 'pj35',
    spice: 'correfoc',
    pack: 'nadal',
    question: { ca: 'Quants anys aproximats fa que Josep Maria Folch i Torres va estrenar Els Pastorets (1916)?' },
    answer: 110,
    min: 50,
    max: 160,
    step: 5,
    unit: 'anys',
    note: { ca: 'Estrenats al Teatre Romea de Barcelona el 24 de desembre de 1916!' }
  },
  {
    id: 'pj36',
    spice: 'vermut',
    pack: 'nadal',
    question: { ca: 'Quants dies hi ha entre el dinar de Nadal (25 des) i el dia de Reis (6 gen)?' },
    answer: 12,
    min: 5,
    max: 20,
    step: 1,
    unit: 'dies',
    note: { ca: 'Dotze dies intensos entre escudella, canelons, Cap d’Any i tortell!' }
  }
];
