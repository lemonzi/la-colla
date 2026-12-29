/**
 * Base de dades extra 100% en català per a LA COLLA.
 * 5 nous packs temàtics repartits entre els 8 modes de joc:
 *   - 'tarragona' : Tarragona, Reus, Valls, PortAventura, Delta de l’Ebre i Santa Tecla
 *   - 'lleida'    : Lleida i Ponent, boira espessa, caragols a la llauna, Seu Vella i fruita dolça
 *   - 'pirineu'   : Pirineu, Cerdanya, Vall d’Aran, Andorra, neu, bolets i peatge del Cadí
 *   - 'valles'    : Vallès, Sabadell vs Terrassa, FGC vs Rodalies, la Mola, Granollers i Sant Cugat
 *   - 'cap_dany'  : Especial Cap d’Any (12 raïms, campanades, cotilló, xurros i ressaca de l’1)
 *
 * Tots els identificadors duen prefix 'x_' per evitar col·lisions amb
 * content-db.js i new-modes-db.js.
 * Nivells de rauxa (spice): 'vermut' | 'correfoc' | 'raval'
 */

export const EXTRA_CAGANER_SPECTRUMS = [
  // --- TARRAGONA ---
  {
    id: 'x_sp1',
    spice: 'vermut',
    pack: 'tarragona',
    left: { ca: 'Blasfèmia que faria plorar una avellana' },
    right: { ca: 'Pla sagrat de diumenge al vermut de Reus' },
    hints: {
      ca: [
        'Demanar olives farcides i sifó ben fred',
        'Dir que els calçots de Valls són cebes bullides',
        'Beure vermut de Reus amb gel i una pell de taronja'
      ]
    }
  },
  {
    id: 'x_sp2',
    spice: 'vermut',
    pack: 'tarragona',
    left: { ca: 'Llenya monumental abans d’aixecar l’aleta' },
    right: { ca: 'Postura impecable de castell de gamma extra' },
    hints: {
      ca: [
        'Fer pinya aguantant un desconegut suat',
        'Estrenar faixa de sis metres sense saber cordar-la',
        'Pujar al Shambhala just després de dinar arròs del Delta'
      ]
    }
  },
  {
    id: 'x_sp3',
    spice: 'correfoc',
    pack: 'tarragona',
    left: { ca: 'Calma zen entre flamencs al Delta de l’Ebre' },
    right: { ca: 'Atac de pànic per un núvol de mosquits' },
    hints: {
      ca: [
        'Anar en bici pels arrossars amb vent de cara',
        'Intentar fer una foto al Trabucador sense sorra als ulls',
        'Dormir amb la finestra oberta a Deltebre a l’agost'
      ]
    }
  },
  {
    id: 'x_sp4',
    spice: 'raval',
    pack: 'tarragona',
    left: { ca: 'Festa major fina per Santa Tecla' },
    right: { ca: 'Escàndol d’estiu a primera línia de Salou' },
    hints: {
      ca: [
        'Acabar la mamadeta mirant el Balcó del Mediterrani',
        'Lligar amb algú que porta una tovallola de PortAventura',
        'Fer un pilar espontani a la Rambla Nova a les 5 AM'
      ]
    }
  },

  // --- LLEIDA ---
  {
    id: 'x_sp5',
    spice: 'vermut',
    pack: 'lleida',
    left: { ca: 'Plana tranquil·la de Ponent amb peres i oli nou' },
    right: { ca: 'Apocalipsi de calor seca a 42 graus' },
    hints: {
      ca: [
        'Buscar l’única ombra de la plaça de Sant Joan',
        'Fer una coca de recapte en un cotxe aparcat al sol',
        'Berenar pa amb oli de les Garrigues i sucre'
      ]
    }
  },
  {
    id: 'x_sp6',
    spice: 'vermut',
    pack: 'lleida',
    left: { ca: 'Visibilitat de postal des de la Seu Vella' },
    right: { ca: 'Boira de Ponent que et fa perdre el propi nas' },
    hints: {
      ca: [
        'Sortir de casa i no veure ni el cotxe del davant',
        'Anar a buscar el pa a les 10 del matí amb llums antiboira',
        'Intentar explicar a algú de Barcelona que «lo fred» no és broma'
      ]
    }
  },
  {
    id: 'x_sp7',
    spice: 'correfoc',
    pack: 'lleida',
    left: { ca: 'Dinar fi de diumenge amb tovalló de roba' },
    right: { ca: 'Batalla campal de caragols a la llauna' },
    hints: {
      ca: [
        'Menjar panadons sense fer ni una molla',
        'Arribar a l’Aplec del Caragol en dejú des del dijous',
        'Suplicar un escuradents extra quan ja portes 40 closques'
      ]
    }
  },
  {
    id: 'x_sp8',
    spice: 'raval',
    pack: 'lleida',
    left: { ca: 'Floreta tendra amb accent de Lleida' },
    right: { ca: 'Sortida d’un estirabot que rebenta la primera cita' },
    hints: {
      ca: [
        'Dir «vine cap aquí, xiqueta» amb bona intenció',
        'Presumir que fas uns caragols millors que la seua iaia',
        'Confessar que no suportes l’allioli just al mig de l’Aplec'
      ]
    }
  },

  // --- PIRINEU ---
  {
    id: 'x_sp9',
    spice: 'vermut',
    pack: 'pirineu',
    left: { ca: 'Excursionista de diumenge que puja amb bambes blanques i roba acabada d’estrenar' },
    right: { ca: 'Excursionista curtit amb botes de pell i mapa en paper' },
    hints: {
      ca: [
        'Preguntar si al cim d’un tres-mil hi ha wifi o bar',
        'Collir rovellons en silenci i sense dir mai el lloc',
        'Fer fotos a una vaca des de massa a prop'
      ]
    }
  },
  {
    id: 'x_sp10',
    spice: 'correfoc',
    pack: 'pirineu',
    left: { ca: 'Atracament a mà armada pitjor que el túnel del Cadí' },
    right: { ca: 'Inversió intel·ligent de muntanya' },
    hints: {
      ca: [
        'Omplir el dipòsit i comprar un cartró a Andorra',
        'Pagar un forfet de dia sencer per fer tres baixades i una lesió',
        'Comprar formatge d’Urgell directament al productor'
      ]
    }
  },
  {
    id: 'x_sp11',
    spice: 'correfoc',
    pack: 'pirineu',
    left: { ca: 'Silenci idíl·lic de cabana de pedra' },
    right: { ca: 'Drama de pel·lícula de terror amb un ós rondant' },
    hints: {
      ca: [
        'Sentir cruixir una branca sortint a pixar a les 2 AM',
        'Anar a fer trinxat al vespre després de sis hores de neu',
        'Perdre una bota d’esquí al fang del pàrquing'
      ]
    }
  },
  {
    id: 'x_sp12',
    spice: 'raval',
    pack: 'pirineu',
    left: { ca: 'Tarda tranquil·la de xocolata calenta al refugi' },
    right: { ca: 'Après-ski desbocat amb botes d’esquí sobre la taula' },
    hints: {
      ca: [
        'Compartir una manta davant la llar de foc amb el grup',
        'Pujar al telecadira amb ressacota i ulleres de sol negres',
        'Lligar al pàrquing de pistes vestit amb un anorac de neó'
      ]
    }
  },

  // --- VALLÈS ---
  {
    id: 'x_sp13',
    spice: 'vermut',
    pack: 'valles',
    left: { ca: 'Purgatori etern a la C-58 un divendres a les 6' },
    right: { ca: 'Diumenge gloriós de botifarra del Vallès i vermut' },
    hints: {
      ca: [
        'Anar a IKEA de Sabadell «només a mirar una làmpada»',
        'Pujar a la Mola abans que arribin les cues',
        'Creuar l’AP-7 amb pluja i tres camions avançant-se'
      ]
    }
  },
  {
    id: 'x_sp14',
    spice: 'correfoc',
    pack: 'valles',
    left: { ca: 'Pau veïnal entre comarques germanes' },
    right: { ca: 'Guerra civil Sabadell contra Terrassa' },
    hints: {
      ca: [
        'Dir que els FGC van més puntuals que Rodalies',
        'Bromejar sobre qui té la festa major més autèntica',
        'Confondre un ceballut amb un egarenc en públic'
      ]
    }
  },
  {
    id: 'x_sp15',
    spice: 'correfoc',
    pack: 'valles',
    left: { ca: 'Gastronomia popular de mercat de polígon' },
    right: { ca: 'Xou de gent amb jersei lligat a les espatlles a Sant Cugat' },
    hints: {
      ca: [
        'Esmorzar forquilla amb mongetes del ganxet al costat d’una nau',
        'Demanar un cafè amb llet de civada descrivint el teu ioga',
        'Defensar els Blancs o els Blaus de Granollers com si hi anés la vida'
      ]
    }
  },
  {
    id: 'x_sp16',
    spice: 'raval',
    pack: 'valles',
    left: { ca: 'Cita innocent passejant pel monestir' },
    right: { ca: 'Confessió explosiva al pàrquing del Parc Audiovisual' },
    hints: {
      ca: [
        'Donar-se un petó d’amagat al vagó dels FGC',
        'Anar a muntar un armari suec amb la parella nova i acabar separats',
        'Explicar un secret de la colla tornant de Festa Major de Granollers'
      ]
    }
  },

  // --- CAP D’ANY ---
  {
    id: 'x_sp17',
    spice: 'vermut',
    pack: 'cap_dany',
    left: { ca: 'Mentida èpica que mor el 3 de gener a la tarda' },
    right: { ca: 'Propòsit realista que arriba viu al març' },
    hints: {
      ca: [
        'Apuntar-se al gimnàs i anar-hi dos dimarts seguits',
        'Prometre aprendre un idioma nou mirant sèries',
        'Deixar d’obrir el grup de WhatsApp de la família'
      ]
    }
  },
  {
    id: 'x_sp18',
    spice: 'vermut',
    pack: 'cap_dany',
    left: { ca: 'Caos absolut empassant-se els quarts com un ànec' },
    right: { ca: 'Campanades impecables sincronitzades amb TV3' },
    hints: {
      ca: [
        'Pelar els dotze raïms i treure’n els pinyols abans de les 11',
        'Intentar mastegar amb la boca plena i riure sense escopir',
        'Posar un vídeo de l’any passat pensant que és en directe'
      ]
    }
  },
  {
    id: 'x_sp19',
    spice: 'correfoc',
    pack: 'cap_dany',
    left: { ca: 'Cotilló barat de plàstic que et pica el coll' },
    right: { ca: 'Celebració amb classe i cava ben fresc' },
    hints: {
      ca: [
        'Estrena de roba interior vermella sense etiquetes',
        'Brindar amb cava calent dins un got de tub',
        'Enviar el mateix sticker de «Bon Any» a quaranta persones'
      ]
    }
  },
  {
    id: 'x_sp20',
    spice: 'correfoc',
    pack: 'cap_dany',
    left: { ca: 'Retorn plàcid a casa a la 1:30' },
    right: { ca: 'Odissea glacial esperant un taxi a les 5 AM' },
    hints: {
      ca: [
        'Pagar 50 € d’entrada per no poder ni aixecar el colze',
        'Demanar xocolata amb xurros a les 7 AM encara amb confeti als cabells',
        'Dir «ens veiem l’any que ve!» des del 28 de desembre'
      ]
    }
  },
  {
    id: 'x_sp21',
    spice: 'raval',
    pack: 'cap_dany',
    left: { ca: 'Petó discret de mitjanit a la galta' },
    right: { ca: 'Morreig que deixa la colla muda fins a Reis' },
    hints: {
      ca: [
        'Donar una abraçada freda al company de pis',
        'Enviar un àudio de 4 minuts al teu ex a les 00:04',
        'Pujar al reservat VIP només per robar gel i cava'
      ]
    }
  },
  {
    id: 'x_sp22',
    spice: 'raval',
    pack: 'cap_dany',
    left: { ca: 'Matí tranquil de l’1 de gener al sofà' },
    right: { ca: 'Ressaca nuclear que exigeix extremaunció' },
    hints: {
      ca: [
        'Despertar-se vestit de gala amb una sabata diferent',
        'No saber com han arribat tres globus metàl·lics a la dutxa',
        'Mirar el mòbil amb un ull tancat revisant els àudios enviats'
      ]
    }
  }
];

