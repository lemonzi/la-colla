/**
 * Base de dades de contingut 100% en català per a LA COLLA.
 * Espectres del Caganer, casos de Coartada, controls del Caga Tió,
 * dilemes de Veritat o Rauxa i titulars aleatoris de ronda.
 */

export const CAGANER_SPECTRUMS_DB = [
  {
    id: 'sp1',
    spice: 'vermut',
    left: { ca: 'La iaia t’aplaudeix a la calçotada' },
    right: { ca: 'Exili immediat de Catalunya' },
    hints: { ca: ['Demanar quètxup pels calçots', 'Demanar paella congelada a la Rambla', 'Beure a galet sense tacar-te'] }
  },
  {
    id: 'sp2',
    spice: 'correfoc',
    left: { ca: 'Seny català impecable' },
    right: { ca: 'Rauxa desfermada a les 4 AM' },
    hints: { ca: ['Tornar a casa després d’un vermut', 'Pujar a un fanal en ple Correfoc', 'Fer un pilar de 4 dins un kebab'] }
  },
  {
    id: 'sp3',
    spice: 'correfoc',
    left: { ca: 'Detall top en una primera cita al Born' },
    right: { ca: 'Bandera vermella pitjor que Rodalies' },
    hints: { ca: ['Fer un Bizum d’1,80 € pel cafè', 'Portar el teu propi fuet al cine', 'Parlar del teu ex mirant el Tibidabo'] }
  },
  {
    id: 'sp4',
    spice: 'vermut',
    left: { ca: 'Errada innocent de guiri' },
    right: { ca: 'Crim contra la civilització mediterrània' },
    hints: { ca: ['Mitjons amb xancletes a la Barceloneta', 'Dir-li "xampany barat" al cava', 'Menjar braves amb forquilla i ganivet'] }
  },
  {
    id: 'sp5',
    spice: 'correfoc',
    left: { ca: 'Esperit tendre de pessebre' },
    right: { ca: 'Posar la cara del teu cap al Caganer' },
    hints: { ca: ['Amagar el Caganer darrere la molsa', 'Estomacar el Tió com si et degués diners', 'Regalar carbó al teu propietari'] }
  },
  {
    id: 'sp6',
    spice: 'raval',
    left: { ca: 'Mentida pietosa a la colla' },
    right: { ca: 'Escriure al teu ex tòxic en ple Correfoc' },
    hints: { ca: ['Dir "ja arribo" encara a la dutxa', 'Desaparèixer a la francesa a les 2 AM', 'Embolicar-te amb el cosí del company de pis'] }
  },
  {
    id: 'sp7',
    spice: 'raval',
    left: { ca: 'Còctel elegant a l’Eixample' },
    right: { ca: 'Beure cava calent d’un con d’obra' },
    hints: { ca: ['Colar un porró a Razzmatazz', 'Fer una migdiada tàctica en un banc', 'Cantar karaoke descalç a Gràcia'] }
  },
  {
    id: 'sp8',
    spice: 'raval',
    left: { ca: 'Xafarderia suau de sobretaula' },
    right: { ca: 'Secret nuclear que rebenta el grup de WhatsApp' },
    hints: { ca: ['Confessar qui va trencar el sofà de l’Airbnb', 'Enviar una captura al grup equivocat', 'Admetre que mai t’ha agradat el pa amb tomàquet'] }
  },
  {
    id: 'sp9',
    spice: 'vermut',
    left: { ca: 'Estalvi català nivell màster' },
    right: { ca: 'Malbaratament de iot a Port Vell' },
    hints: { ca: ['Emportar-te els sobres de sucre del bar', 'Deixar 20 € de propina per un vermut', 'Partir una croqueta en quatre trossos'] }
  },
  {
    id: 'sp10',
    spice: 'correfoc',
    left: { ca: 'Dimarts normalet a Barcelona' },
    right: { ca: 'Titular del Telenotícies Vespre' },
    hints: { ca: ['Una gavina robant-te el fuet sencer', 'Baixar Montjuïc en Bicing sense mans', 'Canviar una estàtua per un Caganer gegant'] }
  },
  {
    id: 'sp11',
    spice: 'vermut',
    left: { ca: 'Pla de diumenge de manta i sofà' },
    right: { ca: 'Aventura de supervivència als Pirineus' },
    hints: { ca: ['Anar a buscar bolets a les 5 del matí', 'Dinar a casa dels sogres 4 hores', 'Fer cua 45 minuts per un croissant'] }
  },
  {
    id: 'sp12',
    spice: 'vermut',
    left: { ca: 'Menjar dels déus catalans' },
    right: { ca: 'Només comestible a les 5 AM amb gana' },
    hints: { ca: ['Escudella de Nadal de la padrina', 'Bikini cremat de màquina expenedora', 'Fuet tallat massa gruixut'] }
  },
  {
    id: 'sp13',
    spice: 'correfoc',
    left: { ca: 'Compliment educat d’ascensor' },
    right: { ca: 'Dard enverinat de dinar familiar' },
    hints: { ca: ['"I tu, parella encara res?"', '"Quina cara de cansat que fas avui"', '"Com t’has atrevit amb aquest pentinat!"'] }
  },
  {
    id: 'sp14',
    spice: 'correfoc',
    left: { ca: 'Excusa 100% creïble a la feina' },
    right: { ca: 'Mentida que no s’empassa ni el Tió' },
    hints: { ca: ['"S’ha aturat la Rodalies R2"', '"M’ha picat una medusa a la dutxa"', '"El gos s’ha menjat el carregador"'] }
  },
  {
    id: 'sp15',
    spice: 'vermut',
    left: { ca: 'Personatge estimat de poble' },
    right: { ca: 'Llegenda urbana que fa por' },
    hints: { ca: ['El veí que rega les plantes a les 3 AM', 'El gat obès del forn de pa', 'El senyor que balla sardanes tot sol'] }
  },
  {
    id: 'sp16',
    spice: 'raval',
    left: { ca: 'Anècdota que expliques a ta mare' },
    right: { ca: 'Anècdota que s’enterra a la Costa Brava' },
    hints: { ca: ['Perdre el mòbil i trobar-lo dins la nevera', 'Banyar-te al mar en roba interior a l’octubre', 'Acabar de festa a un casament on no coneixies ningú'] }
  },
  {
    id: 'sp17',
    spice: 'correfoc',
    left: { ca: 'Regal d’amic invisible brillant' },
    right: { ca: 'Declaració de guerra en paper de regal' },
    hints: { ca: ['Una caixa de galetes Trias', 'Un desodorant amb nota de "per si de cas"', 'Un val fet a mà que mai compliràs'] }
  },
  {
    id: 'sp18',
    spice: 'vermut',
    left: { ca: 'Cosa que fas quan ningú mira' },
    right: { ca: 'Cosa per presumir a Instagram' },
    hints: { ca: ['Menjar allioli a cullerades', 'Fer una foto al cafè de 6 €', 'Sopar cereals de peu davant la nevera'] }
  },
  {
    id: 'sp19',
    spice: 'raval',
    left: { ca: 'Decisió brillant de persona adulta' },
    right: { ca: 'Error que et perseguirà fins als 60' },
    hints: { ca: ['Tatuar-te el nom d’un lligue d’estiu', 'Comprar mobles d’IKEA en parella el primer mes', 'Tallar-te el serrell tu mateix a les 2 AM'] }
  },
  {
    id: 'sp20',
    spice: 'correfoc',
    left: { ca: 'Silenci còmode entre amics' },
    right: { ca: 'Silenci incòmode que talla l’aire' },
    hints: { ca: ['Quan algú diu el nom de l’ex al sopar', 'Ascensor ple amb el veí que et cau malament', 'Quan arriba el compte i ningú treu la cartera'] }
  }
];

