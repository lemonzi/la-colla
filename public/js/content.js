/**
 * Bilingual (English + Catalan) content decks, personas, and UI copy for LA COLLA.
 * Authentic Catalan Festa Major culture (seny & rauxa) with cheeky, edgy party humor.
 */

export const AVATARS = [
  { id: 'diable', name: { en: 'Diable', ca: 'Diable' }, color: '#E05A2B' },
  { id: 'caganer', name: { en: 'Caganer', ca: 'Caganer' }, color: '#C82333' },
  { id: 'tio', name: { en: 'Caga Tió', ca: 'Caga Tió' }, color: '#D48C2E' },
  { id: 'enxaneta', name: { en: 'Enxaneta', ca: 'Enxaneta' }, color: '#2A6F97' },
  { id: 'drac', name: { en: 'El Drac', ca: 'El Drac' }, color: '#2E8B57' },
  { id: 'porro', name: { en: 'El Porró', ca: 'El Porró' }, color: '#8E3B63' },
  { id: 'calcot', name: { en: 'Calçot', ca: 'Calçot' }, color: '#6A994E' },
  { id: 'iaia', name: { en: 'La Iaia', ca: 'La Iaia' }, color: '#B56576' }
];

export const BOT_ROSTER = [
  { id: 'bot_laia', name: 'Laia', avatar: 'diable', isBot: true },
  { id: 'bot_oriol', name: 'Oriol', avatar: 'caganer', isBot: true },
  { id: 'bot_nuria', name: 'Núria', avatar: 'enxaneta', isBot: true }
];

export const SPICE_LEVELS = [
  {
    id: 'vermut',
    label: { en: 'Vermut', ca: 'Vermut' },
    tagline: { en: 'Cheeky terrace banter', ca: 'Pica-pica picantó' }
  },
  {
    id: 'correfoc',
    label: { en: 'Correfoc', ca: 'Correfoc' },
    tagline: { en: 'Sparks, scandals & chaos', ca: 'Espurnes, escàndol i caos' }
  },
  {
    id: 'raval',
    label: { en: 'Raval 4 AM', ca: 'Raval 4 AM' },
    tagline: { en: 'Unhinged adult party edge', ca: 'Rauxa sense frens' }
  }
];

export const MODE_META = {
  caganer: {
    id: 'caganer',
    icon: 'caganer',
    title: { en: 'El Caganer Amagat', ca: 'El Caganer Amagat' },
    subtitle: {
      en: 'One player sees the hidden Rauxa target & drops an edgy clue. The crew steers the Porró Dial together.',
      ca: 'Un jugador veu l’objectiu secret de Rauxa i deixa anar una pista picant. La colla ajusta el Dial del Porró.'
    }
  },
  coartada: {
    id: 'coartada',
    icon: 'drac',
    title: { en: 'Coartada de Festa Major', ca: 'Coartada de Festa Major' },
    subtitle: {
      en: 'Each phone holds DIFFERENT secret clues to your crew’s scandal. Stitch one alibi aloud, then match answers under interrogation!',
      ca: 'Cada mòbil té pistes secretes DIFERENTS del vostre escàndol. Inventeu una coartada en veu alta i coincidiu davant l’interrogatori!'
    }
  },
  tio: {
    id: 'tio',
    icon: 'tio',
    title: { en: 'Caga Tió! Blitz', ca: 'Caga Tió! Blitz' },
    subtitle: {
      en: 'Your screen shows orders meant for SOMEONE ELSE’S phone! Shout fast, flip switches, and hold PINYA together!',
      ca: 'La teva pantalla mostra ordres per al mòbil d’UN ALTRE! Crideu fort, toqueu botons i aguanteu la PINYA junts!'
    }
  },
  rauxa: {
    id: 'rauxa',
    icon: 'porro',
    title: { en: 'Veritat o Rauxa', ca: 'Veritat o Rauxa' },
    subtitle: {
      en: 'One friend is in the Hot Seat with an edgy Catalan dilemma. Roast them, debate aloud, and predict their real move!',
      ca: 'Un amic passa pel Foc amb un dilema ben bèstia. Debatiu en veu alta i endevineu què faria de veritat!'
    }
  }
};