export const EXTRA_COARTADA_CASES = [
  // --- TARRAGONA ---
  {
    id: 'x_case_1',
    spice: 'vermut',
    pack: 'tarragona',
    headline: { ca: 'ÚLTIMA HORA: DESAPAREIX EL SAC DE CALÇOTS DEL CONCURS DE VALLS!' },
    brief: { ca: 'La policia local us ha enxampat darrere un ermitori amb els dits negres de cendra, dues botes de vermut de Reus i olor de salsa romesco. Inventeu una coartada impecable!' },
    clues: [
      { ca: 'Digueu que buscàveu l’església per fer una visita cultural.' },
      { ca: 'Culpeu un turista que portava una samarreta del Dragon Khan.' },
      { ca: 'Assegureu que les taques negres són pintura artística de Santa Tecla.' },
      { ca: 'Jureu que només fèieu un estudi sobre el punt de cocció de la ceba.' },
      { ca: 'El vehicle de fugida era un carretó de la compra folrat de pitets.' },
      { ca: 'Insistiu que eren les 13:45 i el vermut ja us havia pujat al cap.' }
    ],
    questions: [
      {
        q: { ca: 'Per què porteu els dits completament negres fins al colze?' },
        options: [
          { ca: 'Assaig artístic de pintura per Santa Tecla' },
          { ca: 'Hem caigut dins la barbacoa mirant el mòbil' },
          { ca: 'És crema hidratant d’avellana de Reus' },
          { ca: 'Hem ajudat un casteller a reparar una faixa' }
        ]
      },
      {
        q: { ca: 'Què fèieu amb quaranta pitets nous dins el maleter?' },
        options: [
          { ca: 'Eren tovallons de recanvi per la família' },
          { ca: 'Un càtering clandestí de salsa romesco' },
          { ca: 'Els volem regalar a un turista despistat' },
          { ca: 'Per protegir la tapisseria del cotxe' }
        ]
      },
      {
        q: { ca: 'Qui era el còmplice que corria cap a l’autopista?' },
        options: [
          { ca: 'Un guiri perdut camí de PortAventura' },
          { ca: 'El meu cosí fent escalfament de pilar' },
          { ca: 'El fotògraf oficial de la calçotada' },
          { ca: 'Un espontani que volia sucar pa' }
        ]
      }
    ]
  },
  {
    id: 'x_case_2',
    spice: 'raval',
    pack: 'tarragona',
    headline: { ca: 'ÚLTIMA HORA: UNA BARCA AMB TRES FLAMENCS FALSOS BLOQUEJA EL DELTA DE L’EBRE!' },
    brief: { ca: 'Els agents rurals us han trobat mullats fins a la cintura, picats de mosquits i amb una paella gegant dins una furgoneta. Expliqueu-vos sense contradir-vos!' },
    clues: [
      { ca: 'Digueu que rodàveu un anunci d’arròs bomba sense pressupost.' },
      { ca: 'Culpeu el vent de mestral que us va empènyer cap als arrossars.' },
      { ca: 'Els flamencs de plàstic eren «reclams per fer fotos de casament».' },
      { ca: 'Jureu que portàveu repel·lent de mosquits, però era perfum barat.' },
      { ca: 'Confesseu només si us pressionen que hi havia un sifó i quatre gots.' },
      { ca: 'Insistiu que l’hora oficial del naufragi eren les 04:12 AM.' }
    ],
    questions: [
      {
        q: { ca: 'Per què hi ha tres flamencs de jardí dins una barca de fusta?' },
        options: [
          { ca: 'Són atrezzo per una sessió de fotos de casament' },
          { ca: 'Els intentàvem tornar a la seva bandada' },
          { ca: 'S’han colat sols amb el vent de mestral' },
          { ca: 'És un experiment sobre fauna mediterrània' }
        ]
      },
      {
        q: { ca: 'Per què fa pudor de sangria i picada de mosquit a dins la furgoneta?' },
        options: [
          { ca: 'S’ha trencat un flascó de perfum de festa' },
          { ca: 'És el nostre repel·lent casolà artesanal' },
          { ca: 'Volíem fer un arròs marinat de matinada' },
          { ca: 'Hem dormit al cotxe per estalviar l’hotel' }
        ]
      },
      {
        q: { ca: 'Qui conduïa la barca cap als canyissars?' },
        options: [
          { ca: 'Ningú, anàvem a la deriva pel riu' },
          { ca: 'El capità oficial que ha fugit nadant' },
          { ca: 'Anàvem remant amb una pala de paella' },
          { ca: 'La força del mestral, agent, pura física' }
        ]
      }
    ]
  },

  // --- LLEIDA ---
  {
    id: 'x_case_3',
    spice: 'correfoc',
    pack: 'lleida',
    headline: { ca: 'ÚLTIMA HORA: ROBEN 18 QUILOS DE CARAGOLS DE L’APLEC ALS CAMPS ELISIS!' },
    brief: { ca: 'Us han aturat enmig d’una boira tan espessa que no es veu ni el campanar de la Seu Vella, amb una olla fumejant al seient del darrere. Feu una història única!' },
    clues: [
      { ca: 'Digueu que són caragols de companyia que dúieu a fer un tomb.' },
      { ca: 'Culpeu la boira de Ponent que us va fer agafar el carrer equivocat.' },
      { ca: 'Jureu que l’olor d’allioli és d’un pot que va rebentar ahir.' },
      { ca: 'Insistiu que l’olla és un tambor per animar la vostra penya.' },
      { ca: 'L’escapada va ser a pas lent en una bicicleta amb cistell.' },
      { ca: 'Manteniu que «lo seny» mana no deixar mai menjar sol al fred.' }
    ],
    questions: [
      {
        q: { ca: 'Què fa una olla plena de caragols a la llauna al seient del copilot?' },
        options: [
          { ca: 'Són mascotes que duem al veterinari' },
          { ca: 'La fem servir de calefacció per la boira' },
          { ca: 'És el sopar de la nostra penya per demà' },
          { ca: 'Pensàvem que era una olla comunitària' }
        ]
      },
      {
        q: { ca: 'Com heu aconseguit sortir dels Camps Elisis sense veure-hi?' },
        options: [
          { ca: 'Guiant-nos per l’olor d’allioli de Ponent' },
          { ca: 'Amb una bici de cistell i molta fe' },
          { ca: 'Caminant recte fins xocar amb una perera' },
          { ca: 'Seguint la música d’una xaranga perduda' }
        ]
      },
      {
        q: { ca: 'Per què porteu tres botes de vi i una barra de panadons?' },
        options: [
          { ca: 'Kit bàsic de supervivència contra la boira' },
          { ca: 'Esmorzar humil després de treballar' },
          { ca: 'Obsequi per a la policia si ens perdonen' },
          { ca: 'Recanvi per si s’allarga la sobretaula' }
        ]
      }
    ]
  },
  {
    id: 'x_case_4',
    spice: 'raval',
    pack: 'lleida',
    headline: { ca: 'ÚLTIMA HORA: ENXAMPEN UN GRUP BALLANT SOTA LA CAMPANA DE LA SEU VELLA!' },
    brief: { ca: 'Un vigilant us ha vist pujant els 238 graons en ple mes d’agost a 41 graus amb un ventilador portàtil i una garrafa d’oli de les Garrigues. Definiu una sola coartada!' },
    clues: [
      { ca: 'Digueu que buscàveu un corrent d’aire per sobreviure a la calor.' },
      { ca: 'Assegureu que fèieu un TikTok patriòtic sobre el turó.' },
      { ca: 'La garrafa d’oli era «per greixar les frontisses de la porta».' },
      { ca: 'Culpeu el més distret de la colla per deixar obert el pestell.' },
      { ca: 'Jureu que cridàveu «lo que fa la calor!» quan us van sentir.' },
      { ca: 'Manteniu que pensàveu que era un local de festa climatitzat.' }
    ],
    questions: [
      {
        q: { ca: 'Quina necessitat hi havia de pujar al campanar a 41 graus?' },
        options: [
          { ca: 'Per trobar l’única brisa fresca de Lleida' },
          { ca: 'Rodar un vídeo turístic per a la comarca' },
          { ca: 'Pensàvem que hi havia un bar a dalt de tot' },
          { ca: 'Una aposta perduda sobre el nombre de graons' }
        ]
      },
      {
        q: { ca: 'Per què porteu una garrafa de cinc litres d’oli verge?' },
        options: [
          { ca: 'Per greixar una porta que grinyolava' },
          { ca: 'És crema solar de km 0 per la cara' },
          { ca: 'L’havíem de portar a sopar a casa la tia' },
          { ca: 'Pensàvem fer una coca de recapte a dalt' }
        ]
      },
      {
        q: { ca: 'Qui va decidir encendre la música tan forta?' },
        options: [
          { ca: 'El vent càlid de Ponent que feia eco' },
          { ca: 'Se’ns va disparar l’alarma del mòbil' },
          { ca: 'Érem afinant la campana principal' },
          { ca: 'Ningú, ens estem inventant la cançó' }
        ]
      }
    ]
  },

  // --- PIRINEU ---
  {
    id: 'x_case_5',
    spice: 'vermut',
    pack: 'pirineu',
    headline: { ca: 'ÚLTIMA HORA: UN COTXE INTENTA ESQUIVAR EL PEATGE DEL CADÍ AMB UN TRINEU!' },
    brief: { ca: 'Els Mossos us han aturat a la boca nord del túnel amb dues rodes punxades, una bota pesada posada i deu quilos de formatge d’Urgell al maleter. Penseu ràpid!' },
    clues: [
      { ca: 'Digueu que el GPS us va marcar «drecera rústica gratuïta».' },
      { ca: 'Jureu que el formatge és una reserva d’emergència per si neva.' },
      { ca: 'Culpeu el preu del peatge i la inflació del forfet.' },
      { ca: 'Assegureu que només baixàveu a buscar un cafè a Bagà.' },
      { ca: 'El trineu era per no espatllar els esquís nous de lloguer.' },
      { ca: 'Insistiu que l’única culpable és la collada de Toses que mareja.' }
    ],
    questions: [
      {
        q: { ca: 'Per què porteu un trineu lligat al para-xocs del darrere?' },
        options: [
          { ca: 'Per no fer malbé els esquís de lloguer' },
          { ca: 'És una drecera rústica contra els peatges' },
          { ca: 'Per transportar el formatge si el cotxe cau' },
          { ca: 'L’hem trobat perdut prop d’un abet' }
        ]
      },
      {
        q: { ca: 'D’on ha sortit tanta reserva de formatge d’Urgell i trinxat?' },
        options: [
          { ca: 'Provisió d’emergència per a una allau' },
          { ca: 'Ens han obligat a comprar-ho al mercat' },
          { ca: 'És el nostre berenar habitual de ruta' },
          { ca: 'Un encàrrec de quinze tiets de ciutat' }
        ]
      },
      {
        q: { ca: 'Per què conduïeu amb les botes d’esquí posades?' },
        options: [
          { ca: 'Ens feien mal els dits de tan congelats' },
          { ca: 'No les sabem descordar sense ajuda' },
          { ca: 'És normativa anti-lliscament del GPS' },
          { ca: 'Estàvem assajant per l’après-ski' }
        ]
      }
    ]
  },
  {
    id: 'x_case_6',
    spice: 'correfoc',
    pack: 'pirineu',
    headline: { ca: 'ÚLTIMA HORA: ENXAMPEN UNA CUA SOSPITOSA A LA DUANA D’ANDORRA AMB 14 FORMATGES I UN ISARD DE PELUIX!' },
    brief: { ca: 'A la frontera us han registrat la furgoneta i hi han trobat formatge, tabac sospitós, un cistell de rovellons i una jaqueta plena de neu. Doneu una sola versió!' },
    clues: [
      { ca: 'Digueu que heu pujat només per omplir el dipòsit i estirar les cames.' },
      { ca: 'Jureu que els rovellons els vau trobar «al costat d’un pàrquing».' },
      { ca: 'La moto de neu del darrere no és vostra, us l’han colat.' },
      { ca: 'Culpeu el que duu l’anorac més car per haver negociat el preu.' },
      { ca: 'Insistiu que tot és «per consum estrictament familiar i nadalenc».' },
      { ca: 'Assegureu que una marmota us va despistar a l’hora de declarar.' }
    ],
    questions: [
      {
        q: { ca: 'Alguna cosa per declarar abans d’obrir aquestes bosses sospitoses?' },
        options: [
          { ca: 'Només amor pur per la muntanya i la neu' },
          { ca: 'Rovellons trobats al costat del pàrquing' },
          { ca: 'Regals molt humils per a vint cosins' },
          { ca: 'Tot és per consum propi d’un mes' }
        ]
      },
      {
        q: { ca: 'Per què porteu sis garrafes de benzina dins del maleter?' },
        options: [
          { ca: 'Per estalviar tres euros en l’excursió' },
          { ca: 'És caldo de muntanya ben concentrat' },
          { ca: 'La nostra iaia ens ho va demanar expressament' },
          { ca: 'No confiem en les gasolineres de baixada' }
        ]
      },
      {
        q: { ca: 'Qui va decidir collir aquests rovellons en territori fronterer?' },
        options: [
          { ca: 'Ens els va regalar una marmota simpàtica' },
          { ca: 'Un guia local que ja ha desaparegut' },
          { ca: 'Vam seguir el rastre d’un llop vegetarià' },
          { ca: 'Van caure dins el cistell per gravetat' }
        ]
      }
    ]
  },

  // --- VALLÈS ---
  {
    id: 'x_case_7',
    spice: 'correfoc',
    pack: 'valles',
    headline: { ca: 'ÚLTIMA HORA: UN SOFÀ D’IKEA SABADELL ESCONDEIX EL TRONC DE LA FESTA MAJOR!' },
    brief: { ca: 'Us han interceptat al pàrquing de la C-58 suats, amb una clau Allen gegant i sis bosses blaves plenes de botifarres del Vallès. Poseu-vos d’acord!' },
    clues: [
      { ca: 'Digueu que buscàveu un prestatge i us vau perdre tres hores.' },
      { ca: 'Jureu que la clau Allen serveix per arreglar el pany de casa.' },
      { ca: 'Culpeu l’embús infinit de la C-58 de tot el retard.' },
      { ca: 'Assegureu que les botifarres eren el berenar per muntar l’armari.' },
      { ca: 'Insistiu que la colla rival de Terrassa us va parar una trampa.' },
      { ca: 'No admeteu mai que vau comprar quaranta espelmes sense necessitat.' }
    ],
    questions: [
      {
        q: { ca: 'Per què aneu armats amb una clau Allen i sis bosses blaves?' },
        options: [
          { ca: 'Per sobreviure al laberint de la botiga' },
          { ca: 'Eina oficial per fer botifarrades de barri' },
          { ca: 'Volíem arreglar el sofà de la sala d’espera' },
          { ca: 'És la nostra uniformitat de Blancs o Blaus' }
        ]
      },
      {
        q: { ca: 'Com expliquen l’excés de botifarres del Vallès al maleter?' },
        options: [
          { ca: 'Berenar bàsic després de tres hores de cua' },
          { ca: 'Són un regal de pau cap a Terrassa' },
          { ca: 'Les mandonguilles del restaurant s’havien acabat' },
          { ca: 'Ens serviran per aguantar l’embús de l’AP-7' }
        ]
      },
      {
        q: { ca: 'Per què sortiu pel carril contrari de la C-58?' },
        options: [
          { ca: 'Fèiem cas al mapa d’FGC en lloc de Rodalies' },
          { ca: 'Un GPS sabadellenc ens ha traït' },
          { ca: 'Buscàvem la sortida directa cap a la Mola' },
          { ca: 'Ens hem despistat mirant les quaranta espelmes' }
        ]
      }
    ]
  },
  {
    id: 'x_case_8',
    spice: 'raval',
    pack: 'valles',
    headline: { ca: 'ÚLTIMA HORA: ENXAMPEN UN GRUP PENJANT UNA PANCARTA DE SABADELL AL MONESTIR DE SANT CUGAT!' },
    brief: { ca: 'Els vigilants us han trobat al mig de la nit amb un pot de pintura blanca, dues birres calentes i els jerseis lligats a les espatlles per dissimular. Inventeu una coartada!' },
    clues: [
      { ca: 'Digueu que éreu allà per un rodatge del Parc Audiovisual.' },
      { ca: 'Jureu que aneu vestits de Sant Cugat per passar desapercebuts.' },
      { ca: 'Culpeu els Blaus o els Blancs de Granollers per escalfar l’ambient.' },
      { ca: 'Assegureu que veníeu a cercar un amic que s’ha adormit als FGC.' },
      { ca: 'La pintura era «calç ecològica per a una obra d’art efímer».' },
      { ca: 'Manteniu que a les 02:50 AM els trens de la R4 encara no havien passat.' }
    ],
    questions: [
      {
        q: { ca: 'Quina excusa teniu per portar un pot de pintura al costat del monestir?' },
        options: [
          { ca: 'És atrezzo d’un curt del Parc Audiovisual' },
          { ca: 'Volíem retocar una ratlla de pas de vianants' },
          { ca: 'No és pintura, és iogurt grec ecològic' },
          { ca: 'Ens l’ha deixat un cosí de Granollers' }
        ]
      },
      {
        q: { ca: 'Per què porteu tots el jersei lligat a les espatlles a la matinada?' },
        options: [
          { ca: 'És l’uniforme oficial per entrar al barri' },
          { ca: 'Per protegir-nos del fred sense perdre estil' },
          { ca: 'Ens havíem quedat sense butxaques' },
          { ca: 'Ho diu el reglament de la Festa Major' }
        ]
      },
      {
        q: { ca: 'Com heu arribat fins aquí a aquestes hores?' },
        options: [
          { ca: 'Hem sortit de treballar i la R4 anava tard' },
          { ca: 'Els FGC ens van deixar massa endavant' },
          { ca: 'Baixant de la Mola corrents sense llanterna' },
          { ca: 'Un amic ens va enganyar dient que hi havia festa' }
        ]
      }
    ]
  },

  // --- CAP D’ANY ---
  {
    id: 'x_case_9',
    spice: 'vermut',
    pack: 'cap_dany',
    headline: { ca: 'ÚLTIMA HORA: UN GRUP BLOQUEJA L’ÚNICA XURRERIA OBERTA A LES 7:15 AM DE L’1 DE GENER!' },
    brief: { ca: 'La guàrdia urbana us troba amb barrets de cotilló trencats, confeti dins les sabates i una ampolla de cava calent exigint tres racions de xocolata. Expliqueu què ha passat!' },
    clues: [
      { ca: 'Digueu que buscàveu sucre urgent per recuperar les constants vitals.' },
      { ca: 'Culpeu el taxi que mai no va arribar a les 5 de la matinada.' },
      { ca: 'Assegureu que els barrets de cotilló són equipament tèrmic.' },
      { ca: 'Jureu que us heu ennuegat amb el desè gra de raïm i encara no heu parlat bé.' },
      { ca: 'Insistiu que l’entrada de 50 € de la discoteca no incloïa ni un got d’aigua.' },
      { ca: 'Manteniu que ja heu complert el primer propòsit: «menjar calent».' }
    ],
    questions: [
      {
        q: { ca: 'Per què esteu barrant el pas al taulell de la xurreria?' },
        options: [
          { ca: 'Urgència mèdica de sucre i xocolata calenta' },
          { ca: 'Esperàvem un taxi que mai va aparèixer' },
          { ca: 'A la discoteca de 50 € no donaven ni aigua' },
          { ca: 'És la nostra tradició sagrada des del 2010' }
        ]
      },
      {
        q: { ca: 'D’on surt aquesta ampolla de cava mig calenta i oberta?' },
        options: [
          { ca: 'Ens la va donar la tieta per brindar a casa' },
          { ca: 'L’hem guardat per desfer el gel del carrer' },
          { ca: 'Sobrant del sopar infinit del dia 31' },
          { ca: 'És el premi del cotilló barat' }
        ]
      },
      {
        q: { ca: 'Per què porteu encara un antifaç de plàstic a les 7 del matí?' },
        options: [
          { ca: 'Per tapar la ressaca que comença a pujar' },
          { ca: 'No recordo com em vaig posar aquest cotilló' },
          { ca: 'És protecció solar per quan surti el sol' },
          { ca: 'Per evitar que ens reconeguin al grup de WhatsApp' }
        ]
      }
    ]
  },
  {
    id: 'x_case_10',
    spice: 'raval',
    pack: 'cap_dany',
    headline: { ca: 'ÚLTIMA HORA: ENXAMPEN UN GRUP ENVIANT UN «BON ANY» AMB FOTOS DEL CAP DE LA DISCOTECA!' },
    brief: { ca: 'Us han enxampat a les 02:30 del dia 1 darrere un contenidor amb un carregador portàtil, un calçotet vermell fora dels pantalons i vint missatges enviats al grup equivocat. Coartada!' },
    clues: [
      { ca: 'Digueu que buscàveu cobertura per trucar la iaia.' },
      { ca: 'Jureu que el calçotet vermell és un «mocador de la sort».' },
      { ca: 'Culpeu el mòbil que va enviar els stickers sols per humitat.' },
      { ca: 'Insistiu que les campanades de TV3 us van posar massa nerviosos.' },
      { ca: 'Assegureu que us heu amagat per fugir de qui diu «ens veiem l’any que ve!».' },
      { ca: 'Confesseu només si insistissin que éreu a punt de plorar pel preu de les copes.' }
    ],
    questions: [
      {
        q: { ca: 'Com expliquen una foto compromesa enviada al grup de la feina?' },
        options: [
          { ca: 'La humitat de la nit va prémer el botó sol' },
          { ca: 'Era una felicitació artística i moderna' },
          { ca: 'Ens van robar el mòbil cinc segons' },
          { ca: 'Vam confondre el grup amb el de la colla' }
        ]
      },
      {
        q: { ca: 'Per què porta algú una peça vermella penjant de la butxaca?' },
        options: [
          { ca: 'És un mocador de sort per a les dotze campanades' },
          { ca: 'Un trofeu de guerra de la cua del lavabo' },
          { ca: 'Ens la va donar la iaia per tenir amor' },
          { ca: 'És el nostre distintiu per trobar taxi' }
        ]
      },
      {
        q: { ca: 'Què fèieu amagats darrere aquest contenidor?' },
        options: [
          { ca: 'Buscant cobertura per felicitar l’any nou' },
          { ca: 'Recuperant l’alè després de menjar dotze raïms' },
          { ca: 'Amagant-nos de l’amic que fa bromes de l’any passat' },
          { ca: 'Comptant quants diners ens queden per als xurros' }
        ]
      }
    ]
  }
];