export const COARTADA_CASES_DB = [
  {
    id: 'case_tio',
    spice: 'vermut',
    headline: { ca: 'ÚLTIMA HORA: DESAPAREIX EL TIÓ GEGANT DE PLAÇA SANT JAUME!' },
    brief: { ca: 'La policia us ha enxampat suant al costat d’una furgoneta amb olor de cava i canyella. Inventeu una sola coartada!' },
    clues: [
      { ca: 'Digueu que el tió necessitava "urgències veterinàries".' },
      { ca: 'Doneu la culpa a un tal Jordi de Gràcia.' },
      { ca: 'Insistiu que només portàveu un porró que degotava.' },
      { ca: 'El vehicle de fugida eren tres Bicing lligades amb cinta.' },
      { ca: 'Jureu que eren les 03:17 AM just en tancar el kebab.' },
      { ca: 'Digueu que pensàveu que era un moble gratis d’IKEA.' }
    ],
    questions: [
      {
        q: { ca: 'Per què tocàveu el Tió municipal a les 3 de la matinada?' },
        options: [
          { ca: 'Emergència veterinària de fusta' },
          { ca: 'Pensàvem que era un moble d’IKEA' },
          { ca: 'Ens va reptar en Jordi de Gràcia' },
          { ca: 'Ens va mossegar primer' }
        ]
      },
      {
        q: { ca: 'Com pensàveu transportar un tronc de 4 metres?' },
        options: [
          { ca: 'Tres Bicing lligades amb cinta' },
          { ca: 'Esperant la Rodalies R2' },
          { ca: 'Portant-lo com un pilar casteller' },
          { ca: 'Fent-lo rodar per Via Laietana' }
        ]
      },
      {
        q: { ca: 'Què hi havia dins la motxilla sospitosa?' },
        options: [
          { ca: 'Un porró que degota i olives' },
          { ca: '4 kg d’allioli il·legalment picant' },
          { ca: 'Barretines de recanvi per la colla' },
          { ca: 'Res, agent — pur seny català' }
        ]
      }
    ]
  },
  {
    id: 'case_rodalies',
    spice: 'correfoc',
    headline: { ca: 'RODALIES R2 ATURADA 4 HORES: ALGÚ HA DESENDOLLAT L’ESTACIÓ!' },
    brief: { ca: 'Ningú ho va notar les primeres 3 hores, però les càmeres us van enxampar al quadre elèctric amb un altaveu gegant.' },
    clues: [
      { ca: 'Volíeu corrent per una sessió clandestina de rumba catalana.' },
      { ca: 'Digueu que el tren ja portava retard des del 2019.' },
      { ca: 'Culpeu un colom rebel amb barretina.' },
      { ca: 'Digueu que carregàveu el patinet turbo de la iaia.' },
      { ca: 'La coartada diu que éreu "fent tast de braves a Sants".' },
      { ca: 'Oferiu mig fuet a l’inspector per calmar els ànims.' }
    ],
    questions: [
      {
        q: { ca: 'Què vau endollar al quadre elèctric de l’estació?' },
        options: [
          { ca: 'Un equip de rumba catalana' },
          { ca: 'El patinet turbo de la iaia' },
          { ca: 'Una graella portàtil de calçots' },
          { ca: 'Va ser un colom, no nosaltres!' }
        ]
      },
      {
        q: { ca: 'On jureu que era la colla a les 23:45?' },
        options: [
          { ca: 'Fent tast de braves a Sants' },
          { ca: 'Atrapat en un altre Rodalies' },
          { ca: 'Assajant un castell en un soterrani' },
          { ca: 'Dormint com angelets des de les 9' }
        ]
      },
      {
        q: { ca: 'Com intenteu calmar el cap d’estació?' },
        options: [
          { ca: 'Passar-li mig fuet per sota taula' },
          { ca: 'Culpar els horaris del 2019' },
          { ca: 'Convidar-lo al pròxim vermut' },
          { ca: 'Fugir cridant "VISCA LA FESTA!"' }
        ]
      }
    ]
  },
  {
    id: 'case_raval',
    spice: 'raval',
    headline: { ca: 'ESCÀNDOL AL GÒTIC: CASTELL CLANDESTÍ DINS UNA BODEGA 24H!' },
    brief: { ca: 'Tres prestatges de vermut per terra, un ventilador mort i una vamba al llum. Poseu-vos d’acord abans que entri el jutge!' },
    clues: [
      { ca: 'Només volíeu arribar a les olives del prestatge més alt.' },
      { ca: 'La vamba del llum és d’un fantasma del segle XIV.' },
      { ca: 'Una espurna de Correfoc va espantar la pinya.' },
      { ca: 'Ningú havia begut més de "dos vermuts artesanals".' },
      { ca: 'La culpa és d’un TikToker que us va obligar.' },
      { ca: 'Oferiu pagar els danys en monedes de 5 cèntims.' }
    ],
    questions: [
      {
        q: { ca: 'Per què hi havia algú a coll-i-be dins una bodega minúscula?' },
        options: [
          { ca: 'Per agafar les olives del prestatge alt' },
          { ca: 'Esquivant una espurna de Correfoc' },
          { ca: 'Obligats per un TikToker boig' },
          { ca: 'Patrimoni cultural espontani' }
        ]
      },
      {
        q: { ca: 'De qui és la vamba que gira al ventilador?' },
        options: [
          { ca: 'D’un fantasma del segle XIV' },
          { ca: 'De ningú — és art modern' },
          { ca: 'L’Enxaneta va perdre tracció' },
          { ca: 'Ja hi era quan vam arribar' }
        ]
      },
      {
        q: { ca: 'Exactament quant havia begut la colla abans?' },
        options: [
          { ca: 'Només dos vermuts artesanals' },
          { ca: 'Només Vichy Catalán, ho jurem' },
          { ca: 'Un porró compartit sense fons' },
          { ca: 'Ens acollim al silenci del Caganer' }
        ]
      }
    ]
  },
  {
    id: 'case_calcot',
    spice: 'correfoc',
    headline: { ca: 'CALÇOTADA CLANDESTINA AL TERRAT MOBILITZA 4 CAMIONS DE BOMBERS!' },
    brief: { ca: 'Heu fumat sis illes de pisos de luxe amb 300 calçots i romesco casolà. El propietari treu foc pels queixals!' },
    clues: [
      { ca: 'Digueu que era un "difusor d’aromateràpia artesanal".' },
      { ca: 'Els bombers es van quedar a menjar romesco.' },
      { ca: 'La culpa és de l’encens barat del veí de baix.' },
      { ca: 'Els pitets tacats eren "equip de seguretat homologat".' },
      { ca: 'Estàveu rodant un documental d’estrella Michelin.' },
      { ca: 'Els 80 calçots que sobren reposen a la banyera.' }
    ],
    questions: [
      {
        q: { ca: 'Què va provocar la columna de fum visible des de Montserrat?' },
        options: [
          { ca: 'Difusor d’aromateràpia artesanal' },
          { ca: 'L’encens barat del veí de baix' },
          { ca: 'Efectes especials d’un documental' },
          { ca: 'Un petit ensurt amb la torradora' }
        ]
      },
      {
        q: { ca: 'Per què portàveu tots pitets tacats i guants negres?' },
        options: [
          { ca: 'Equip de seguretat homologat' },
          { ca: 'Moda avantguardista barcelonina' },
          { ca: 'Pintura experimental amb dits' },
          { ca: 'Uniforme de la nostra societat secreta' }
        ]
      },
      {
        q: { ca: 'On són ara mateix els 80 calçots de contraban?' },
        options: [
          { ca: 'Reposant a la banyera' },
          { ca: 'Se’ls han menjat els bombers' },
          { ca: 'Disfressats de plantes d’interior' },
          { ca: 'Quins calçots? No sé de què parla' }
        ]
      }
    ]
  },
  {
    id: 'case_gegants',
    spice: 'vermut',
    headline: { ca: 'ELS GEGANTS DEL POBLE APAREIXEN FENT CUA AL DRIVE-THRU!' },
    brief: { ca: 'A les 4 de la matinada els Gegants centenaris demanaven 20 nuggets amb salsa brava. Us han reconegut les sabates sota les faldilles!' },
    clues: [
      { ca: 'Digueu que els Gegants tenien una baixada de sucre.' },
      { ca: 'Jureu que era un assaig oficial de l’Ajuntament.' },
      { ca: 'Heu pagat la comanda amb tiquets de fira caducats.' },
      { ca: 'La música que sonava era una gralla connectada per Bluetooth.' },
      { ca: 'Culpeu el cosí del regidor de festes.' },
      { ca: 'Insistiu que només buscàveu el lavabo del local.' }
    ],
    questions: [
      {
        q: { ca: 'Per què passejàveu dos Gegants de 4 metres per un Drive-Thru?' },
        options: [
          { ca: 'Els Gegants tenien baixada de sucre' },
          { ca: 'Assaig oficial de l’Ajuntament' },
          { ca: 'Buscàvem el lavabo desesperadament' },
          { ca: 'Ens va enganyar el cosí del regidor' }
        ]
      },
      {
        q: { ca: 'Amb què vau intentar pagar els 20 nuggets?' },
        options: [
          { ca: 'Tiquets de fira caducats' },
          { ca: 'Un Bizum a nom de "Rei Jaume I"' },
          { ca: 'Tres monedes de pesseta' },
          { ca: 'Prometent un ball de bastons gratis' }
        ]
      },
      {
        q: { ca: 'D’on sortia la música atronadora de sota la faldilla?' },
        options: [
          { ca: 'Una gralla connectada per Bluetooth' },
          { ca: 'El to de trucada de la iaia' },
          { ca: 'Un grup de grallers amagats dins' },
          { ca: 'Era el vent de tramuntana, agent' }
        ]
      }
    ]
  },
  {
    id: 'case_platja',
    spice: 'vermut',
    headline: { ca: 'BARCA A PEDALS ROBADA A LA BARCELONETA RUMB A MALLORCA!' },
    brief: { ca: 'Salvament Marítim us ha remolcat a 2 km de la costa amb un tobogan de plàstic, una nevera plena i zero armilles.' },
    clues: [
      { ca: 'Digueu que el GPS us va marcar "drecera cap a Sitges".' },
      { ca: 'A la nevera només hi havia sandvitxos de fuet i gel.' },
      { ca: 'Un dofí sospitós us va empènyer mar endins.' },
      { ca: 'Portàveu una bandera pirata feta amb una tovallola.' },
      { ca: 'Jureu que creieu que era un Bicing aquàtic.' },
      { ca: 'Ningú de la colla sap nedar gaire bé, però sobrava actitud.' }
    ],
    questions: [
      {
        q: { ca: 'Cap on anàveu exactament amb una barca a pedals amb tobogan?' },
        options: [
          { ca: 'El GPS deia "drecera cap a Sitges"' },
          { ca: 'Volíem fer el vermut a Mallorca' },
          { ca: 'Un dofí ens va empènyer mar endins' },
          { ca: 'Pensàvem que era un Bicing aquàtic' }
        ]
      },
      {
        q: { ca: 'Què hi havia dins la nevera de càmping flotant?' },
        options: [
          { ca: 'Sandvitxos de fuet i gel' },
          { ca: 'Sis litres de sangria radioactiva' },
          { ca: 'Els nostres mòbils en arròs' },
          { ca: 'Només crema solar caducada' }
        ]
      },
      {
        q: { ca: 'Per què onejava una tovallola lligada a un pal?' },
        options: [
          { ca: 'Era la nostra bandera pirata' },
          { ca: 'Fèiem senyals de socors amb estil' },
          { ca: 'L’estàvem assecant al vent' },
          { ca: 'Era la vela principal del vaixell' }
        ]
      }
    ]
  },
  {
    id: 'case_boda',
    spice: 'raval',
    headline: { ca: 'COLA-T’HI AL BANQUET: LA COLLA S’INFILTRA EN UN CASAMENT DE LUXE!' },
    brief: { ca: 'Heu menjat marisc gratis, heu fet un discurs plorant i heu ballat el vals amb la padrina... fins que la núvia ha preguntat qui sou!' },
    clues: [
      { ca: 'Digueu que sou "els cosins d’Andorra del nuvi".' },
      { ca: 'Vau deixar un sobre buit signat com "Tota la família".' },
      { ca: 'Algú de la colla va segrestar el micròfon per cantar Sopa de Cabra.' },
      { ca: 'Insistiu que l’adreça de l’invitació estava mal escrita.' },
      { ca: 'Us vau amagar darrere el pastís de 5 pisos en veure seguretat.' },
      { ca: 'La padrina us va defensar perquè balleu molt bé la rumba.' }
    ],
    questions: [
      {
        q: { ca: 'Qui vau dir que éreu quan la núvia us va mirar malament?' },
        options: [
          { ca: 'Els cosins d’Andorra del nuvi' },
          { ca: 'Els inspectors oficials de marisc' },
          { ca: 'El grup sorpresa de rumba' },
          { ca: 'Ens vam equivocar de sala, perdó!' }
        ]
      },
      {
        q: { ca: 'Què hi havia dins el sobre de regal que vau entregar?' },
        options: [
          { ca: 'Res, signat "Tota la família"' },
          { ca: 'Un cupó 2x1 de patates braves' },
          { ca: 'Una foto de grup de la colla' },
          { ca: 'Tres cèntims i molta estima' }
        ]
      },
      {
        q: { ca: 'Quina cançó vau cridar quan vau agafar el micròfon?' },
        options: [
          { ca: 'Un clàssic de Sopa de Cabra' },
          { ca: 'El cant del Caga Tió a l’agost' },
          { ca: 'Un discurs inventat sobre el nuvi' },
          { ca: 'No érem nosaltres, era el DJ!' }
        ]
      }
    ]
  },
  {
    id: 'case_museu',
    spice: 'correfoc',
    headline: { ca: 'ALARMA AL MUSEU: SUBSTITUEIXEN UNA ESCULTURA PER UN PORRÓ!' },
    brief: { ca: 'Durant 6 hores els turistes han fet fotos admirant el vostre porró amb una barretina fins que ha sonat l’alarma.' },
    clues: [
      { ca: 'Digueu que era una "performance d’art contemporani".' },
      { ca: 'L’escultura original la vau deixar asseguda al bar del museu.' },
      { ca: 'El guarda us va deixar passar perquè portàveu armilla groga.' },
      { ca: 'El títol de l’obra era "Homenatge al Vermut Eterna".' },
      { ca: 'Un turista us va oferir 800 € per comprar el porró.' },
      { ca: 'Jureu que només el vau recolzar un segon per lligar-vos les sabates.' }
    ],
    questions: [
      {
        q: { ca: 'Com vau aconseguir passar el control de seguretat del museu?' },
        options: [
          { ca: 'Portàvem armilla groga i cara seriosa' },
          { ca: 'Vam dir que érem artistes convidats' },
          { ca: 'Vam entrar darrere un grup d’escolars' },
          { ca: 'La porta estava oberta, ho jurem' }
        ]
      },
      {
        q: { ca: 'On és ara mateix l’escultura original del pedestal?' },
        options: [
          { ca: 'Asseguda prenent un cafè al bar' },
          { ca: 'Dins la motxilla del Cap de Colla' },
          { ca: 'Guardada al lavabo de senyors' },
          { ca: 'Ha marxat pel seu propi peu' }
        ]
      },
      {
        q: { ca: 'Com justifiqueu el porró amb barretina al mig de la sala?' },
        options: [
          { ca: 'Performance d’art contemporani' },
          { ca: 'El vaig deixar per lligar-me la sabata' },
          { ca: 'Homenatge al Vermut Etern' },
          { ca: 'Un turista ens en donava 800 €!' }
        ]
      }
    ]
  }
];