export const CAGANER_SPECTRUMS = [
  {
    id: 'sp1',
    spice: 'vermut',
    left: { en: 'Grandma approves at Sunday calçotada', ca: 'La iaia t’aplaudeix a la calçotada' },
    right: { en: 'Instant exile from Catalonia', ca: 'Exili immediat de Catalunya' },
    hints: {
      en: ['Asking for ketchup with calçots', 'Ordering paella at 10 PM on La Rambla', 'Pouring wine from the porró without spilling'],
      ca: ['Demanar quètxup pels calçots', 'Demanar paella congelada a la Rambla', 'Beure a galet sense tacar-te']
    }
  },
  {
    id: 'sp2',
    spice: 'correfoc',
    left: { en: 'Pure Catalan Seny (calm & sensible)', ca: 'Seny català impecable' },
    right: { en: 'Unhinged 4 AM Festa Major Rauxa', ca: 'Rauxa desfermada a les 4 AM' },
    hints: {
      en: ['Going home after one vermut', 'Climbing a lamppost during a Correfoc', 'Starting a human tower in a kebab shop'],
      ca: ['Tornar a casa després d’un vermut', 'Pujar a un fanal en ple Correfoc', 'Fer un pilar de 4 dins un kebab']
    }
  },
  {
    id: 'sp3',
    spice: 'correfoc',
    left: { en: 'Cute flex on a first date in El Born', ca: 'Detall top en una primera cita al Born' },
    right: { en: 'Red flag worse than Rodalies R2', ca: 'Bandera vermella pitjor que Rodalies' },
    hints: {
      en: ['Splitting a €2.50 coffee on Bizum', 'Bringing your own fuet to the movies', 'Talking about your ex at Tibidabo'],
      ca: ['Fer un Bizum d’1,80 € pel cafè', 'Portar el teu propi fuet al cine', 'Parlar del teu ex mirant el Tibidabo']
    }
  },
  {
    id: 'sp4',
    spice: 'vermut',
    left: { en: 'Harmless tourist guiri mistake', ca: 'Errada innocent de guiri' },
    right: { en: 'Crime against Mediterranean civilization', ca: 'Crim contra la civilització mediterrània' },
    hints: {
      en: ['Wearing socks with sandals on Barceloneta', 'Calling cava "Spanish prosecco"', 'Eating patatas bravas with a fork & knife'],
      ca: ['Mitjons amb xancletes a la Barceloneta', 'Dir-li "xampany barat" al cava', 'Menjar braves amb forquilla i ganivet']
    }
  },
  {
    id: 'sp5',
    spice: 'correfoc',
    left: { en: 'Wholesome Christmas pessebre energy', ca: 'Esperit tendre de pessebre' },
    right: { en: 'Putting your boss’s face on the Caganer', ca: 'Posar la cara del teu cap al Caganer' },
    hints: {
      en: ['Hiding the Caganer behind moss', 'Singing Caga Tió way too aggressively', 'Gifting a lump of coal to your landlord'],
      ca: ['Amagar el Caganer darrere la molsa', 'Estomacar el Tió com si et degués diners', 'Regalar carbó al teu propietari']
    }
  },
  {
    id: 'sp6',
    spice: 'raval',
    left: { en: 'Forgivable white lie to your colla', ca: 'Mentida pietosa a la colla' },
    right: { en: 'Texting your toxic ex mid-Correfoc', ca: 'Escriure al teu ex tòxic en ple Correfoc' },
    hints: {
      en: ['Saying "I’m 5 mins away" from the shower', 'Ghosting brunch after swearing you’re sober', 'Making out with your roommate’s cousin'],
      ca: ['Dir "ja arribo" encara a la dutxa', 'Desaparèixer a la francesa a les 2 AM', 'Embolicar-te amb el cosí del company de pis']
    }
  },
  {
    id: 'sp7',
    spice: 'raval',
    left: { en: 'Classy rooftop cocktail in Eixample', ca: 'Còctel elegant a l’Eixample' },
    right: { en: 'Drinking warm cava out of a traffic cone', ca: 'Beure cava calent d’un con d’obra' },
    hints: {
      en: ['Sneaking a porró into a techno club', 'Taking a "tactical nap" on a plaza bench', 'Doing karaoke barefoot in Gràcia'],
      ca: ['Colar un porró a Razzmatazz', 'Fer una migdiada tàctica en un banc', 'Cantar karaoke descalç a Gràcia']
    }
  },
  {
    id: 'sp8',
    spice: 'raval',
    left: { en: 'Slightly spicy sobremesa gossip', ca: 'Xafarderia suau de sobretaula' },
    right: { en: 'Nuclear secret that destroys the group chat', ca: 'Secret nuclear que rebenta el grup de WhatsApp' },
    hints: {
      en: ['Admitting you hate your friend’s partner', 'Confessing who broke the Airbnb sofa', 'Accidentally sending a screenshot to the person'],
      ca: ['Confessar qui va trencar el sofà de l’Airbnb', 'Enviar una captura al grup equivocat', 'Admetre que mai t’ha agradat el pa amb tomàquet']
    }
  },
  {
    id: 'sp9',
    spice: 'vermut',
    left: { en: 'Peak Catalan thriftiness (la pela és la pela)', ca: 'Estalvi català nivell màster' },
    right: { en: 'Reckless billionaire yacht energy', ca: 'Malbaratament de iot a Port Vell' },
    hints: {
      en: ['Stealing extra sugar packets from the bar', 'Tipping €20 for a €3 vermut', 'Splitting a single croqueta in four'],
      ca: ['Emportar-te els sobres de sucre del bar', 'Deixar 20 € de propina per un vermut', 'Partir una croqueta en quatre trossos']
    }
  },
  {
    id: 'sp10',
    spice: 'correfoc',
    left: { en: 'Mildly chaotic Tuesday in Barcelona', ca: 'Dimarts normalet a Barcelona' },
    right: { en: 'Headline on TV3 evening news', ca: 'Titular del Telenotícies Vespre' },
    hints: {
      en: ['A seagull stealing your entire bocadillo', 'Riding a Bicing bike down Montjuïc with no hands', 'Replacing a museum statue with a giant Caganer'],
      ca: ['Una gavina robant-te el fuet sencer', 'Baixar Montjuïc en Bicing sense mans', 'Canviar una estàtua per un Caganer gegant']
    }
  }
];