export const EXTRA_TIO_CONTROLS = [
  // --- TARRAGONA (4) ---
  {
    id: 'x_tc_1',
    pack: 'tarragona',
    type: 'tap',
    label: { ca: 'SUCA CALÇOT' },
    verb: { ca: 'SUCA EL CALÇOT!' },
    color: '#E05A2B'
  },
  {
    id: 'x_tc_2',
    pack: 'tarragona',
    type: 'toggle',
    label: { ca: 'MODE ROMESCO' },
    verb: { ca: 'POSA ROMESCO {v}!' },
    color: '#C82333'
  },
  {
    id: 'x_tc_3',
    pack: 'tarragona',
    type: 'slider',
    min: 1,
    max: 5,
    label: { ca: 'PISOS CASTELL' },
    verb: { ca: 'PUJA CASTELL AL {v}!' },
    color: '#D48C2E'
  },
  {
    id: 'x_tc_4',
    pack: 'tarragona',
    type: 'tap',
    label: { ca: 'VERMUT REUS' },
    verb: { ca: 'SERVEIX VERMUT REUS!' },
    color: '#8E3B63'
  },

  // --- LLEIDA (4) ---
  {
    id: 'x_tc_5',
    pack: 'lleida',
    type: 'toggle',
    label: { ca: 'BOIRA PONENT' },
    verb: { ca: 'POSA BOIRA {v}!' },
    color: '#2A6F97'
  },
  {
    id: 'x_tc_6',
    pack: 'lleida',
    type: 'tap',
    label: { ca: 'TOMBA CARAGOL' },
    verb: { ca: 'GIRA EL CARAGOL!' },
    color: '#D48C2E'
  },
  {
    id: 'x_tc_7',
    pack: 'lleida',
    type: 'slider',
    min: 1,
    max: 5,
    label: { ca: 'CALOR ESTIU' },
    verb: { ca: 'PUJA CALOR AL {v}!' },
    color: '#E03A2B'
  },
  {
    id: 'x_tc_8',
    pack: 'lleida',
    type: 'tap',
    label: { ca: 'TAPA PANADÓ' },
    verb: { ca: 'MENJA UN PANADÓ!' },
    color: '#2E8B57'
  },

  // --- PIRINEU (4) ---
  {
    id: 'x_tc_9',
    pack: 'pirineu',
    type: 'toggle',
    label: { ca: 'CADENES NEU' },
    verb: { ca: 'POSA CADENES {v}!' },
    color: '#1957A6'
  },
  {
    id: 'x_tc_10',
    pack: 'pirineu',
    type: 'tap',
    label: { ca: 'PAGA CADÍ' },
    verb: { ca: 'PAGA EL PEATGE!' },
    color: '#C82333'
  },
  {
    id: 'x_tc_11',
    pack: 'pirineu',
    type: 'slider',
    min: 1,
    max: 5,
    label: { ca: 'GRAUS NEU' },
    verb: { ca: 'BAIXA FRED AL {v}!' },
    color: '#2A6F97'
  },
  {
    id: 'x_tc_12',
    pack: 'pirineu',
    type: 'tap',
    label: { ca: 'COLLA BOLET' },
    verb: { ca: 'CULL UN ROVELLÓ!' },
    color: '#197A54'
  },

  // --- VALLÈS (4) ---
  {
    id: 'x_tc_13',
    pack: 'valles',
    type: 'toggle',
    label: { ca: 'EMBÚS C-58' },
    verb: { ca: 'POSA EMBÚS {v}!' },
    color: '#E03A2B'
  },
  {
    id: 'x_tc_14',
    pack: 'valles',
    type: 'tap',
    label: { ca: 'CLAU ALLEN' },
    verb: { ca: 'COLLA UN CARGOL!' },
    color: '#F4B942'
  },
  {
    id: 'x_tc_15',
    pack: 'valles',
    type: 'slider',
    min: 1,
    max: 5,
    label: { ca: 'NIVELL MOLA' },
    verb: { ca: 'PUJA LA MOLA AL {v}!' },
    color: '#2E8B57'
  },
  {
    id: 'x_tc_16',
    pack: 'valles',
    type: 'tap',
    label: { ca: 'AVIS FGC' },
    verb: { ca: 'PASSA EL TREN!' },
    color: '#7D2E5E'
  },

  // --- CAP D’ANY (4) ---
  {
    id: 'x_tc_17',
    pack: 'cap_dany',
    type: 'tap',
    label: { ca: 'MENJA RAÏM' },
    verb: { ca: 'EMPASSA’T UN RAÏM!' },
    color: '#2E8B57'
  },
  {
    id: 'x_tc_18',
    pack: 'cap_dany',
    type: 'toggle',
    label: { ca: 'CALÇOT VERM' },
    verb: { ca: 'POSA ROBA {v}!' },
    color: '#C82333'
  },
  {
    id: 'x_tc_19',
    pack: 'cap_dany',
    type: 'slider',
    min: 1,
    max: 5,
    label: { ca: 'CAMPANADES' },
    verb: { ca: 'TOCA CAMPANA {v}!' },
    color: '#F5B700'
  },
  {
    id: 'x_tc_20',
    pack: 'cap_dany',
    type: 'tap',
    label: { ca: 'SUCAR XURRO' },
    verb: { ca: 'SUCA EL XURRO!' },
    color: '#D48C2E'
  }
];