export const TIO_CONTROLS_DB = [
  { id: 'bateja', type: 'tap', label: { ca: 'BATEJA EL TIÓ' }, verb: { ca: 'CLAVA COP AL TIÓ!' }, color: '#D48C2E' },
  { id: 'porro_ang', type: 'slider', min: 1, max: 5, label: { ca: 'ANGLE PORRÓ' }, verb: { ca: 'POSA ANGLE PORRÓ AL {v}!' }, color: '#8E3B63' },
  { id: 'allioli', type: 'toggle', label: { ca: 'TURBO ALLIOLI' }, verb: { ca: 'POSA TURBO ALLIOLI {v}!' }, color: '#F4B942' },
  { id: 'correfoc', type: 'slider', min: 1, max: 5, label: { ca: 'ESPURNES FOC' }, verb: { ca: 'PUJA ESPURNES AL {v}!' }, color: '#E05A2B' },
  { id: 'guiri', type: 'toggle', label: { ca: 'SILENCIA GUIRI' }, verb: { ca: 'POSA SILENCIA GUIRI {v}!' }, color: '#2A6F97' },
  { id: 'caganer_hide', type: 'toggle', label: { ca: 'AMAGA CAGANER' }, verb: { ca: 'POSA AMAGA CAGANER {v}!' }, color: '#C82333' },
  { id: 'rodalies', type: 'tap', label: { ca: 'CULPA RODALIES' }, verb: { ca: 'PREM CULPA RODALIES!' }, color: '#E05A2B' },
  { id: 'gralla', type: 'slider', min: 1, max: 5, label: { ca: 'VOLUM GRALLA' }, verb: { ca: 'POSA VOLUM GRALLA AL {v}!' }, color: '#2E8B57' },
  { id: 'cava', type: 'tap', label: { ca: 'OBRE EL CAVA' }, verb: { ca: 'PREM OBRE EL CAVA!' }, color: '#F4B942' },
  { id: 'iaia', type: 'toggle', label: { ca: 'BLOQUEJA IAIA' }, verb: { ca: 'POSA BLOQUEJA IAIA {v}!' }, color: '#B56576' },
  { id: 'braves', type: 'slider', min: 1, max: 5, label: { ca: 'PICANT BRAVES' }, verb: { ca: 'POSA PICANT BRAVES AL {v}!' }, color: '#C82333' },
  { id: 'fuet', type: 'tap', label: { ca: 'TALLA EL FUET' }, verb: { ca: 'PREM TALLA EL FUET!' }, color: '#D48C2E' },
  { id: 'vermut_tap', type: 'tap', label: { ca: 'OMPLE VERMUT' }, verb: { ca: 'PREM OMPLE VERMUT!' }, color: '#8E3B63' },
  { id: 'castell_lock', type: 'toggle', label: { ca: 'APRETA FAIXA' }, verb: { ca: 'POSA APRETA FAIXA {v}!' }, color: '#2A6F97' },
  { id: 'romesco', type: 'slider', min: 1, max: 5, label: { ca: 'DOSI ROMESCO' }, verb: { ca: 'POSA ROMESCO AL {v}!' }, color: '#E05A2B' },
  { id: 'sardana', type: 'toggle', label: { ca: 'MODE SARDANA' }, verb: { ca: 'POSA MODE SARDANA {v}!' }, color: '#1957A6' },
  { id: 'traca', type: 'tap', label: { ca: 'ENCÉN TRACA' }, verb: { ca: 'PREM ENCÉN TRACA!' }, color: '#E03A2B' },
  { id: 'pan_tomaquet', type: 'slider', min: 1, max: 5, label: { ca: 'OLI AL PA' }, verb: { ca: 'POSA OLI AL PA AL {v}!' }, color: '#197A54' },
  { id: 'bizum', type: 'tap', label: { ca: 'COBRA BIZUM' }, verb: { ca: 'PREM COBRA BIZUM!' }, color: '#2A6F97' },
  { id: 'barretina_mode', type: 'toggle', label: { ca: 'BARRETINA PRO' }, verb: { ca: 'POSA BARRETINA PRO {v}!' }, color: '#E03A2B' }
];