export const COARTADA_CASES = [
  {
    id: 'case_tio',
    spice: 'vermut',
    headline: {
      en: 'EXTRA: GIANT CAGA TIÓ VANISHES FROM PLAÇA SANT JAUME!',
      ca: 'ÚLTIMA HORA: DESAPAREIX EL TIÓ GEGANT DE PLAÇA SANT JAUME!'
    },
    brief: {
      en: 'Police found your colla sweating near a van smelling of cinnamon and cava. Stitch your story together before the cross-exam!',
      ca: 'La policia us ha enxampat suant al costat d’una furgoneta amb olor de cava i canyella. Inventeu la coartada!'
    },
    clues: [
      { en: 'Secret clue: You claim the log "needed urgent veterinary care."', ca: 'Pista secreta: Digueu que el tió necessitava "urgències veterinàries".' },
      { en: 'Secret clue: Your alibi blames a suspicious guy named Jordi from Gràcia.', ca: 'Pista secreta: Doneu la culpa a un tal Jordi de Gràcia.' },
      { en: 'Secret clue: Insist you were only carrying a leaky porró of vermut.', ca: 'Pista secreta: Insistiu que només portàveu un porró que degotava.' },
      { en: 'Secret clue: The getaway vehicle was three linked Bicing bikes.', ca: 'Pista secreta: El vehicle de fugida eren tres Bicing lligades.' },
      { en: 'Secret clue: Swear it happened at 03:17 AM right after the kebab closed.', ca: 'Pista secreta: Jureu que eren les 03:17 AM en tancar el kebab.' },
      { en: 'Secret clue: Claim you thought it was a free IKEA shelf.', ca: 'Pista secreta: Digueu que pensàveu que era un moble gratis d’IKEA.' }
    ],
    questions: [
      {
        q: { en: 'Why was your crew touching the municipal Caga Tió at 3 AM?', ca: 'Per què tocàveu el Tió municipal a les 3 de la matinada?' },
        options: [
          { en: 'Urgent wood-veterinary emergency', ca: 'Emergència veterinària de fusta' },
          { en: 'Thought it was a free IKEA shelf', ca: 'Pensàvem que era d’IKEA' },
          { en: 'Jordi from Gràcia dared us', ca: 'Ens va reptar en Jordi de Gràcia' },
          { en: 'It tried to bite us first', ca: 'Ens va mossegar primer' }
        ]
      },
      {
        q: { en: 'How were you planning to transport a 4-meter wooden log?', ca: 'Com pensàveu transportar un tronc de 4 metres?' },
        options: [
          { en: 'Three Bicing bikes duct-taped together', ca: 'Tres Bicing lligades amb cinta' },
          { en: 'Waiting for Rodalies R2 (still delayed)', ca: 'Esperant la Rodalies R2' },
          { en: 'Carrying it like a Castell pillar', ca: 'Portant-lo com un pilar casteller' },
          { en: 'Rolling it down Via Laietana', ca: 'Fent-lo rodar per Via Laietana' }
        ]
      },
      {
        q: { en: 'What was inside the suspicious backpack we confiscated?', ca: 'Què hi havia dins la motxilla sospitosa?' },
        options: [
          { en: 'A leaky porró & emergency olives', ca: 'Un porró que degota i olives' },
          { en: '4 kg of illegally spicy allioli', ca: '4 kg d’allioli il·legalment picant' },
          { en: 'Backup barretines for the crew', ca: 'Barretines de recanvi per la colla' },
          { en: 'Nothing, officer — pure seny', ca: 'Res, agent — pur seny català' }
        ]
      }
    ]
  },
  {
    id: 'case_rodalies',
    spice: 'correfoc',
    headline: {
      en: 'RODALIES R2 HALTS FOR 4 HOURS: SOMEONE UNPLUGGED THE STATION!',
      ca: 'RODALIES R2 ATURADA 4 HORES: ALGÚ HA DESENDOLLAT L’ESTACIÓ!'
    },
    brief: {
      en: 'To be fair, nobody noticed for the first 3 hours—but CCTV caught your crew near the breaker box with a giant speaker.',
      ca: 'Ningú ho va notar les primeres 3 hores, però les càmeres us van enxampar al quadre elèctric amb un altaveu gegant.'
    },
    clues: [
      { en: 'Secret clue: You needed power for a midnight rumba catalana DJ set.', ca: 'Pista secreta: Volíeu corrent per una sessió de rumba catalana.' },
      { en: 'Secret clue: Claim the train was already delayed since 2019.', ca: 'Pista secreta: Digueu que el tren ja portava retard des del 2019.' },
      { en: 'Secret clue: Blame a rogue pigeon wearing a barretina.', ca: 'Pista secreta: Culpeu un colom rebel amb barretina.' },
      { en: 'Secret clue: Say you were actually charging Grandma’s electric scooter.', ca: 'Pista secreta: Digueu que carregàveu el patinet de la iaia.' },
      { en: 'Secret clue: Your fake alibi location is "eating bravas in Sants."', ca: 'Pista secreta: La coartada diu que éreu "menjant braves a Sants".' },
      { en: 'Secret clue: Offer the inspector half a fuet as a peace offering.', ca: 'Pista secreta: Oferiu mig fuet a l’inspector com a suborn.' }
    ],
    questions: [
      {
        q: { en: 'What did you plug into the railway power socket?', ca: 'Què vau endollar al quadre elèctric de l’estació?' },
        options: [
          { en: 'A rumba catalana sound system', ca: 'Un equip de rumba catalana' },
          { en: 'Grandma’s turbo electric scooter', ca: 'El patinet turbo de la iaia' },
          { en: 'A portable calçot grill', ca: 'Una graella portàtil de calçots' },
          { en: 'It was a pigeon, not us!', ca: 'Va ser un colom, no nosaltres!' }
        ]
      },
      {
        q: { en: 'Where does your crew SWEAR you were at 11:45 PM?', ca: 'On jureu que era la colla a les 23:45?' },
        options: [
          { en: 'Critiquing patatas bravas in Sants', ca: 'Fent tast de braves a Sants' },
          { en: 'Stuck on another Rodalies train', ca: 'Atrapat en un altre Rodalies' },
          { en: 'Rehearsing a Castell in a basement', ca: 'Assajant un castell en un soterrani' },
          { en: 'Asleep like angels since 9 PM', ca: 'Dormint com angelets des de les 9' }
        ]
      },
      {
        q: { en: 'How do you try to smooth things over with the station chief?', ca: 'Com intenteu calmar el cap d’estació?' },
        options: [
          { en: 'Slide half a fuet across the desk', ca: 'Passar-li mig fuet per sota taula' },
          { en: 'Blame the 2019 timetable', ca: 'Culpar els horaris del 2019' },
          { en: 'Invite him to the next vermut', ca: 'Convidar-lo al pròxim vermut' },
          { en: 'Run yelling "VISCA LA FESTA!"', ca: 'Fugir cridant "VISCA LA FESTA!"' }
        ]
      }
    ]
  },
  {
    id: 'case_raval',
    spice: 'raval',
    headline: {
      en: 'SCANDAL IN THE BARRI GÒTIC: ROGUE CASTELL INSIDE A 24H BODEGA!',
      ca: 'ESCÀNDOL AL GÒTIC: CASTELL CLANDESTÍ DINS UNA BODEGA 24H!'
    },
    brief: {
      en: 'Three shelves of vermut fell, a ceiling fan lost a blade, and someone left a single shoe on the chandelier. Get your story straight!',
      ca: 'Tres prestatges de vermut per terra, un ventilador mort i una sabata al llum. Poseu-vos d’acord abans que entri el jutge!'
    },
    clues: [
      { en: 'Secret clue: Claim you were only reaching the top-shelf vintage olives.', ca: 'Pista secreta: Només volíeu arribar a les olives de dalt de tot.' },
      { en: 'Secret clue: Insist the shoe on the chandelier belongs to a ghost.', ca: 'Pista secreta: La sabata del llum és d’un fantasma gòtic.' },
      { en: 'Secret clue: Say a rogue Correfoc spark startled the base (pinya).', ca: 'Pista secreta: Una espurna de Correfoc va espantar la pinya.' },
      { en: 'Secret clue: Swear nobody had more than "two respectful vermuts."', ca: 'Pista secreta: Ningú havia begut més de "dos vermuts prudents".' },
      { en: 'Secret clue: Blame a mysterious influencer filming a TikTok.', ca: 'Pista secreta: La culpa és d’un influencer fent un TikTok.' },
      { en: 'Secret clue: Offer to pay damages exclusively in 5-cent coins.', ca: 'Pista secreta: Oferiu pagar els danys en monedes de 5 cèntims.' }
    ],
    questions: [
      {
        q: { en: 'Why was your friend standing on two shoulders inside a tiny bodega?', ca: 'Per què hi havia algú a coll-i-be dins una bodega minúscula?' },
        options: [
          { en: 'Reaching top-shelf vintage olives', ca: 'Per agafar les olives del prestatge alt' },
          { en: 'Dodging a stray Correfoc spark', ca: 'Esquivant una espurna de Correfoc' },
          { en: 'Forced by a reckless TikToker', ca: 'Obligats per un TikToker boig' },
          { en: 'Spontaneous cultural heritage', ca: 'Patrimoni cultural espontani' }
        ]
      },
      {
        q: { en: 'Whose sneaker is currently spinning on the ceiling fan?', ca: 'De qui és la vamba que gira al ventilador?' },
        options: [
          { en: 'A 14th-century Barri Gòtic ghost', ca: 'D’un fantasma del segle XIV' },
          { en: 'Nobody’s — it’s modern art', ca: 'De ningú — és art modern' },
          { en: 'The Enxaneta lost grip', ca: 'L’Enxaneta va perdre tracció' },
          { en: 'It was already there when we arrived', ca: 'Ja hi era quan vam arribar' }
        ]
      },
      {
        q: { en: 'Exactly how much had the colla drunk beforehand?', ca: 'Exactament quant havia begut la colla abans?' },
        options: [
          { en: 'Two respectful, artisanal vermuts', ca: 'Només dos vermuts artesanals' },
          { en: 'Strictly sparkling Vichy Catalán', ca: 'Només Vichy Catalán, ho jurem' },
          { en: 'One shared porró (bottomless)', ca: 'Un porró compartit (sense fons)' },
          { en: 'We plead the Caganer Fifth', ca: 'Ens acollim al silenci del Caganer' }
        ]
      }
    ]
  },
  {
    id: 'case_calcot',
    spice: 'correfoc',
    headline: {
      en: 'ROOFTOP CALÇOTADA TRIGGERS 4 FIRE TRUCKS IN EIXAMPLE!',
      ca: 'CALÇOTADA CLANDESTINA AL TERRAT MOBILITZA 4 CAMIONS DE BOMBERS!'
    },
    brief: {
      en: 'You smoked out six blocks of luxury apartments with 300 charred onions and homemade romesco. The landlord is furious!',
      ca: 'Heu fumat sis illes de pisos de luxe amb 300 calçots i romesco casolà. El propietari treu foc pels queixals!'
    },
    clues: [
      { en: 'Secret clue: Claim it was an "artisanal aromatherapy fog machine."', ca: 'Pista secreta: Digueu que era "aromateràpia artesanal".' },
      { en: 'Secret clue: Swear the firefighters stayed for two plates of romesco.', ca: 'Pista secreta: Els bombers es van quedar a menjar romesco.' },
      { en: 'Secret clue: Blame the downstairs neighbor’s artisanal incense.', ca: 'Pista secreta: La culpa és de l’encens del veí de baix.' },
      { en: 'Secret clue: Say the bibs were "mandatory safety PPE."', ca: 'Pista secreta: Els pitets eren "equip de seguretat homologat".' },
      { en: 'Secret clue: Claim you were filming a Michelin documentary.', ca: 'Pista secreta: Estàveu rodant un documental Michelin.' },
      { en: 'Secret clue: Hide the remaining 80 calçots in the bathtub.', ca: 'Pista secreta: Els 80 calçots que sobren són a la banyera.' }
    ],
    questions: [
      {
        q: { en: 'What caused the massive plume of smoke visible from Montserrat?', ca: 'Què va provocar la columna de fum visible des de Montserrat?' },
        options: [
          { en: 'Artisanal aromatherapy diffuser', ca: 'Difusor d’aromateràpia artesanal' },
          { en: 'Downstairs neighbor’s cheap incense', ca: 'L’encens barat del veí de baix' },
          { en: 'Michelin documentary special effects', ca: 'Efectes especials d’un documental' },
          { en: 'Just a tiny toaster mishap', ca: 'Un petit ensurt amb la torradora' }
        ]
      },
      {
        q: { en: 'Why was everyone wearing stained paper bibs and black gloves?', ca: 'Per què portàveu tots pitets tacats i guants negres?' },
        options: [
          { en: 'Mandatory rooftop safety PPE', ca: 'Equip de seguretat homologat' },
          { en: 'Avant-garde Barcelona fashion', ca: 'Moda avantguardista barcelonina' },
          { en: 'Experimental finger painting', ca: 'Pintura experimental amb dits' },
          { en: 'Uniform for our secret society', ca: 'Uniforme de la nostra societat secreta' }
        ]
      },
      {
        q: { en: 'Where are the remaining 80 contraband calçots right now?', ca: 'On són ara mateix els 80 calçots de contraban?' },
        options: [
          { en: 'Chilling calmly in the bathtub', ca: 'Reposant a la banyera' },
          { en: 'Eaten by the fire department', ca: 'Se’ls han menjat els bombers' },
          { en: 'Disguised as houseplants', ca: 'Disfressats de plantes d’interior' },
          { en: 'What calçots? Never heard of them', ca: 'Quins calçots? No sé de què parla' }
        ]
      }
    ]
  }
];