export const EXTRA_RAUXA_DILEMMAS = [
  // --- TARRAGONA ---
  {
    id: 'x_rx_1',
    spice: 'vermut',
    pack: 'tarragona',
    prompt: { ca: 'Ets a una calçotada a Valls i el teu cunyat assegura que «els calçots s’han de bullir i menjar amb quètxup». La taula calla. Què fas?' },
    options: [
      { ca: 'Fer una votació expressa per retirar-li la nacionalitat' },
      { ca: 'Deixar-li el pot de romesco com si fos medicina' },
      { ca: 'Demanar-li que ho digui en veu alta davant la iaia' },
      { ca: 'Confiscar-li el pitet i enviar-lo a menjar pa sol' }
    ]
  },
  {
    id: 'x_rx_2',
    spice: 'correfoc',
    pack: 'tarragona',
    prompt: { ca: 'Has convidat algú que t’agrada a PortAventura i just abans de pujar al Shambhala et comença a remoure l’arròs del Delta del dinar. Què decideixes?' },
    options: [
      { ca: 'Pujar igual i resar a tots els sants de Tarragona' },
      { ca: 'Fingir una trucada urgent del metge i quedar-te a les bosses' },
      { ca: 'Dir «t’espero abaix fent la foto èpica» i suar fred' },
      { ca: 'Mantenir la dignitat i posar cara de ferro mentre tremoles' }
    ]
  },
  {
    id: 'x_rx_3',
    spice: 'raval',
    pack: 'tarragona',
    prompt: { ca: 'És Santa Tecla, portes tres mamadetes de més i et creues el teu ex fent de pinya davant del teu nou rotllo. Què fas?' },
    options: [
      { ca: 'Entrar a la mateixa pinya per demostrar superioritat emocional' },
      { ca: 'Aixecar la faixa i brindar des de lluny com si res' },
      { ca: 'Fingir que et concentres mirant l’amfiteatre romà' },
      { ca: 'Li presentes el nou rotllo dient «és fan dels castells!»' }
    ]
  },
  {
    id: 'x_rx_4',
    spice: 'raval',
    pack: 'tarragona',
    prompt: { ca: 'Torneu del Delta a les 3 AM després d’una nit molt boja i us desperteu amb seixanta picades de mosquit i una bandera estranya al maleter. Qui assumeix la culpa?' },
    options: [
      { ca: 'Jurar que els mosquits us han robat la roba i la dignitat' },
      { ca: 'Direu que era una acampada romàntica que s’ha descontrolat' },
      { ca: 'Culpem el que va obrir la finestra per «sentir el riu»' },
      { ca: 'No fem preguntes i ens comprem un vermut de Reus en silenci' }
    ]
  },

  // --- LLEIDA ---
  {
    id: 'x_rx_5',
    spice: 'vermut',
    pack: 'lleida',
    prompt: { ca: 'Algú de Barcelona visita Lleida i diu «aquí no fa tanta calor, a casa meva tenim humitat». Com respons sense perdre la calma?' },
    options: [
      { ca: 'Treure’l al sol a les tres de la tarda perquè calli sol' },
      { ca: 'Fer un ou ferrat sobre el capó del seu cotxe' },
      { ca: 'Somriure i dir «es nota que no has viscut el juliol de Ponent»' },
      { ca: 'Regalar-li un panadó calent i observar com sua' }
    ]
  },
  {
    id: 'x_rx_6',
    spice: 'correfoc',
    pack: 'lleida',
    prompt: { ca: 'És dissabte de l’Aplec del Caragol i el teu cap et truca per preguntar si pots enviar un informe. Tens la mà plena d’allioli i una samarreta de penya. Què contestes?' },
    options: [
      { ca: '«A Lleida aquest cap de setmana no hi ha internet per la boira»' },
      { ca: '«Sí, clar, te l’envio quan acabi aquest plat de quaranta banyes»' },
      { ca: 'Pujar la música de la xaranga i penjar fent veure que no hi ha senyal' },
      { ca: 'Enviar-li una foto del porró i dir «avui treballo en equip»' }
    ]
  },
  {
    id: 'x_rx_7',
    spice: 'correfoc',
    pack: 'lleida',
    prompt: { ca: 'Hi ha una boira tan espessa que a tres metres no hi veus. Et trobes amb una persona que creus que és el teu millor amic i li fas un comentari picant. Resulta que és el teu sogre. Què fas?' },
    options: [
      { ca: 'Girar cua sense parar i desaparèixer dins la boira per sempre' },
      { ca: 'Acabar la frase fingint que parlaves per telèfon amb el mòbil apagat' },
      { ca: 'Demanar perdó i dir que «la boira altera les idees»' },
      { ca: 'Canviar d’accent de cop i fer veure que ets de Tortosa' }
    ]
  },
  {
    id: 'x_rx_8',
    spice: 'raval',
    pack: 'lleida',
    prompt: { ca: 'Has quedat amb algú per fer un rotllo discret, però us enxampa mig poble comprant oli a les Garrigues l’endemà al matí. Què inventes?' },
    options: [
      { ca: '«Venim a fer tastets d’oli verge, que és molt sa»' },
      { ca: '«Érem amics de la facultat i ens hem trobat per casualitat»' },
      { ca: 'Mirar el venedor molt seriós i assumir-ho amb orgull' },
      { ca: 'Dir que busques una perera molt concreta i marxar ràpid' }
    ]
  },

  // --- PIRINEU ---
  {
    id: 'x_rx_9',
    spice: 'vermut',
    pack: 'pirineu',
    prompt: { ca: 'El teu amic jura que sap un lloc secret de rovellons, però després de tres hores pujant només heu vist neu i un bastó perdut. Què li dius?' },
    options: [
      { ca: '«Si abans de les 12 no surt un bolet, mengem formatge d’Urgell»' },
      { ca: '«El veritable tresor era l’amistat... però em debes un vermut»' },
      { ca: 'Obrir la motxilla i treure el fuet abans de perdre el cap' },
      { ca: 'Seguir-lo en silenci i preparar el discurs de venjança per al cotxe' }
    ]
  },
  {
    id: 'x_rx_10',
    spice: 'correfoc',
    pack: 'pirineu',
    prompt: { ca: 'Vas amb la colla a Andorra i el que més presumeix de controlar els peatges acaba comprant coses absurdes per «estalviar impostos». Què li retreus?' },
    options: [
      { ca: '«T’has gastat tres vegades el peatge del Cadí en formatge gegant»' },
      { ca: 'Obligar-lo a pagar la benzina de baixada sense discutir' },
      { ca: 'Fer una foto al maleter i titular-la «Contraban de nivell amateur»' },
      { ca: 'Amagar-li el tiquet de compra fins que passi la duana' }
    ]
  },
  {
    id: 'x_rx_11',
    spice: 'raval',
    pack: 'pirineu',
    prompt: { ca: 'Cap de setmana en una cabana remota de la Cerdanya: s’apaga la calefacció a -5 graus i només hi ha un llit gran i una manta. A qui obligues a fer de radiador?' },
    options: [
      { ca: 'Al que fa menys pudor de botes d’esquí humides' },
      { ca: 'Al que va assegurar que «amb un polar finíssim ja fem»' },
      { ca: 'Es fa un sorteig amb pedres de la tartera, sense trampes' },
      { ca: 'Ens hi fiquem tots vestits amb els anoracs i pactem silenci total' }
    ]
  },
  {
    id: 'x_rx_12',
    spice: 'raval',
    pack: 'pirineu',
    prompt: { ca: 'A l’après-ski et dones un bon petó amb el monitor d’esquí, i l’endemà et toca classe privada amb ell davant dels teus pares. Com sobrevius?' },
    options: [
      { ca: 'Posar-te unes ulleres de mirall i fingir que has perdut la veu' },
      { ca: 'Pujar directament a la pista negra i baixar resant' },
      { ca: 'Dir als pares que «li costa vocalitzar per l’alçada»' },
      { ca: 'Canviar de grup al moment i fugir amb les botes pesades' }
    ]
  },

  // --- VALLÈS ---
  {
    id: 'x_rx_13',
    spice: 'vermut',
    pack: 'valles',
    prompt: { ca: 'A la taula del dinar familiar surt el tema prohibit: «Viu millor algú de Sabadell o de Terrassa?». Et toca mullar-te primer. Què dius?' },
    options: [
      { ca: '«A Granollers no hi ha aquest drama, visca els Blancs i Blaus!»' },
      { ca: '«Mentre no s’hagi d’agafar la R4 cada dia, em dona igual»' },
      { ca: '«Sabadell té IKEA i Terrassa té la Mola: empat tècnic»' },
      { ca: 'Fingir un atac de tos i escapar amb un plat de botifarra' }
    ]
  },
  {
    id: 'x_rx_14',
    spice: 'correfoc',
    pack: 'valles',
    prompt: { ca: 'La teva parella et proposa passar tot el diumenge muntant un moble d’IKEA Sabadell mentre la colla puja a fer vermut a la Mola. Què negocies?' },
    options: [
      { ca: '«Primer la Mola i el vermut; si arribo viu, monto la calaixera»' },
      { ca: 'Acceptar només si sobren cinc cargols i ningú ho comenta' },
      { ca: 'Amagar la clau Allen perquè quedi ajornat fins dimarts' },
      { ca: 'Convidar dos amics amb cerveses perquè ho facin ells' }
    ]
  },
  {
    id: 'x_rx_15',
    spice: 'correfoc',
    pack: 'valles',
    prompt: { ca: 'Quedes atrapat una hora i mitja a la C-58 amb un company de feina que no pares de trobar insuportable. Com passes l’estona?' },
    options: [
      { ca: 'Posar un pòdcast d’economia de tres hores i fingir que dorms' },
      { ca: 'Explicar-li amb detall cada avaria històrica de Rodalies' },
      { ca: 'Pujar la ràdio del Vallès a tot volum fins que deixi de parlar' },
      { ca: 'Baixar a comprar aigua a un polígon i trigar expressament' }
    ]
  },
  {
    id: 'x_rx_16',
    spice: 'raval',
    pack: 'valles',
    prompt: { ca: 'T’emboliques amb algú del bàndol rival en plena Festa Major de Granollers i us enxampen amb la samarreta canviada. Quina és la teva defensa?' },
    options: [
      { ca: '«Ha estat una estratègia d’espionatge per robar la victòria»' },
      { ca: '«A les 4 AM els colors es confonen amb la llum dels fanals»' },
      { ca: '«Estàvem signant un tractat de pau intergeneracional»' },
      { ca: 'No donar explicacions i repetir-ho l’endemà' }
    ]
  },

  // --- CAP D’ANY ---
  {
    id: 'x_rx_17',
    spice: 'vermut',
    pack: 'cap_dany',
    prompt: { ca: 'És el 29 de desembre i el graciós de l’oficina et diu «ens veiem l’any que ve!» per quarta vegada. Com li respons?' },
    options: [
      { ca: '«Si em fas aquesta broma un cop més, et regalaré carbó caducat»' },
      { ca: 'Riure forçat fins que se’t marqui la vena del coll' },
      { ca: 'Respondre-li molt seriós: «I jo espero que no et passis el dia 2»' },
      { ca: 'Fingir que no l’entens i marxar abans que repeteixi l’acudit' }
    ]
  },
  {
    id: 'x_rx_18',
    spice: 'vermut',
    pack: 'cap_dany',
    prompt: { ca: 'En plenes campanades de TV3 t’adones que t’has empassat els dotze raïms... però eren els quarts! Tothom encara no ha començat. Què fas?' },
    options: [
      { ca: 'Agafar dotze olives de la taula i tirar endavant amb valor' },
      { ca: 'Fer veure que mastegues en silenci durant dotze segons més' },
      { ca: 'Cridar «Bon Any!» abans d’hora per sembrar el caos' },
      { ca: 'Rosegar un tros de torró dur per cada campanada real' }
    ]
  },
  {
    id: 'x_rx_19',
    spice: 'correfoc',
    pack: 'cap_dany',
    prompt: { ca: 'Has pagat 50 € per una discoteca de Cap d’Any i a les 01:30 ja no et pots ni moure, el cava és calent i només sona reguetó repetit. Quin és el pla?' },
    options: [
      { ca: 'Quedar-se fins a les 6 AM per «amortitzar cada euro» patint' },
      { ca: 'Sortir a fer cua de taxi i assumir la derrota amb estil' },
      { ca: 'Muntar una barra lliure d’aigua de l’aixeta al lavabo' },
      { ca: 'Arrossegar la colla a cercar xurros abans que surti el sol' }
    ]
  },
  {
    id: 'x_rx_20',
    spice: 'correfoc',
    pack: 'cap_dany',
    prompt: { ca: 'Són les 00:05 i el teu grup de WhatsApp de la família es col·lapsa amb 47 stickers parpellejants de «BON ANY». Què hi penges tu?' },
    options: [
      { ca: 'Un text seriós de 12 línies dient que silenciaràs el grup' },
      { ca: 'Una foto dels raïms mal pelats sense text ni explicació' },
      { ca: 'El mateix sticker reenviat a la tieta que el va fer' },
      { ca: 'Res: et poses en mode avió fins al 2 de gener' }
    ]
  },
  {
    id: 'x_rx_21',
    spice: 'raval',
    pack: 'cap_dany',
    prompt: { ca: 'El sopar de Cap d’Any s’ha descontrolat i abans de brindar t’enxampen portant la roba interior vermella... al revés i per fora del cinturó. Què dius?' },
    options: [
      { ca: '«Així duplica la sort i assegura diners i festa tot l’any»' },
      { ca: '«M’he vestit amb les presses dels quarts de TV3»' },
      { ca: '«És una aposta amb la colla i acabo de guanyar vint euros»' },
      { ca: 'No dir res i mirar el teu cunyat fixament fins que baixi la mirada' }
    ]
  },
  {
    id: 'x_rx_22',
    spice: 'raval',
    pack: 'cap_dany',
    prompt: { ca: 'T’aixeques l’1 de gener a les dues del migdia amb una ressaca històrica, un missatge sense llegir del teu ex i una bossa de xurros mig buida al llit. Què fas primer?' },
    options: [
      { ca: 'Menjar el xurro fred abans d’afrontar la realitat' },
      { ca: 'Esborrar el missatge sense llegir-lo i jurar pau interior' },
      { ca: 'Trucar al teu millor amic dient «explica’m què vaig fer ahir»' },
      { ca: 'Tornar a dormir fins que la memòria col·lectiva ho oblidi' }
    ]
  }
];