export const RAUXA_DILEMMAS_DB = [
  {
    id: 'rx1',
    spice: 'vermut',
    prompt: { ca: 'Et cau un calçot socarrimat dins el gin-tònic del teu cap en una terrassa pija de l’Eixample. Què fas de veritat?' },
    options: [
      { ca: 'Pescar-lo amb els dits i menjar-te’l amb dignitat' },
      { ca: 'Dir que és "alta cuina fumada" i brindar' },
      { ca: 'Fingir una urgència de Rodalies i fugir' },
      { ca: 'Culpar una gavina imaginària sense riure' }
    ]
  },
  {
    id: 'rx2',
    spice: 'correfoc',
    prompt: { ca: 'Algú proposa "un vermutet ràpid" i el compte puja a 190 €. Tu només has pres una oliva i una aigua. Què fas?' },
    options: [
      { ca: 'Activar el seny ancestral i auditar el tiquet línia per línia' },
      { ca: 'Pagar a parts iguals però guardar rancor 3 anys' },
      { ca: 'Demanar 2 còctels d’emergència per amortitzar' },
      { ca: 'Desaparèixer al lavabo fins que algú passi la targeta' }
    ]
  },
  {
    id: 'rx3',
    spice: 'correfoc',
    prompt: { ca: 'En ple Correfoc, una espurna et crema la jaqueta preferida davant del teu crush. Com reacciones?' },
    options: [
      { ca: 'Fer-te el dur mentre fas fum com un calçot' },
      { ca: 'Treure’t la jaqueta en pla pel·lícula èpica' },
      { ca: 'Tirar-te la cervesa per sobre i dir que és un bateig' },
      { ca: 'Cridar en falset i amagar-te darrere un desconegut' }
    ]
  },
  {
    id: 'rx4',
    spice: 'raval',
    prompt: { ca: 'Són les 4:15 AM al Raval. Et creues el teu ex agafat de la mà d’un guiri amb barret d’"I ♥ Sangria". Què fas?' },
    options: [
      { ca: 'Saludar en català tancat perquè el guiri suï' },
      { ca: 'Fingir ser guia turístic misteriós i cobrar 20 €' },
      { ca: 'Entrar al kebab més proper a ofegar penes' },
      { ca: 'Fer-te una selfie sense vergonya pel grup de WhatsApp' }
    ]
  },
  {
    id: 'rx5',
    spice: 'raval',
    prompt: { ca: 'Et despertes després de la Mercè amb un con d’obra, una barretina i un Bizum de 45 € d’"El Drac". Què escrius primer?' },
    options: [
      { ca: '"Ningú parli amb la policia fins tenir coartada"' },
      { ca: '"Em quedo els 45 €, zero preguntes, repetim divendres"' },
      { ca: '"Qui de vosaltres em va deixar pujar al fanal?"' },
      { ca: '"Digueu a ma mare que m’he mudat a Andorra"' }
    ]
  },
  {
    id: 'rx6',
    spice: 'vermut',
    prompt: { ca: 'Et passen un porró ple de vi negre mentre portes camisa blanca nova i tothom mira. Què passa?' },
    options: [
      { ca: 'Braç estirat al màxim: glòria o tintoreria!' },
      { ca: 'Fingir una tos educada i passar-lo al del costat' },
      { ca: 'Beure a 2 cm com un covard i assumir els xiulets' },
      { ca: 'Abocar-lo en un got i fer plorar Catalunya' }
    ]
  },
  {
    id: 'rx7',
    spice: 'raval',
    prompt: { ca: 'La nova parella d’un amic diu "Barcelona és mona, com un Madrid amb platja". Silenci sepulcral. Què deixes anar?' },
    options: [
      { ca: 'Engegar una TED Talk de 20 minuts començant l’any 988' },
      { ca: 'Somriure geladament i retirar-los l’allioli' },
      { ca: 'Esclatar a riure i servir-los un vermut doble per valents' },
      { ca: 'Xiuxiuejar "parpelleja dos cops si vols rescat" al teu amic' }
    ]
  },
  {
    id: 'rx8',
    spice: 'correfoc',
    prompt: { ca: 'Et nomenen escultor oficial del Caganer d’aquesta colla. Quin moment immortalitzes?' },
    options: [
      { ca: 'Qui arriba sempre 40 minuts tard amb cafè a la mà' },
      { ca: 'Qui diu "només una copa" i tanca la discoteca' },
      { ca: 'Jo mateix—com a mínim controlo el meu bon perfil' },
      { ca: 'Un Caganer grupal intentant dividir un compte' }
    ]
  },
  {
    id: 'rx9',
    spice: 'vermut',
    prompt: { ca: 'Envies per error un àudio de 2 minuts criticant el dinar familiar... al propi grup de la família! Què fas?' },
    options: [
      { ca: 'Esborrar-lo en 0,3 segons i fingir que t’han hackejat' },
      { ca: 'Enviar 15 stickers de gats perquè quedi enterrat' },
      { ca: 'Trucar a la iaia plorant i comprar-li unes postres' },
      { ca: 'Sortir del grup i comprar un bitllet cap a Menorca' }
    ]
  },
  {
    id: 'rx10',
    spice: 'vermut',
    prompt: { ca: 'El cambrer porta les braves i només queda l’última patata, la més cruixent i plena de salsa. Quin és el teu estil?' },
    options: [
      { ca: 'Preguntar "la vol algú?" mentre ja la tinc punxada' },
      { ca: 'Partir-la en quatre trossets microscòpics per educació' },
      { ca: 'Deixar-la intacta 20 minuts per vergonya catalana' },
      { ca: 'Distreure tothom assenyalant el cel i cruspir-me-la' }
    ]
  },
  {
    id: 'rx11',
    spice: 'correfoc',
    prompt: { ca: 'Quedes per fer un cafè tranquil un dimarts i un amic diu "anem només una horeta a la Festa Major". Què fas?' },
    options: [
      { ca: 'Dir "només una!" i acabar esmorzant xurros a les 7 AM' },
      { ca: 'Posar-me alarma a les 23:30 i fugir sense acomiadar-me' },
      { ca: 'Acceptar només si em prometen que hi ha barres barates' },
      { ca: 'Sacrificar el dimecres a la feina amb orgull' }
    ]
  },
  {
    id: 'rx12',
    spice: 'raval',
    prompt: { ca: 'T’equivoques de persona en un xat i envies una foto molt compromesa al teu propietari del pis. Reacció?' },
    options: [
      { ca: 'Escriure "això era per la teva oferta de baixar el lloguer"' },
      { ca: 'Fer les maletes aquesta mateixa nit sense mirar enrere' },
      { ca: 'Fingir que és art conceptual i no parlar-ne mai més' },
      { ca: 'Enviar-li un àudio demanant perdó entre rialles nervioses' }
    ]
  },
  {
    id: 'rx13',
    spice: 'vermut',
    prompt: { ca: 'Un amic t’ensenya el seu nou tall de cabells i sembla un bolet atòmic. Et pregunta "què tal?". Què dius?' },
    options: [
      { ca: '"Uau, que atrevit! Em recorda molt a Berlín!"' },
      { ca: 'Dir la veritat cruel entre riures perquè som amics' },
      { ca: 'Canviar de tema preguntant si vol una cervesa' },
      { ca: 'Regalar-li una barretina perquè la porti fins al juny' }
    ]
  },
  {
    id: 'rx14',
    spice: 'correfoc',
    prompt: { ca: 'Trobes 100 € a terra davant d’un bar ple de gent i ningú se n’ha adonat. Què fas en els pròxims 5 segons?' },
    options: [
      { ca: 'Convidar tota la colla a ronda doble immediatament' },
      { ca: 'Pisar-los discretament, cordar-me la sabata i desaparèixer' },
      { ca: 'Preguntar en veu alta "algú ha perdut un bitllet?" (fluixet)' },
      { ca: 'Guardar-los per pagar el pròxim sopar i quedar com un rei' }
    ]
  },
  {
    id: 'rx15',
    spice: 'raval',
    prompt: { ca: 'T’obliguen a fer un karaoke davant de 200 desconeguts a les 3 AM. Quina és la teva estratègia?' },
    options: [
      { ca: 'Donar-ho tot amb un himne de Txarango o Oques Grasses' },
      { ca: 'Cantar tan malament a propòsit que sembli comèdia' },
      { ca: 'Arrossegar tres amics a l’escenari perquè passin vergonya junts' },
      { ca: 'Simular afonia sobtada i fer només els cors amb palmes' }
    ]
  },
  {
    id: 'rx16',
    spice: 'vermut',
    prompt: { ca: 'A la taula del costat uns turistes suquen pa amb tomàquet dins la sangria. Com actues?' },
    options: [
      { ca: 'Gravar-ho d’amagat per enviar-ho a tots els grups' },
      { ca: 'Mirar-los fixament amb cara de decepció històrica' },
      { ca: 'Apropar-m’hi amablement a donar-los una classe exprés' },
      { ca: 'Demanar una altra ronda i riure fins plorar' }
    ]
  }
];