export const TIO_CONTROLS = [
  { id: 'bateja', type: 'tap', label: { en: 'BATEJA EL TIÓ', ca: 'BATEJA EL TIÓ' }, verb: { en: 'SMACK THE TIÓ!', ca: 'CLAVA COP AL TIÓ!' }, color: '#D48C2E' },
  { id: 'porro_ang', type: 'slider', min: 1, max: 5, label: { en: 'PORRÓ ANGLE', ca: 'ANGLE PORRÓ' }, verb: { en: 'SET PORRÓ ANGLE TO {v}!', ca: 'POSA ANGLE PORRÓ AL {v}!' }, color: '#8E3B63' },
  { id: 'allioli', type: 'toggle', label: { en: 'TURBO ALLIOLI', ca: 'TURBO ALLIOLI' }, verb: { en: 'FLIP TURBO ALLIOLI {v}!', ca: 'POSA TURBO ALLIOLI {v}!' }, color: '#F4B942' },
  { id: 'correfoc', type: 'slider', min: 1, max: 5, label: { en: 'CORREFOC SPARKS', ca: 'ESPURNES FOC' }, verb: { en: 'CRANK SPARKS TO {v}!', ca: 'PUJA ESPURNES AL {v}!' }, color: '#E05A2B' },
  { id: 'guiri', type: 'toggle', label: { en: 'SILENCE GUIRI', ca: 'SILENCIA GUIRI' }, verb: { en: 'SWITCH SILENCE GUIRI {v}!', ca: 'POSA SILENCIA GUIRI {v}!' }, color: '#2A6F97' },
  { id: 'caganer_hide', type: 'toggle', label: { en: 'HIDE CAGANER', ca: 'AMAGA CAGANER' }, verb: { en: 'SET HIDE CAGANER {v}!', ca: 'POSA AMAGA CAGANER {v}!' }, color: '#C82333' },
  { id: 'rodalies', type: 'tap', label: { en: 'BLAME RODALIES', ca: 'CULPA RODALIES' }, verb: { en: 'HIT BLAME RODALIES!', ca: 'PREM CULPA RODALIES!' }, color: '#E05A2B' },
  { id: 'gralla', type: 'slider', min: 1, max: 5, label: { en: 'GRALLA VOLUME', ca: 'VOLUM GRALLA' }, verb: { en: 'SET GRALLA VOLUME TO {v}!', ca: 'POSA VOLUM GRALLA AL {v}!' }, color: '#2E8B57' },
  { id: 'cava', type: 'tap', label: { en: 'POP THE CAVA', ca: 'OBRE EL CAVA' }, verb: { en: 'TAP POP THE CAVA!', ca: 'PREM OBRE EL CAVA!' }, color: '#F4B942' },
  { id: 'iaia', type: 'toggle', label: { en: 'BLOCK LA IAIA', ca: 'BLOQUEJA IAIA' }, verb: { en: 'TOGGLE BLOCK LA IAIA {v}!', ca: 'POSA BLOQUEJA IAIA {v}!' }, color: '#B56576' },
  { id: 'braves', type: 'slider', min: 1, max: 5, label: { en: 'BRAVES SPICE', ca: 'PICANT BRAVES' }, verb: { en: 'SET BRAVES SPICE TO {v}!', ca: 'POSA PICANT BRAVES AL {v}!' }, color: '#C82333' },
  { id: 'fuet', type: 'tap', label: { en: 'SLICE THE FUET', ca: 'TALLA EL FUET' }, verb: { en: 'TAP SLICE THE FUET!', ca: 'PREM TALLA EL FUET!' }, color: '#D48C2E' },
  { id: 'vermut_tap', type: 'tap', label: { en: 'REFILL VERMUT', ca: 'OMPLE VERMUT' }, verb: { en: 'HIT REFILL VERMUT!', ca: 'PREM OMPLE VERMUT!' }, color: '#8E3B63' },
  { id: 'castell_lock', type: 'toggle', label: { en: 'TIGHTEN FAIXA', ca: 'APRETA FAIXA' }, verb: { en: 'SET TIGHTEN FAIXA {v}!', ca: 'POSA APRETA FAIXA {v}!' }, color: '#2A6F97' },
  { id: 'romesco', type: 'slider', min: 1, max: 5, label: { en: 'ROMESCO DRIP', ca: 'DOSI ROMESCO' }, verb: { en: 'SET ROMESCO DRIP TO {v}!', ca: 'POSA ROMESCO AL {v}!' }, color: '#E05A2B' }
];