export const EXTRA_DITES_DB = [
  // --- TARRAGONA (4) ---
  {
    id: 'x_dt_1',
    spice: 'vermut',
    pack: 'tarragona',
    kind: 'mot',
    prompt: { ca: 'Què significa el mot «ganxet» (sobrenom popular al Camp de Tarragona)?' },
    answer: { ca: 'Persona nascuda o originària de Reus' },
    fakeHints: [
      { ca: 'Peix petit que es pesca prop del balcó del Mediterrani' },
      { ca: 'Cinta vermella que es lliga a la faixa dels castellers' },
      { ca: 'Venedor de vermut ambulant que toca la campana' }
    ]
  },
  {
    id: 'x_dt_2',
    spice: 'vermut',
    pack: 'tarragona',
    kind: 'dita',
    prompt: { ca: 'Què vol dir la dita «L’arròs fa el ventre gros» (molt viva a les Terres de l’Ebre)?' },
    answer: { ca: 'L’arròs atipa molt i costa de pair, deixant la panxa ben plena' },
    fakeHints: [
      { ca: 'Com més arròs mengis, millor cantes sardanes' },
      { ca: 'Els flamencs mengen massa arròs a l’agost' },
      { ca: 'Qui cuina arròs no necessita mai postres' }
    ]
  },
  {
    id: 'x_dt_3',
    spice: 'correfoc',
    pack: 'tarragona',
    kind: 'dita',
    prompt: { ca: 'Què vol dir «Tocar el crostó» a algú?' },
    answer: { ca: 'Renyar-lo severament o clavar-li un escarment' },
    fakeHints: [
      { ca: 'Salar massa els calçots abans de coure’ls' },
      { ca: 'Arribar a l’amfiteatre quan ja han tancat la porta' },
      { ca: 'Posar-se la gorra al revés per protegir-se del sol' }
    ]
  },
  {
    id: 'x_dt_4',
    spice: 'raval',
    pack: 'tarragona',
    kind: 'dita',
    prompt: { ca: 'Què significa «Anar com cagalló per sèquia»?' },
    answer: { ca: 'Anar desorientat, arrossegat i sense cap control ni rumb' },
    fakeHints: [
      { ca: 'Caminar molt ràpid per evitar les cues de PortAventura' },
      { ca: 'Fer una cursa popular amb roba molt antiga' },
      { ca: 'Conduir tranquil·lament pel costat del riu Ebre' }
    ]
  },

  // --- LLEIDA (4) ---
  {
    id: 'x_dt_5',
    spice: 'vermut',
    pack: 'lleida',
    kind: 'mot',
    prompt: { ca: 'Què és un «panadó» (molt típic de Lleida i Ponent)?' },
    answer: { ca: 'Panada salada de massa fina, sovint d’espinacs amb panses i pinyons' },
    fakeHints: [
      { ca: 'Samarreta ampla que porten les penyes a l’Aplec del Caragol' },
      { ca: 'Vent sec i glaçat que baixa del Segre pel gener' },
      { ca: 'Cistell de vímet per recollir peres a la tarda' }
    ]
  },
  {
    id: 'x_dt_6',
    spice: 'correfoc',
    pack: 'lleida',
    kind: 'mot',
    prompt: { ca: 'Què vol dir el mot «estirabot» (molt sentit a Ponent i arreu)?' },
    answer: { ca: 'Sortida, acudit o comentari absurd que no ve a tomb' },
    fakeHints: [
      { ca: 'Tros de corda per lligar els sacs d’oli a les Garrigues' },
      { ca: 'Estirament muscular quan fa molta calor a l’estiu' },
      { ca: 'Gorra d’estiu amb visera extra llarga' }
    ]
  },
  {
    id: 'x_dt_7',
    spice: 'correfoc',
    pack: 'lleida',
    kind: 'dita',
    prompt: { ca: 'Què significa la dita ponentina «Brams d’ase no pugen al cel»?' },
    answer: { ca: 'No cal fer cas de les crítiques ni dels crits de gent babaua' },
    fakeHints: [
      { ca: 'Quan fa boira espessa el so no puja fins al campanar' },
      { ca: 'Els animals de granja dormen malament a l’estiu' },
      { ca: 'Cal cridar més fort perquè et portin el vermut' }
    ]
  },
  {
    id: 'x_dt_8',
    spice: 'raval',
    pack: 'lleida',
    kind: 'dita',
    prompt: { ca: 'Què vol dir que algú és «de mala laia»?' },
    answer: { ca: 'De mala mena, poc fiable o amb mala intenció' },
    fakeHints: [
      { ca: 'Que no sap pronunciar l’accent obert de Lleida' },
      { ca: 'Que arriba a l’Aplec quan s’han acabat els caragols' },
      { ca: 'Que mai duu jaqueta quan arriba la boira' }
    ]
  },

  // --- PIRINEU (4) ---
  {
    id: 'x_dt_9',
    spice: 'vermut',
    pack: 'pirineu',
    kind: 'mot',
    prompt: { ca: 'Què és una «borda» als Pirineus i a Andorra?' },
    answer: { ca: 'Construcció tradicional de pedra per al bestiar, palla o refugi' },
    fakeHints: [
      { ca: 'Pista d’esquí molt empinada plena de gel' },
      { ca: 'Vora d’un forfet caducat que no passa el torniquet' },
      { ca: 'Sopa molt calenta feta amb formatge d’Urgell' }
    ]
  },
  {
    id: 'x_dt_10',
    spice: 'correfoc',
    pack: 'pirineu',
    kind: 'mot',
    prompt: { ca: 'Què és una «tartera» fent excursió pel Pirineu?' },
    answer: { ca: 'Vessant de muntanya ple de pedres i còdols solts que rellisquen' },
    fakeHints: [
      { ca: 'Restaurant d’alta muntanya famós pel seu pastís de formatge' },
      { ca: 'Bota de cuir antic per guardar el vi durant la ruta' },
      { ca: 'Camí estret fet pels ossos entre dos avets' }
    ]
  },
  {
    id: 'x_dt_11',
    spice: 'correfoc',
    pack: 'pirineu',
    kind: 'mot',
    prompt: { ca: 'Què vol dir quedar-se «garratibat» dalt del telecadira?' },
    answer: { ca: 'Quedar-se rígid i mig congelat pel fred o per un ensurt' },
    fakeHints: [
      { ca: 'Quedar-se enganxat al filferro pel jersei de llana' },
      { ca: 'Fer una baixada impecable aixecant pols de neu' },
      { ca: 'Demanar dos plats de trinxat abans d’acabar el primer' }
    ]
  },
  {
    id: 'x_dt_12',
    spice: 'raval',
    pack: 'pirineu',
    kind: 'dita',
    prompt: { ca: 'Què significa «Tocar el pirandó»?' },
    answer: { ca: 'Fugir corrents i marxar sense acomiadar-se de ningú' },
    fakeHints: [
      { ca: 'Tocar una trompeta antiga al mig d’una cabana' },
      { ca: 'Arribar tard a pagar el peatge del túnel del Cadí' },
      { ca: 'Pujar a cavall d’un tronc fins a la pista blava' }
    ]
  },

  // --- VALLÈS (4) ---
  {
    id: 'x_dt_13',
    spice: 'vermut',
    pack: 'valles',
    kind: 'mot',
    prompt: { ca: 'Què vol dir el mot «ceballut» al Vallès?' },
    answer: { ca: 'Sobrenom popular dels habitants de Sabadell' },
    fakeHints: [
      { ca: 'Persona molt capgrossa que baixa la Mola sense aigua' },
      { ca: 'Moble difícil de muntar de l’IKEA de Sabadell' },
      { ca: 'Botifarra extra picant cuinada amb ceba dolça' }
    ]
  },
  {
    id: 'x_dt_14',
    spice: 'vermut',
    pack: 'valles',
    kind: 'mot',
    prompt: { ca: 'Què significa «egarenc» o «egarenca»?' },
    answer: { ca: 'Habitant de Terrassa, pel nom romà antic d’Ègara' },
    fakeHints: [
      { ca: 'Qui té un abonament vitalici dels Ferrocarrils' },
      { ca: 'Tècnic d’il·luminació del Parc Audiovisual' },
      { ca: 'Vent càlid que baixa de Sant Llorenç del Munt' }
    ]
  },
  {
    id: 'x_dt_15',
    spice: 'correfoc',
    pack: 'valles',
    kind: 'dita',
    prompt: { ca: 'Què reflecteix la dita «Sabadell mala pell, Terrassa mala raça»?' },
    answer: { ca: 'La pulla i rivalitat festiva històrica entre les dues capitals del Vallès Occidental' },
    fakeHints: [
      { ca: 'Un antic acord sobre quina ciutat tenia millors fàbriques tèxtils' },
      { ca: 'Una queixa veïnal pels retards de la línia R4 de Rodalies' },
      { ca: 'Un càntic de la Festa Major de Blancs i Blaus de Granollers' }
    ]
  },
  {
    id: 'x_dt_16',
    spice: 'raval',
    pack: 'valles',
    kind: 'mot',
    prompt: { ca: 'Què és un «torracollons» (molt ben aplicat a qui pita a la C-58)?' },
    answer: { ca: 'Persona pesada, insistent i molt emprenyadora' },
    fakeHints: [
      { ca: 'Volant trencat d’un camió al mig del polígon' },
      { ca: 'Qui sempre perd la targeta dels FGC al torniquet' },
      { ca: 'Tipus de galeta seca típica del mercat de dissabte' }
    ]
  },

  // --- CAP D’ANY (4) ---
  {
    id: 'x_dt_17',
    spice: 'vermut',
    pack: 'cap_dany',
    kind: 'dita',
    prompt: { ca: 'Què anuncia la dita popular «Per Cap d’Any, el dia s’allarga un pam»?' },
    answer: { ca: 'Que ja comencen a créixer visiblement les hores de sol' },
    fakeHints: [
      { ca: 'Que el sopar del 31 s’acaba allargant fins a les postres' },
      { ca: 'Que la cua de la xurreria fa un pam més cada hora' },
      { ca: 'Que les campanes de TV3 sonen un segon més lentes' }
    ]
  },
  {
    id: 'x_dt_18',
    spice: 'vermut',
    pack: 'cap_dany',
    kind: 'mot',
    prompt: { ca: 'Què vol dir la paraula tradicional catalana «Ninou»?' },
    answer: { ca: 'L’Any Nou, sinònim antic i popular del dia 1 de gener' },
    fakeHints: [
      { ca: 'El presentador que s’equivoca comptant els quarts' },
      { ca: 'El barret de cartró que es reparteix al cotilló' },
      { ca: 'L’últim gra de raïm que queda sempre al plat' }
    ]
  },
  {
    id: 'x_dt_19',
    spice: 'correfoc',
    pack: 'cap_dany',
    kind: 'dita',
    prompt: { ca: 'Què vol dir la superstició «El que es fa per Cap d’Any, es fa tot l’any»?' },
    answer: { ca: 'Que els hàbits o incidents del 31 i l’1 marquen la sort de tots els mesos vinents' },
    fakeHints: [
      { ca: 'Que has de guardar els propòsits fins a la nit del 31 següent' },
      { ca: 'Que si menges xurros el dia 1 n’hauràs de menjar cada diumenge' },
      { ca: 'Que el cotilló es pot reutilitzar per Carnestoltes' }
    ]
  },
  {
    id: 'x_dt_20',
    spice: 'raval',
    pack: 'cap_dany',
    kind: 'dita',
    prompt: { ca: 'Què significa «Cap d’Any serè, tot l’any va bé»?' },
    answer: { ca: 'Si no plou ni fa mal temps la nit de Cap d’Any, serà un bon any (i menys caos per agafar taxi!)' },
    fakeHints: [
      { ca: 'Que si arribes sobri a les 12 de la nit t’estalvies la ressaca' },
      { ca: 'Que cal cridar ben fluix durant les campanades' },
      { ca: 'Que el cava s’ha de servir sempre sense bombolles' }
    ]
  }
];