export const ROUND_HEADLINES_DB = {
  caganer_bullseye: [
    'DIANA DE CAGANER! TELEPATIA PURA!',
    'CLAVAT AL MIL·LÍMETRE! QUINA COLLA!',
    'BRODAT! LLEGIU LA MENT COM UN LLIBRE!'
  ],
  caganer_close: [
    'BON SENY! PROU A PROP!',
    'FREGANT LA DIANA! CASTELL AMUNT!',
    'NO ESTÀ GENS MALAMENT, COLLA!'
  ],
  caganer_miss: [
    'DESCONCERT TOTAL! EL CASTELL TREMOLA!',
    'NI A PROP! US CAL UN ALTRE VERMUT!',
    'AQUESTA PISTA NO L’HA ENTÈS NI EL TIÓ!'
  ],
  coartada_perfect: [
    'COARTADA IMPECABLE! CAS ARXIVAT!',
    'MENTIDERS PROFESSIONALS! L’INSPECTOR APLAUDEIX!',
    'HISTÒRIA QUADRADÍSSIMA! NINGÚ SOSPITA RES!'
  ],
  coartada_pass: [
    'L’INSPECTOR S’HO HA EMPASSAT PELS PÈLS!',
    'SALVATS PER LA CAMPANA! COARTADA VÀLIDA!',
    'UNA MICA TREMOLOSA, PERÒ HA COLAT!'
  ],
  coartada_fail: [
    'COARTADA ENSAFONADA! US HEU DELATAT!',
    'CADA U HA DIT LA SEVA! CAP AL CALABÓS!',
    'CONTRADICCIONS PER TOT ARREU!'
  ],
  tio_win: [
    'EL TIÓ HA CAGAT TORRÓ D’OR!',
    'CAOS CONTROLAT! QUINS CRITS MÉS GLORIOSOS!',
    'SINCRONIA DE FESTA MAJOR! TIÓ SUPERAT!'
  ],
  tio_pinya_win: [
    'PINYA LEGENDÀRIA! TIÓ SUPERAT!',
    'FORÇA, EQUILIBRI I CRITS! TORRÓ PER TOTHOM!'
  ],
  tio_survive: [
    'HEU SOBREVISCUT AL CAOS DEL TIÓ!',
    'PELS PÈLS, PERÒ EL TIÓ HA CAGAT!'
  ],
  tio_fail: [
    'EL TIÓ HA CAGAT CARBÓ!',
    'MASSA CRITS I POCS BOTONS! CARBÓ PUR!'
  ],
  rauxa_perfect: [
    'CONEIXEU LA COLLA QUE FA POR!',
    'ENCERT ABSOLUT! NO TENIU SECRETS!',
    'CLAVAT! US CONEIXEU MILLOR QUE LA IAIA!'
  ],
  rauxa_pass: [
    'BONA LECTURA DEL PERSONATGE!',
    'LA MAJORIA HO HA VIST VENIR!'
  ],
  rauxa_fail: [
    'DESCOBERTS! NO US CONEIXEU GENS!',
    'SORPRESA TOTAL! NINGÚ S’HO ESPERAVA!'
  ]
};