export const RAUXA_DILEMMAS = [
  {
    id: 'rx1',
    spice: 'vermut',
    prompt: {
      en: 'You drop a charred calçot straight into your boss’s gin-tonic at a fancy Eixample terrace. What is your actual move?',
      ca: 'Et cau un calçot socarrimat dins el gin-tònic del teu cap en una terrassa pija de l’Eixample. Què fas de veritat?'
    },
    options: [
      { en: 'Fish it out with fingers & eat it to assert dominance', ca: 'Pescar-lo amb els dits i menjar-te’l amb dignitat' },
      { en: 'Call it "avant-garde smoked garnish" & toast', ca: 'Dir que és "alta cuina fumada" i brindar' },
      { en: 'Fake a Rodalies emergency & flee immediately', ca: 'Fingir una urgència de Rodalies i fugir' },
      { en: 'Blame a passing seagull with a straight face', ca: 'Culpar una gavina imaginària sense riure' }
    ]
  },
  {
    id: 'rx2',
    spice: 'correfoc',
    prompt: {
      en: 'Someone in the group chat suggests a "quick €8 vermut" that turns into a €190 bill. You only had one olive and a soda. What do you do?',
      ca: 'Algú proposa "un vermutet ràpid" i el compte puja a 190 €. Tu només has pres una oliva i una aigua. Què fas?'
    },
    options: [
      { en: 'Channel ancient Catalan seny & audit the receipt line by line', ca: 'Activar el seny ancestral i auditar el tiquet línia per línia' },
      { en: 'Pay equally while silently plotting revenge for 3 years', ca: 'Pagar a parts iguals però guardar rancor 3 anys' },
      { en: 'Order 2 emergency cocktails right now to break even', ca: 'Demanar 2 còctels d’emergència per amortitzar' },
      { en: 'Vanish to the bathroom until someone else taps their card', ca: 'Desaparèixer al lavabo fins que algú passi la targeta' }
    ]
  },
  {
    id: 'rx3',
    spice: 'correfoc',
    prompt: {
      en: 'At a Festa Major Correfoc, a devil’s spark lands directly on your favorite jacket right in front of your crush. Your reaction?',
      ca: 'En ple Correfoc, una espurna et crema la jaqueta preferida davant del teu crush. Com reacciones?'
    },
    options: [
      { en: 'Act unbothered while quietly smoldering like a calçot', ca: 'Fer-te el dur mentre fas fum com un calçot' },
      { en: 'Dramatically rip the jacket off for maximum cinema', ca: 'Treure’t la jaqueta en pla pel·lícula èpica' },
      { en: 'Pour your warm beer on yourself & call it baptism', ca: 'Tirar-te la cervesa per sobre i dir que és un bateig' },
      { en: 'Scream in falsetto & sprint behind a stranger', ca: 'Cridar en falset i amagar-te darrere un desconegut' }
    ]
  },
  {
    id: 'rx4',
    spice: 'raval',
    prompt: {
      en: 'It’s 4:15 AM in Raval. You bump into your ex holding hands with a tourist wearing an "I ♥ Sangria" bucket hat. Your move?',
      ca: 'Són les 4:15 AM al Raval. Et creues el teu ex agafat de la mà d’un guiri amb barret d’"I ♥ Sangria". Què fas?'
    },
    options: [
      { en: 'Greet them warmly in loud Catalan so the tourist panics', ca: 'Saludar en català tancat perquè el guiri suï' },
      { en: 'Pretend to be a mysterious local tour guide & charge €20', ca: 'Fingir ser guia turístic misteriós i cobrar 20 €' },
      { en: 'Duck into the nearest kebab & stress-eat falafel', ca: 'Entrar al kebab més proper a ofegar penes' },
      { en: 'Take a shameless selfie with them for the group chat', ca: 'Fer-te una selfie sense vergonya pel grup de WhatsApp' }
    ]
  },
  {
    id: 'rx5',
    spice: 'raval',
    prompt: {
      en: 'You wake up after La Mercè with a traffic cone, a single barretina, and a mysterious €45 Bizum from "El Drac." What’s your first text?',
      ca: 'Et despertes després de la Mercè amb un con d’obra, una barretina i un Bizum de 45 € d’"El Drac". Què escrius primer?'
    },
    options: [
      { en: '"Nobody talk to police until we sync alibis"', ca: '"Ningú parli amb la policia fins tenir coartada"' },
      { en: '"Keep the €45, ask zero questions, repeat Friday"', ca: '"Em quedo els 45 €, zero preguntes, repetim divendres"' },
      { en: '"Which one of you let me climb the lamppost?"', ca: '"Qui de vosaltres em va deixar pujar al fanal?"' },
      { en: '"Tell my mom I moved to Andorra"', ca: '"Digueu a ma mare que m’he mudat a Andorra"' }
    ]
  },
  {
    id: 'rx6',
    spice: 'vermut',
    prompt: {
      en: 'Someone hands you a full porró of red wine at a crowded party while wearing a brand-new white shirt. What happens next?',
      ca: 'Et passen un porró ple de vi negre mentre portes camisa blanca nova i tothom mira. Què passa?'
    },
    options: [
      { en: 'Full arm extension—glory or laundry ruin!', ca: 'Braç estirat al màxim: glòria o tintoreria!' },
      { en: 'Fake a polite cough & pass it straight to the bravest friend', ca: 'Fingir una tos educada i passar-lo al del costat' },
      { en: 'Drink from 2 cm away like a coward & accept the boos', ca: 'Beure a 2 cm com un covard i assumir els xiulets' },
      { en: 'Pour it into a cup & watch Catalonia weep', ca: 'Abocar-lo en un got i fer plorar Catalunya' }
    ]
  },
  {
    id: 'rx7',
    spice: 'raval',
    prompt: {
      en: 'Your friend’s new partner says "Barcelona is cute, basically just beach Madrid." The table goes dead silent. What do you say?',
      ca: 'La nova parella d’un amic diu "Barcelona és mona, com un Madrid amb platja". Silenci sepulcral. Què deixes anar?'
    },
    options: [
      { en: 'Launch a 20-minute TED Talk starting in the year 988', ca: 'Engegar una TED Talk de 20 minuts començant l’any 988' },
      { en: 'Smile icily & silently revoke their allioli privileges', ca: 'Somriure geladament i retirar-los l’allioli' },
      { en: 'Burst out laughing & pour them a double vermut for bravery', ca: 'Esclatar a riure i servir-los un vermut doble per valents' },
      { en: 'Whisper "blink twice if you need an extraction" to your friend', ca: 'Xiuxiuejar "parpelleja dos cops si vols rescat" al teu amic' }
    ]
  },
  {
    id: 'rx8',
    spice: 'correfoc',
    prompt: {
      en: 'You are secretly appointed to design the official Caganer of this friend group. Whose embarrassing moment do you immortalize?',
      ca: 'Et nomenen escultor oficial del Caganer d’aquesta colla. Quin moment immortalitzes?'
    },
    options: [
      { en: 'The friend who is perpetually 40 minutes late with an iced latte', ca: 'Qui arriba sempre 40 minuts tard amb cafè a la mà' },
      { en: 'The friend who says "just one drink" and closes the club', ca: 'Qui diu "només una copa" i tanca la discoteca' },
      { en: 'Myself—at least I get artistic control of my cheekbones', ca: 'Jo mateix—com a mínim controlo el meu bon perfil' },
      { en: 'A group Caganer of all of us trying to split a restaurant bill', ca: 'Un Caganer grupal intentant dividir un compte' }
    ]
  }
];