export const EXTRA_BOMBA_PROMPTS_DB = [
  // --- TARRAGONA (4) ---
  {
    id: 'x_bm_1',
    spice: 'vermut',
    pack: 'tarragona',
    category: { ca: 'Coses típiques d’una calçotada de Valls o del Camp de Tarragona' },
    examples: [{ ca: 'Salsa romesco' }, { ca: 'Pitet de paper' }]
  },
  {
    id: 'x_bm_2',
    spice: 'vermut',
    pack: 'tarragona',
    category: { ca: 'Monuments, atraccions o indrets mítics de Tarragona, Reus i el Delta' },
    examples: [{ ca: 'Amfiteatre romà' }, { ca: 'Shambhala' }]
  },
  {
    id: 'x_bm_3',
    spice: 'correfoc',
    pack: 'tarragona',
    category: { ca: 'Excuses que poses per no pujar al Dragon Khan o a la pinya del castell' },
    examples: [{ ca: 'Em fa mal el coll' }, { ca: 'Acabo de dinar arròs' }]
  },
  {
    id: 'x_bm_4',
    spice: 'raval',
    pack: 'tarragona',
    category: { ca: 'Coses que només passen per Santa Tecla o en una nit d’estiu a Salou' },
    examples: [{ ca: 'Tacar-te de mamadeta' }, { ca: 'Perdre una xancleta' }]
  },

  // --- LLEIDA (4) ---
  {
    id: 'x_bm_5',
    spice: 'vermut',
    pack: 'lleida',
    category: { ca: 'Menjars, productes o fruites típiques de Lleida i Ponent' },
    examples: [{ ca: 'Caragols a la llauna' }, { ca: 'Pera de Lleida' }]
  },
  {
    id: 'x_bm_6',
    spice: 'vermut',
    pack: 'lleida',
    category: { ca: 'Paraules o expressions amb accent autèntic de Ponent' },
    examples: [{ ca: 'Lo calaix' }, { ca: 'Estirabot' }]
  },
  {
    id: 'x_bm_7',
    spice: 'correfoc',
    pack: 'lleida',
    category: { ca: 'Coses que fas per sobreviure a la calor de 40 graus o a la boira espessa' },
    examples: [{ ca: 'Posar els antiboira' }, { ca: 'Tancar les persianes' }]
  },
  {
    id: 'x_bm_8',
    spice: 'raval',
    pack: 'lleida',
    category: { ca: 'Coses que passen a una colla de l’Aplec del Caragol passada la mitjanit' },
    examples: [{ ca: 'Cantar amb xaranga' }, { ca: 'Quedar-te sense allioli' }]
  },

  // --- PIRINEU (4) ---
  {
    id: 'x_bm_9',
    spice: 'vermut',
    pack: 'pirineu',
    category: { ca: 'Menjars o productes que compres pujant al Pirineu o a Andorra' },
    examples: [{ ca: 'Trinxat de la Cerdanya' }, { ca: 'Formatge d’Urgell' }]
  },
  {
    id: 'x_bm_10',
    spice: 'correfoc',
    pack: 'pirineu',
    category: { ca: 'Trastos que sempre omplen el maleter quan puges a pistes' },
    examples: [{ ca: 'Botes pesades' }, { ca: 'Cadenes de neu' }]
  },
  {
    id: 'x_bm_11',
    spice: 'correfoc',
    pack: 'pirineu',
    category: { ca: 'Coses que dius quan pagues el peatge del túnel del Cadí o un forfet car' },
    examples: [{ ca: 'És un robatori' }, { ca: 'Tornem per la Collada' }]
  },
  {
    id: 'x_bm_12',
    spice: 'raval',
    pack: 'pirineu',
    category: { ca: 'Llocs o excuses per escalfar-te després d’una tarda dura d’après-ski' },
    examples: [{ ca: 'Davant la llar de foc' }, { ca: 'Dins la cabana de pedra' }]
  },

  // --- VALLÈS (4) ---
  {
    id: 'x_bm_13',
    spice: 'vermut',
    pack: 'valles',
    category: { ca: 'Pobles, estacions o icones del Vallès Oriental i Occidental' },
    examples: [{ ca: 'La Mola' }, { ca: 'Monestir de Sant Cugat' }]
  },
  {
    id: 'x_bm_14',
    spice: 'correfoc',
    pack: 'valles',
    category: { ca: 'Coses que acabes comprant a IKEA de Sabadell encara que no les volies' },
    examples: [{ ca: 'Espelmes aromàtiques' }, { ca: 'Bossa blava gegant' }]
  },
  {
    id: 'x_bm_15',
    spice: 'correfoc',
    pack: 'valles',
    category: { ca: 'Pulles o queixes típiques entre Sabadell, Terrassa, FGC i Rodalies' },
    examples: [{ ca: 'La R4 va amb retard' }, { ca: 'L’embús de la C-58' }]
  },
  {
    id: 'x_bm_16',
    spice: 'raval',
    pack: 'valles',
    category: { ca: 'Coses absurdes que fas per la Festa Major de Granollers o pujant al polígon' },
    examples: [{ ca: 'Defensar els Blaus' }, { ca: 'Esmorzar botifarra' }]
  },

  // --- CAP D’ANY (4) ---
  {
    id: 'x_bm_17',
    spice: 'vermut',
    pack: 'cap_dany',
    category: { ca: 'Propòsits d’Any Nou que tothom diu el 31 i oblida el 3 de gener' },
    examples: [{ ca: 'Anar al gimnàs' }, { ca: 'Aprendre anglès' }]
  },
  {
    id: 'x_bm_18',
    spice: 'vermut',
    pack: 'cap_dany',
    category: { ca: 'Coses indispensables sobre la taula abans de les campanades de TV3' },
    examples: [{ ca: 'Dotze grans de raïm' }, { ca: 'Ampolla de cava' }]
  },
  {
    id: 'x_bm_19',
    spice: 'correfoc',
    pack: 'cap_dany',
    category: { ca: 'Coses cutres o desesperades que passen la nit de Cap d’Any' },
    examples: [{ ca: 'Cotilló de plàstic' }, { ca: 'Cua de taxi a les 5 AM' }]
  },
  {
    id: 'x_bm_20',
    spice: 'raval',
    pack: 'cap_dany',
    category: { ca: 'Coses que jures «no tornaré a fer mai més» el matí de l’1 de gener' },
    examples: [{ ca: 'Beure cava calent' }, { ca: 'Escriure a l’ex' }]
  }
];