export const DEVIL_PACTS = [
  {
    en: 'PACTE DEL DIABLE: Everyone raises their imaginary (or real) porró and delivers a 5-second melodramatic Catalan soap-opera toast to reclaim 1 Barretina!',
    ca: 'PACTE DEL DIABLE: Tothom aixeca el porró (real o imaginari) i fa un brindis de telenovel·la catalana de 5 segons per recuperar 1 Barretina!'
  },
  {
    en: 'PACTE DEL DIABLE: The whole colla must speak with absurdly serious "BBC documentary narrator" voices for the entire next round!',
    ca: 'PACTE DEL DIABLE: Tota la colla ha de parlar amb veu seriosa de documental de natura durant tota la ronda següent!'
  },
  {
    en: 'PACTE DEL DIABLE: Point simultaneously at the friend most likely to survive a 4 AM Correfoc—that person invents the crew’s battle cry right now!',
    ca: 'PACTE DEL DIABLE: Assenyaleu alhora qui sobreviuria millor un Correfoc a les 4 AM: aquesta persona inventa el crit de guerra de la colla!'
  },
  {
    en: 'PACTE DEL DIABLE: Every player confesses their pettiest local hot take in 6 words or less—no defending yourself!',
    ca: 'PACTE DEL DIABLE: Cada jugador confessa la seva opinió més impopular en 6 paraules o menys, sense dret a rèplica!'
  },
  {
    en: 'PACTE DEL DIABLE: Strike a synchronized "Castell Pinya" huddle pose for 3 seconds while chanting "FORÇA, EQUILIBRI, VALOR I RAUXA!"',
    ca: 'PACTE DEL DIABLE: Feu una pinya castellera improvisada 3 segons cridant "FORÇA, EQUILIBRI, VALOR I RAUXA!"'
  }
];

export const COLLA_RANKS = [
  { minTier: 9, title: { en: 'LLEGENDES DE LA MERCÈ', ca: 'LLEGENDES DE LA MERCÈ' }, blurb: { en: 'Castell carregat i descarregat! Even La Iaia is cheering with a porró.', ca: 'Castell carregat i descarregat! Fins i tot la iaia aplaudeix amb un porró.' } },
  { minTier: 6, title: { en: 'DIABLES DE PRIMERA', ca: 'DIABLES DE PRIMERA' }, blurb: { en: 'Pure sparks and questionable decisions—Barcelona will talk about tonight.', ca: 'Espurnes i decisions dubtoses: Barcelona parlarà d’aquesta nit.' } },
  { minTier: 3, title: { en: 'SOBREMESA CAÒTICA', ca: 'SOBREMESA CAÒTICA' }, blurb: { en: 'A bit wobbly, mildly scandalous, still invited to the next calçotada.', ca: 'Una mica tremolosos, però encara convidats a la pròxima calçotada.' } },
  { minTier: 0, title: { en: 'LLENYA TOTAL!', ca: 'LLENYA TOTAL!' }, blurb: { en: 'The Castell collapsed into a pile of spilled vermut. Blame Rodalies and try again!', ca: 'El castell ha fet llenya entre vermut vessat. Culpeu Rodalies i torneu-hi!' } }
];