export const EXTRA_QUI_COLLA_DB = [
  // --- TARRAGONA (4) ---
  {
    id: 'x_qc_1',
    spice: 'vermut',
    pack: 'tarragona',
    prompt: { ca: 'Qui de la colla es menjaria dos quilos de calçots de Valls sense tacar-se la camisa ni una mica?' }
  },
  {
    id: 'x_qc_2',
    spice: 'vermut',
    pack: 'tarragona',
    prompt: { ca: 'Qui es perdria dins els arrossars del Delta de l’Ebre només buscant un bon racó per fer una foto amb flamencs?' }
  },
  {
    id: 'x_qc_3',
    spice: 'correfoc',
    pack: 'tarragona',
    prompt: { ca: 'Qui posaria una excusa lamentable davant la cua del Shambhala per quedar-se guardant les motxilles?' }
  },
  {
    id: 'x_qc_4',
    spice: 'raval',
    pack: 'tarragona',
    prompt: { ca: 'Qui acabaria fent un vermut de Reus a les tres de la matinada i lligant en ple correfoc de Santa Tecla?' }
  },

  // --- LLEIDA (4) ---
  {
    id: 'x_qc_5',
    spice: 'vermut',
    pack: 'lleida',
    prompt: { ca: 'Qui de la colla repetiria quatre plats de caragols a la llauna i encara tindria força per un panadó?' }
  },
  {
    id: 'x_qc_6',
    spice: 'correfoc',
    pack: 'lleida',
    prompt: { ca: 'Qui es queixaria cada cinc minuts de la calor a 40 graus i al cap de mig any es perdria dins la boira de Ponent?' }
  },
  {
    id: 'x_qc_7',
    spice: 'correfoc',
    pack: 'lleida',
    prompt: { ca: 'Qui deixaria anar un estirabot en el pitjor moment d’una reunió seriosa?' }
  },
  {
    id: 'x_qc_8',
    spice: 'raval',
    pack: 'lleida',
    prompt: { ca: 'Qui seria el primer a adoptar la paraula «xiqueta» o «lo» per fer gràcia i acabar sent el més pesat de l’Aplec?' }
  },

  // --- PIRINEU (4) ---
  {
    id: 'x_qc_9',
    spice: 'vermut',
    pack: 'pirineu',
    prompt: { ca: 'Qui de la colla guardaria en secret el seu lloc de rovellons encara que el torturessin sense menjar?' }
  },
  {
    id: 'x_qc_10',
    spice: 'correfoc',
    pack: 'pirineu',
    prompt: { ca: 'Qui calcularia mitja hora de ruta extra només per estalviar-se pagar el peatge del túnel del Cadí?' }
  },
  {
    id: 'x_qc_11',
    spice: 'correfoc',
    pack: 'pirineu',
    prompt: { ca: 'Qui pujaria a Andorra només «a veure paisatge» i tornaria amb el maleter ple de benzina, formatge i perfums dubtosos?' }
  },
  {
    id: 'x_qc_12',
    spice: 'raval',
    pack: 'pirineu',
    prompt: { ca: 'Qui baixaria només una pista verda i passaria les sis hores restants lligant al bar de l’après-ski amb les botes posades?' }
  },

  // --- VALLÈS (4) ---
  {
    id: 'x_qc_13',
    spice: 'vermut',
    pack: 'valles',
    prompt: { ca: 'Qui de la colla muntaria un moble d’IKEA de Sabadell sense llegir les instruccions i diria que «els tres cargols sobrants eren decoratius»?' }
  },
  {
    id: 'x_qc_14',
    spice: 'correfoc',
    pack: 'valles',
    prompt: { ca: 'Qui començaria una discussió encesa entre Sabadell i Terrassa només per veure cremar el sopar?' }
  },
  {
    id: 'x_qc_15',
    spice: 'correfoc',
    pack: 'valles',
    prompt: { ca: 'Qui aniria a comprar el pa a Sant Cugat amb jersei lligat a les espatlles i una bosseta d’oli ecològic?' }
  },
  {
    id: 'x_qc_16',
    spice: 'raval',
    pack: 'valles',
    prompt: { ca: 'Qui acabaria dormint al darrer tren dels FGC després de donar-ho tot a la Festa Major de Granollers?' }
  },

  // --- CAP D’ANY (6) ---
  {
    id: 'x_qc_17',
    spice: 'vermut',
    pack: 'cap_dany',
    prompt: { ca: 'Qui de la colla començaria a dir «ens veiem l’any que ve!» des del 28 de desembre sense cap vergonya?' }
  },
  {
    id: 'x_qc_18',
    spice: 'vermut',
    pack: 'cap_dany',
    prompt: { ca: 'Qui s’equivocaria de nou entre els quarts i les campanades de TV3 i acabaria ennuegat abans de la mitjanit?' }
  },
  {
    id: 'x_qc_19',
    spice: 'correfoc',
    pack: 'cap_dany',
    prompt: { ca: 'Qui és el primer a trencar els propòsits d’Any Nou abans que arribi el dia 3 de gener?' }
  },
  {
    id: 'x_qc_20',
    spice: 'correfoc',
    pack: 'cap_dany',
    prompt: { ca: 'Qui enviaria el mateix sticker de «BON ANY» a quinze grups de WhatsApp diferents sense personalitzar ni el nom?' }
  },
  {
    id: 'x_qc_21',
    spice: 'raval',
    pack: 'cap_dany',
    prompt: { ca: 'Qui convenceria tothom de pagar 50 € per entrar a una discoteca horrible i desapareixeria a buscar taxi a les 4 AM?' }
  },
  {
    id: 'x_qc_22',
    spice: 'raval',
    pack: 'cap_dany',
    prompt: { ca: 'Qui acabaria menjant xocolata amb xurros a les 7 AM encara amb confeti dins la roba interior vermella?' }
  }
];