export const UI_STRINGS = {
  en: {
    appTitle: 'LA COLLA',
    appSub: 'Festa Major Chaos • Serverless QR P2P Party Co-op',
    yourName: 'Your nickname',
    pickPersona: 'Pick your persona',
    spiceLabel: 'Rauxa Spice',
    hostBtn: 'Host Colla (QR)',
    joinBtn: 'Join via QR',
    soloBtn: 'Instant Play (Solo / Bots)',
    passBtn: '1-Phone Party',
    tabDemoBtn: '2-Tab Sync Demo',
    howToPlay: 'Rules & P2P',
    roomLabel: 'COLLA',
    addFriendQr: '+ Add Friend via QR',
    scanAnswerBtn: 'Scan Friend’s Accept QR',
    startGame: 'Light the Correfoc!',
    waitingHost: 'Waiting for Host to start the Festa…',
    connectedPeers: 'Connected Crew',
    tierLabel: 'CASTELL',
    livesLabel: 'BARRETINES',
    heatLabel: 'ESCÀNDOL',
    roundLabel: 'ROUND',
    lockIn: 'Lock In',
    nextRound: 'Next Round',
    playAgain: 'Another Night!',
    backLobby: 'Back to Lobby',
    pactBtn: 'Accept Pacte del Diable (+1 Barretina)',
    copyCode: 'Copy Code',
    pasteCode: 'Paste Code',
    scanCamera: 'Scan with Camera',
    scanPhoto: 'Scan QR Photo',
    pinyaHold: 'PINYA! HOLD TOGETHER!'
  },
  ca: {
    appTitle: 'LA COLLA',
    appSub: 'Caos de Festa Major • Joc Cooperatiu P2P per QR',
    yourName: 'El teu sobrenom',
    pickPersona: 'Tria el teu personatge',
    spiceLabel: 'Nivell de Rauxa',
    hostBtn: 'Crear Colla (QR)',
    joinBtn: 'Unir-se per QR',
    soloBtn: 'Jugar Ara (Amb Bots)',
    passBtn: 'Festa en 1 Mòbil',
    tabDemoBtn: 'Demo 2 Pestanyes',
    howToPlay: 'Normes i P2P',
    roomLabel: 'COLLA',
    addFriendQr: '+ Afegir Amic per QR',
    scanAnswerBtn: 'Escaneja el QR d’Acceptació',
    startGame: 'Encén el Correfoc!',
    waitingHost: 'Esperant que l’amfitrió encengui la festa…',
    connectedPeers: 'La Colla Connectada',
    tierLabel: 'CASTELL',
    livesLabel: 'BARRETINES',
    heatLabel: 'ESCÀNDOL',
    roundLabel: 'RONDA',
    lockIn: 'Confirmar',
    nextRound: 'Següent Ronda',
    playAgain: 'Una Altra Nit!',
    backLobby: 'Tornar al Lobby',
    pactBtn: 'Acceptar Pacte del Diable (+1 Barretina)',
    copyCode: 'Copiar Codi',
    pasteCode: 'Enganxar Codi',
    scanCamera: 'Escanejar amb Càmera',
    scanPhoto: 'Escanejar Foto QR',
    pinyaHold: 'PINYA! AGUANTER JUNTS!'
  }
};

export function t(obj, lang = 'en') {
  if (!obj) return '';
  if (typeof obj === 'string') return obj;
  return obj[lang] || obj.en || obj.ca || '';
}

export function filterBySpice(items, spice) {
  const rank = { vermut: 0, correfoc: 1, raval: 2 };
  const maxRank = rank[spice] ?? 1;
  const eligible = items.filter((item) => (rank[item.spice] ?? 0) <= maxRank);
  return eligible.length > 0 ? eligible : items;
}