export const EXTRA_PREU_JUST_DB = [
  // --- TARRAGONA (3) ---
  {
    id: 'x_pj_1',
    spice: 'vermut',
    pack: 'tarragona',
    question: { ca: 'Quina superfície aproximada té tot el Delta de l’Ebre?' },
    answer: 320,
    min: 80,
    max: 700,
    step: 10,
    unit: 'km²',
    note: { ca: 'Uns 320 km², la zona humida més gran de Catalunya i paradís dels arrossars i els mosquits.' }
  },
  {
    id: 'x_pj_2',
    spice: 'correfoc',
    pack: 'tarragona',
    question: { ca: 'Quants metres d’alçada té la muntanya russa Shambhala de PortAventura?' },
    answer: 76,
    min: 30,
    max: 140,
    step: 2,
    unit: 'm',
    note: { ca: 'Arriba als 76 m d’alçada amb una caiguda de 78 m; després Red Force la va superar amb 112 m.' }
  },
  {
    id: 'x_pj_3',
    spice: 'raval',
    pack: 'tarragona',
    question: { ca: 'Quina capacitat aproximada tenia l’amfiteatre romà de Tarragona en època de Tàrraco?' },
    answer: 14000,
    min: 4000,
    max: 30000,
    step: 500,
    unit: 'pers.',
    note: { ca: 'S’estima que hi cabien uns 14.000 espectadors mirant directament el Mediterrani.' }
  },

  // --- LLEIDA (3) ---
  {
    id: 'x_pj_4',
    spice: 'vermut',
    pack: 'lleida',
    question: { ca: 'Quants metres d’alçada té el campanar gòtic de la Seu Vella de Lleida?' },
    answer: 60,
    min: 25,
    max: 120,
    step: 1,
    unit: 'm',
    note: { ca: 'Fa 60 metres d’alçada i s’hi puja per una escala de cargol de 238 graons.' }
  },
  {
    id: 'x_pj_5',
    spice: 'correfoc',
    pack: 'lleida',
    question: { ca: 'Quantes tones de caragols es consumeixen aproximadament durant l’Aplec del Caragol de Lleida?' },
    answer: 16,
    min: 2,
    max: 40,
    step: 1,
    unit: 't',
    note: { ca: 'Entre 14 i 16 tones de caragols repartides en un sol cap de setmana als Camps Elisis.' }
  },
  {
    id: 'x_pj_6',
    spice: 'raval',
    pack: 'lleida',
    question: { ca: 'Quants collistes aplega aproximadament l’Aplec del Caragol de Lleida en una edició recent?' },
    answer: 17000,
    min: 3000,
    max: 35000,
    step: 1000,
    unit: 'pers.',
    note: { ca: 'Prop de 17.000 collistes repartits en més de 120 penyes als Camps Elisis.' }
  },

  // --- PIRINEU (3) ---
  {
    id: 'x_pj_7',
    spice: 'vermut',
    pack: 'pirineu',
    question: { ca: 'Quina altitud té la Pica d’Estats, el sostre de Catalunya?' },
    answer: 3143,
    min: 2000,
    max: 4200,
    step: 1,
    unit: 'm',
    note: { ca: 'S’alça fins als 3.143 metres al Pallars Sobirà, a tocar de la frontera francesa.' }
  },
  {
    id: 'x_pj_8',
    spice: 'correfoc',
    pack: 'pirineu',
    question: { ca: 'Quants metres de llargada té el famós (i car) túnel del Cadí?' },
    answer: 5026,
    min: 2000,
    max: 9000,
    step: 2,
    unit: 'm',
    note: { ca: 'Fa 5.026 metres i el peatge per a turismes ronda els 14,56 € per trajecte.' }
  },
  {
    id: 'x_pj_9',
    spice: 'raval',
    pack: 'pirineu',
    question: { ca: 'Quina superfície total té el Principat d’Andorra?' },
    answer: 468,
    min: 100,
    max: 1200,
    step: 2,
    unit: 'km²',
    note: { ca: 'Andorra ocupa 468 km²: petit però ple de benzineres, pistes i formatge!' }
  },

  // --- VALLÈS (3) ---
  {
    id: 'x_pj_10',
    spice: 'vermut',
    pack: 'valles',
    question: { ca: 'Quina altitud té la Mola, el cim mític del Parc Natural de Sant Llorenç del Munt?' },
    answer: 1103,
    min: 500,
    max: 2000,
    step: 1,
    unit: 'm',
    note: { ca: 'Està a 1.103 metres sobre el nivell del mar, sostre del Vallès Occidental.' }
  },
  {
    id: 'x_pj_11',
    spice: 'correfoc',
    pack: 'valles',
    question: { ca: 'En quin any va néixer el model actual de Festa Major de Blancs i Blaus de Granollers?' },
    answer: 1983,
    min: 1950,
    max: 2010,
    step: 1,
    unit: 'any',
    note: { ca: 'El format competitiu modern va arrencar el 1983, inspirat en una juguesca de rajolers del 1897.' }
  },
  {
    id: 'x_pj_12',
    spice: 'raval',
    pack: 'valles',
    question: { ca: 'Quina superfície aproximada té l’IKEA de Sabadell (obert el 2012)?' },
    answer: 40000,
    min: 10000,
    max: 80000,
    step: 2000,
    unit: 'm²',
    note: { ca: 'Uns 40.000 m² de botiga i més de 2.000 places d’aparcament per perdre’s tot un diumenge.' }
  },

  // --- CAP D’ANY (3) ---
  {
    id: 'x_pj_13',
    spice: 'vermut',
    pack: 'cap_dany',
    question: { ca: 'En quin any va tenir lloc la gran collita excedent d’Alacant que va popularitzar els 12 raïms?' },
    answer: 1909,
    min: 1850,
    max: 1960,
    step: 1,
    unit: 'any',
    note: { ca: 'L’any 1909 hi va haver tanta producció que es va popularitzar el costum de menjar-ne dotze amb les campanades.' }
  },
  {
    id: 'x_pj_14',
    spice: 'correfoc',
    pack: 'cap_dany',
    question: { ca: 'En quin any es va celebrar el primer sorteig de La Grossa de Cap d’Any?' },
    answer: 2013,
    min: 1995,
    max: 2023,
    step: 1,
    unit: 'any',
    note: { ca: 'El 31 de desembre del 2013 al Teatre Nacional de Catalunya; el primer premi va caure a Lliçà d’Amunt.' }
  },
  {
    id: 'x_pj_15',
    spice: 'raval',
    pack: 'cap_dany',
    question: { ca: 'Quina quota d’audiència aproximada va fer TV3 al minut d’or de les campanades del 2026?' },
    answer: 44,
    min: 10,
    max: 80,
    step: 2,
    unit: '%',
    note: { ca: 'Va arribar al 44,4% de quota, amb més d’un milió de persones mirant el rellotge alhora.' }
  }
];
