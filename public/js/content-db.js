/**
 * Base de dades de contingut 100% en català per a LA COLLA.
 * Espectres del Caganer, casos de Coartada, controls del Caga Tió,
 * dilemes de Veritat o Rauxa i titulars aleatoris de ronda.
 *
 * Packs vàlids: 'barcelona' | 'girona' | 'banyoles' | 'costa_brava' | 'sobretaula' | 'festa' | 'nadal'
 */

export const CAGANER_SPECTRUMS_DB = [
  {
    id: 'sp1',
    spice: 'vermut',
    pack: 'sobretaula',
    left: { ca: 'Exili immediat de Catalunya' },
    right: { ca: 'La iaia t’aplaudeix a la calçotada' },
    hints: {
      ca: ['Demanar quètxup pels calçots', 'Demanar paella congelada a la Rambla', 'Beure a galet sense tacar-te']
    }
  },
  {
    id: 'sp2',
    spice: 'correfoc',
    pack: 'festa',
    left: { ca: 'Seny català impecable' },
    right: { ca: 'Rauxa desfermada a les 4 AM' },
    hints: {
      ca: ['Tornar a casa després d’un vermut', 'Pujar a un fanal en ple Correfoc', 'Fer un pilar de 4 dins un kebab']
    }
  },
  {
    id: 'sp3',
    spice: 'correfoc',
    pack: 'barcelona',
    left: { ca: 'Bandera vermella pitjor que Rodalies' },
    right: { ca: 'Detall top en una primera cita al Born' },
    hints: {
      ca: ['Fer un Bizum d’1,80 € pel cafè', 'Portar el teu propi fuet al cine', 'Parlar del teu ex mirant el Tibidabo']
    }
  },
  {
    id: 'sp4',
    spice: 'vermut',
    pack: 'barcelona',
    left: { ca: 'Errada innocent de guiri' },
    right: { ca: 'Crim contra la civilització mediterrània' },
    hints: {
      ca: ['Mitjons amb xancletes a la Barceloneta', 'Dir-li "xampany barat" al cava', 'Menjar braves amb forquilla i ganivet']
    }
  },
  {
    id: 'sp5',
    spice: 'correfoc',
    pack: 'nadal',
    left: { ca: 'Esperit tendre de pessebre' },
    right: { ca: 'Posar la cara del teu cap al Caganer' },
    hints: {
      ca: ['Amagar el Caganer darrere la molsa', 'Estomacar el Tió com si et degués diners', 'Regalar carbó al teu propietari']
    }
  },
  {
    id: 'sp6',
    spice: 'raval',
    pack: 'festa',
    left: { ca: 'Mentida pietosa a la colla' },
    right: { ca: 'Escriure al teu ex tòxic en ple Correfoc' },
    hints: {
      ca: ['Dir "ja arribo" encara a la dutxa', 'Desaparèixer a la francesa a les 2 AM', 'Embolicar-te amb el cosí del company de pis']
    }
  },
  {
    id: 'sp7',
    spice: 'raval',
    pack: 'barcelona',
    left: { ca: 'Beure cava calent d’un con d’obra' },
    right: { ca: 'Còctel elegant a l’Eixample' },
    hints: {
      ca: ['Colar un porró a Razzmatazz', 'Fer una migdiada tàctica en un banc', 'Cantar karaoke descalç a Gràcia']
    }
  },
  {
    id: 'sp8',
    spice: 'raval',
    pack: 'sobretaula',
    left: { ca: 'Xafarderia suau de sobretaula' },
    right: { ca: 'Secret nuclear que rebenta el grup de WhatsApp' },
    hints: {
      ca: [
        'Confessar qui va trencar el sofà de l’Airbnb',
        'Enviar una captura al grup equivocat',
        'Admetre que mai t’ha agradat el pa amb tomàquet'
      ]
    }
  },
  {
    id: 'sp9',
    spice: 'vermut',
    pack: 'barcelona',
    left: { ca: 'Estalvi català nivell màster' },
    right: { ca: 'Malbaratament de iot a Port Vell' },
    hints: {
      ca: ['Emportar-te els sobres de sucre del bar', 'Deixar 20 € de propina per un vermut', 'Partir una croqueta en quatre trossos']
    }
  },
  {
    id: 'sp10',
    spice: 'correfoc',
    pack: 'barcelona',
    left: { ca: 'Dimarts normalet a Barcelona' },
    right: { ca: 'Titular del Telenotícies Vespre' },
    hints: {
      ca: ['Una gavina robant-te el fuet sencer', 'Baixar Montjuïc en Bicing sense mans', 'Canviar una estàtua per un Caganer gegant']
    }
  },
  {
    id: 'sp11',
    spice: 'vermut',
    pack: 'sobretaula',
    left: { ca: 'Pla de diumenge de manta i sofà' },
    right: { ca: 'Aventura de supervivència als Pirineus' },
    hints: {
      ca: ['Anar a buscar bolets a les 5 del matí', 'Dinar a casa dels sogres 4 hores', 'Fer cua 45 minuts per un croissant']
    }
  },
  {
    id: 'sp12',
    spice: 'vermut',
    pack: 'nadal',
    left: { ca: 'Només comestible a les 5 AM amb gana' },
    right: { ca: 'Menjar dels déus catalans' },
    hints: {
      ca: ['Escudella de Nadal de la padrina', 'Bikini cremat de màquina expenedora', 'Fuet tallat massa gruixut']
    }
  },
  {
    id: 'sp13',
    spice: 'correfoc',
    pack: 'sobretaula',
    left: { ca: 'Dard enverinat de dinar familiar' },
    right: { ca: 'Compliment educat d’ascensor' },
    hints: {
      ca: ['"I tu, parella encara res?"', '"Quina cara de cansat que fas avui"', '"Com t’has atrevit amb aquest pentinat!"']
    }
  },
  {
    id: 'sp14',
    spice: 'correfoc',
    pack: 'barcelona',
    left: { ca: 'Mentida que no s’empassa ni el Tió' },
    right: { ca: 'Excusa 100% creïble a la feina' },
    hints: {
      ca: ['"S’ha aturat la línia R2 de Rodalies"', '"M’ha picat una medusa a la dutxa"', '"El gos s’ha menjat el carregador"']
    }
  },
  {
    id: 'sp15',
    spice: 'vermut',
    pack: 'festa',
    left: { ca: 'Llegenda urbana que fa por' },
    right: { ca: 'Personatge estimat de poble' },
    hints: {
      ca: ['El veí que rega les plantes a les 3 AM', 'El gat obès del forn de pa', 'El senyor que balla sardanes tot sol']
    }
  },
  {
    id: 'sp16',
    spice: 'raval',
    pack: 'costa_brava',
    left: { ca: 'Anècdota que expliques a ta mare' },
    right: { ca: 'Anècdota que s’enterra a la Costa Brava' },
    hints: {
      ca: [
        'Perdre el mòbil i trobar-lo dins la nevera',
        'Banyar-te al mar en roba interior a l’octubre',
        'Acabar de festa a un casament on no coneixies ningú'
      ]
    }
  },
  {
    id: 'sp17',
    spice: 'correfoc',
    pack: 'nadal',
    left: { ca: 'Declaració de guerra en paper de regal' },
    right: { ca: 'Regal d’amic invisible brillant' },
    hints: {
      ca: ['Una caixa de galetes Trias', 'Un desodorant amb nota de "per si de cas"', 'Un val fet a mà que mai compliràs']
    }
  },
  {
    id: 'sp18',
    spice: 'vermut',
    pack: 'sobretaula',
    left: { ca: 'Cosa que fas quan ningú mira' },
    right: { ca: 'Cosa per presumir a Instagram' },
    hints: {
      ca: ['Menjar allioli a cullerades', 'Fer una foto al cafè de 6 €', 'Sopar cereals de peu davant la nevera']
    }
  },
  {
    id: 'sp19',
    spice: 'raval',
    pack: 'festa',
    left: { ca: 'Error que et perseguirà fins als 60' },
    right: { ca: 'Decisió brillant de persona adulta' },
    hints: {
      ca: [
        'Tatuar-te el nom d’un lligue d’estiu',
        'Comprar mobles d’IKEA en parella el primer mes',
        'Tallar-te el serrell tu mateix a les 2 AM'
      ]
    }
  },
  {
    id: 'sp20',
    spice: 'correfoc',
    pack: 'sobretaula',
    left: { ca: 'Silenci còmode entre amics' },
    right: { ca: 'Silenci incòmode que talla l’aire' },
    hints: {
      ca: [
        'Quan algú diu el nom de l’ex al sopar',
        'Ascensor ple amb el veí que et cau malament',
        'Quan arriba el compte i ningú treu la cartera'
      ]
    }
  },
  {
    id: 'sp21',
    spice: 'vermut',
    pack: 'sobretaula',
    left: { ca: 'Sopar d’estalvi de final de mes' },
    right: { ca: 'Homenatge de tres estrelles Michelin' },
    hints: {
      ca: ['Pa amb tomàquet i un tall de fuet', 'Macarrons amb tomàquet de pot de diumenge', 'Ous ferrats amb patates i pernil ibèric']
    }
  },
  {
    id: 'sp22',
    spice: 'vermut',
    pack: 'barcelona',
    left: { ca: 'Sonàmbul inofensiu del sofà' },
    right: { ca: 'Heroi matinal de les 7 del matí' },
    hints: {
      ca: [
        'Anar a comprar el pa abans que obrin',
        'Dutxa freda i running per la Diagonal',
        'Posar el despertador cada 5 minuts fins a les 11'
      ]
    }
  },
  {
    id: 'sp23',
    spice: 'correfoc',
    pack: 'sobretaula',
    left: { ca: 'Puntualitat suïssa impecable' },
    right: { ca: 'Hora catalana amb tres cafès de marge' },
    hints: {
      ca: [
        'Arribar 10 minuts abans a la calçotada',
        'Escriure "ja surto!" encara en pijama',
        'Arribar a les postres però demanar primer plat'
      ]
    }
  },
  {
    id: 'sp24',
    spice: 'vermut',
    pack: 'festa',
    left: { ca: 'Festa Major de poble petit' },
    right: { ca: 'Festival multitudinari amb cues de 2 hores' },
    hints: {
      ca: [
        'Orquestra de versions a la plaça del campanar',
        'Cua de 40 minuts per un lavabo portàtil',
        'Tornada a peu pel camí amb un got de plàstic'
      ]
    }
  },
  {
    id: 'sp25',
    spice: 'correfoc',
    pack: 'barcelona',
    left: { ca: 'Motiu oficial per mudar-se a Lleida' },
    right: { ca: 'Company de pis ideal de postal' },
    hints: {
      ca: [
        'Deixar una olla "en remull" dues setmanes',
        'Posar la rentadora a les 2 de la matinada',
        'Menjar-se el teu tupper i negar-ho tot'
      ]
    }
  },
  {
    id: 'sp26',
    spice: 'vermut',
    pack: 'costa_brava',
    left: { ca: 'Tarda tranquil·la a la platja' },
    right: { ca: 'Batalla campal de la Costa Brava' },
    hints: {
      ca: [
        'Gavina gegant en mode franctirador d’entrepans',
        'Para-sol que surt volant cap a Menorca',
        'Clavar la tovallola a les 8 AM i marxar a esmorzar'
      ]
    }
  },
  {
    id: 'sp27',
    spice: 'raval',
    pack: 'festa',
    left: { ca: 'Missatge innocent a les 11 del matí' },
    right: { ca: 'Text que farà que canviïs de nom demà' },
    hints: {
      ca: [
        '"Ei, fa dies que no et veig per aquí"',
        '"Vols que tornem a provar-ho?" a les 3:47 AM',
        '"M’has fet pensar en una cosa que vaig somiar"'
      ]
    }
  },
  {
    id: 'sp28',
    spice: 'correfoc',
    pack: 'sobretaula',
    left: { ca: 'Reunió de comunitat de veïns normaleta' },
    right: { ca: 'Cimera de l’ONU amb crits pel replà' },
    hints: {
      ca: [
        'Debat de 90 minuts pel color del portal',
        'La veïna del 4t traient proves fotogràfiques',
        'Prohibir les barbacoes i mirar tothom fixament'
      ]
    }
  },
  {
    id: 'sp29',
    spice: 'vermut',
    pack: 'sobretaula',
    left: { ca: 'Experiment de laboratori sense perdó' },
    right: { ca: 'Gastronomia de la padrina sagrada' },
    hints: {
      ca: ['Crema catalana acabada de cremar', 'Sopa de sobre amb formatge ratllat fred', 'Croquetes de la iaia fetes a mà']
    }
  },
  {
    id: 'sp30',
    spice: 'raval',
    pack: 'barcelona',
    left: { ca: 'Pecat menor que confesses rient' },
    right: { ca: 'Delicte moral amb condemna eterna' },
    hints: {
      ca: [
        'Xafardejar l’ex fins a fotos del 2016',
        'Posar m’agrada per error i treure’l en 0,1 segons',
        'Llegir el xat aliè per sobre l’espatlla al metro'
      ]
    }
  },
  {
    id: 'sp31',
    spice: 'correfoc',
    pack: 'festa',
    left: { ca: 'Sopar d’empresa educat i serè' },
    right: { ca: 'Escàndol que recordarà Recursos Humans' },
    hints: {
      ca: [
        'Demanar un segon vi blanc de la casa',
        'Ballar rumba amb el director financer',
        'Confessar què opines realment de les reunions del dilluns'
      ]
    }
  },
  {
    id: 'sp32',
    spice: 'vermut',
    pack: 'barcelona',
    left: { ca: 'Estranger acabat d’aterrar al Prat' },
    right: { ca: 'Català de soca-rel certificat' },
    hints: {
      ca: [
        'Dir "déu n’hi do" per qualsevol tragèdia',
        'Demanar crema catalana sense sucre cremat',
        'Saber fer el "prou!" exacte amb la mà'
      ]
    }
  },
  {
    id: 'sp33',
    spice: 'raval',
    pack: 'barcelona',
    left: { ca: 'Cita tranquil·la de Tinder i cafè' },
    right: { ca: 'Aventura que necessita advocat o confessor' },
    hints: {
      ca: [
        'Sortir a sopar sushi un dimecres tranquil',
        'Acabar a un after en un pis desconegut de Poblenou',
        'Tornar a casa a la bici d’un desconegut'
      ]
    }
  },
  {
    id: 'sp34',
    spice: 'correfoc',
    pack: 'barcelona',
    left: { ca: 'Queixa totalment justificada' },
    right: { ca: 'Drama olímpic pel no-res' },
    hints: {
      ca: [
        'Plorar perquè s’ha acabat el fuet a mitja peli',
        'Retard de 55 minuts a la línia R4',
        'Que et posin el gelat amb massa poca xocolata'
      ]
    }
  },
  {
    id: 'sp35',
    spice: 'vermut',
    pack: 'sobretaula',
    left: { ca: 'Trasto inútil que sempre carregues' },
    right: { ca: 'Objecte que mai sobra a la motxilla' },
    hints: {
      ca: ['Un pot de romesco portàtil per si de cas', 'Sis mocadors de paper mig arrugats', 'Un carregador que no serveix pel teu mòbil']
    }
  },
  {
    id: 'sp36',
    spice: 'raval',
    pack: 'festa',
    left: { ca: 'Trampa mortal vestida de bon pla' },
    right: { ca: 'Consell savi d’un amic fidel' },
    hints: {
      ca: [
        '"Avui sortim una estoneta i a casa d’hora"',
        '"No passa res, demana un altre tequila"',
        '"Vinga, escriu-li ara, què pot sortir malament?"'
      ]
    }
  },
  {
    id: 'sp37',
    spice: 'vermut',
    pack: 'costa_brava',
    left: { ca: 'Tortura tèrmica sense aire condicionat' },
    right: { ca: 'Ritual sagrat de l’estiu català' },
    hints: {
      ca: ['Fer la migdiada amb el ventilador al 3', 'Anar a l’IKEA un dissabte a la tarda d’agost', 'Fer un bany de nit a una cala amagada']
    }
  },
  {
    id: 'sp38',
    spice: 'correfoc',
    pack: 'festa',
    left: { ca: 'Bona idea als 20 anys' },
    right: { ca: 'Dolor d’esquena garantit als 35' },
    hints: {
      ca: [
        'Dormir a terra en una tenda de festival',
        'Fugir de festa sense sopar i fer doblet',
        'Fer la figuereta contra la paret al final del sopar'
      ]
    }
  },
  {
    id: 'sp39',
    spice: 'raval',
    pack: 'sobretaula',
    left: { ca: 'Confessió tendra de mitjanit' },
    right: { ca: 'Bomba que deixa la taula muda' },
    hints: {
      ca: [
        '"En realitat sempre em cau molt bé la teva mare"',
        '"Jo vaig ser qui va rascar el cotxe del teu germà"',
        '"Em vaig fer passar per vegetarià un mes per lligar"'
      ]
    }
  },
  {
    id: 'sp40',
    spice: 'vermut',
    pack: 'barcelona',
    left: { ca: 'Mode supervivència de pis de 32 m²' },
    right: { ca: 'Gaudir la vida com un senyor' },
    hints: {
      ca: [
        'Vermut a una terrassa al sol un dijous al migdia',
        'Dutxa mirant la rentadora i amb aigua freda',
        'Sopar olives directament del pot davant la tele'
      ]
    }
  },
  {
    id: 'sp41',
    spice: 'correfoc',
    pack: 'sobretaula',
    left: { ca: 'Àudio de WhatsApp de 12 segons' },
    right: { ca: 'Pòdcast de 9 minuts sense respirar' },
    hints: {
      ca: [
        '"Ok, baixo en cinc minuts"',
        'Començar dient "res, que et volia explicar ràpid..."',
        'Enviar-lo a x2 perquè ni tu t’aguantes'
      ]
    }
  },
  {
    id: 'sp42',
    spice: 'vermut',
    pack: 'nadal',
    left: { ca: 'Record de la fira que fa nosa' },
    right: { ca: 'Propietat sagrada de tota família catalana' },
    hints: {
      ca: [
        'La cassola de fang dels canelons de Sant Esteve',
        'Un imant de Benidorm enganxat a la nevera',
        'La caixa de llauna de galetes plena de fils'
      ]
    }
  },
  {
    id: 'sp43',
    spice: 'raval',
    pack: 'nadal',
    left: { ca: 'Mentida blanca per salvar el sopar' },
    right: { ca: 'Farsa digna de premi Goya' },
    hints: {
      ca: [
        '"Aquests canelons estan boníssims, sogra"',
        'Fingir durant 6 mesos que t’agrada el jazz experimental',
        'Muntar un perfil fals per comprovar una xafarderia'
      ]
    }
  },
  {
    id: 'sp44',
    spice: 'correfoc',
    pack: 'sobretaula',
    left: { ca: 'Micro-tragèdia que t’arruïna el dimarts' },
    right: { ca: 'Fet que t’alegra tot el mes' },
    hints: {
      ca: [
        'Trobar 10 € a la butxaca d’un abric d’hivern',
        'Que et tanquin la porta del metro als nassos',
        'Agafar una mandarina seca sense gust'
      ]
    }
  },
  {
    id: 'sp45',
    spice: 'vermut',
    pack: 'girona',
    left: { ca: 'Passeig tranquil pel Barri Vell al maig' },
    right: { ca: 'Cua de 50 minuts a Temps de Flors' },
    hints: {
      ca: ['Fer 30 fotos iguals al pont Eiffel', 'Pujar les escales de la Catedral a pas lent', 'Entrar a un pati florit sense mapa']
    }
  },
  {
    id: 'sp46',
    spice: 'vermut',
    pack: 'girona',
    left: { ca: 'Ritual innocent per tornar a Girona' },
    right: { ca: 'Acròbata imprudent davant del Cul de la Lleona' },
    hints: {
      ca: ['Mirar la Lleona de lluny i saludar', 'Fer-li un petó fent equilibri amb motxilla', 'Pujar el company a coll-i-be per arribar-hi']
    }
  },
  {
    id: 'sp47',
    spice: 'vermut',
    pack: 'girona',
    left: { ca: 'Postal clàssica de les cases de l’Onyar' },
    right: { ca: 'Bany dubtós al riu Onyar a la matinada' },
    hints: {
      ca: [
        'Passejar mirant els colors ocre des de la Rambla',
        'Buscar un reflex perfecte al pont Eiffel',
        'Intentar recuperar una sabata que ha caigut a l’aigua'
      ]
    }
  },
  {
    id: 'sp48',
    spice: 'correfoc',
    pack: 'girona',
    left: { ca: 'Caminada suau sota els plàtans de la Devesa' },
    right: { ca: 'Supervivència extrema a barraques sota la pluja' },
    hints: {
      ca: [
        'Fer el mercat del dimarts a la fresca',
        'Arribar amb fang fins als genolls per Fires de Sant Narcís',
        'Esquivar una xurrera amb la bossa plena'
      ]
    }
  },
  {
    id: 'sp49',
    spice: 'raval',
    pack: 'girona',
    left: { ca: 'Sopar correcte a la plaça del Vi' },
    right: { ca: 'Escàndol memorable a les escales de la Catedral' },
    hints: {
      ca: [
        'Compartir unes braves abans que caigui el sol',
        'Baixar rodolant tres graons cantant a pulmó',
        'Acabar una cita discutint per les mosques de Sant Narcís'
      ]
    }
  },
  {
    id: 'sp50',
    spice: 'vermut',
    pack: 'banyoles',
    left: { ca: 'Volta a l’Estany fent xerrameca i fotos' },
    right: { ca: 'Final olímpica de rem amb cronòmetre' },
    hints: {
      ca: [
        'Aturar-se a veure els ànecs cada cinc minuts',
        'Portar sabatilles de cursa per un passeig de diumenge',
        'Comptar les 20 pesqueres en veu alta'
      ]
    }
  },
  {
    id: 'sp51',
    spice: 'correfoc',
    pack: 'banyoles',
    left: { ca: 'Llegenda tendra de sobretaula' },
    right: { ca: 'Terror real quan es mou l’aigua a l’Estany' },
    hints: {
      ca: [
        'Dir que el Monstre de Banyoles és un tronc gros',
        'Sortir nedant a tota velocitat en tocar una alga',
        'Ensenyar un vídeo borrós com a prova definitiva'
      ]
    }
  },
  {
    id: 'sp52',
    spice: 'vermut',
    pack: 'banyoles',
    left: { ca: 'Tarda de pau en una pesquera de fusta' },
    right: { ca: 'Festa secreta fins que surt el sol a Porqueres' },
    hints: {
      ca: [
        'Llegir un llibre escoltant el xipolleig de l’aigua',
        'Fer un brindis molt sorollós des del balcó',
        'Dormir en una hamaca mentre piquen els mosquits'
      ]
    }
  },
  {
    id: 'sp53',
    spice: 'vermut',
    pack: 'banyoles',
    left: { ca: 'Supervivència pura al poblat neolític de la Draga' },
    right: { ca: 'Comoditat moderna amb calefacció' },
    hints: {
      ca: ['Muntar una cabana de troncs i fang', 'Cuinar sense microones durant una setmana', 'Tallar verdura amb una eina de pedra polida']
    }
  },
  {
    id: 'sp54',
    spice: 'raval',
    pack: 'banyoles',
    left: { ca: 'Naufragi tragicòmic a deu metres de la riba' },
    right: { ca: 'Excursió impecable en barca de rem' },
    hints: {
      ca: ['Remar en cercles durant mitja hora', 'Perdre un rem i fer servir una xancleta', 'Remullar el mòbil abans d’arribar a Porqueres']
    }
  },
  {
    id: 'sp55',
    spice: 'correfoc',
    pack: 'costa_brava',
    left: { ca: 'Brisa marina poètica a Cadaqués' },
    right: { ca: 'Tramuntana que arrenca fins i tot el seny' },
    hints: {
      ca: [
        'Cabells al vent mirant el Cap de Creus',
        'Intentar encendre una espelma a una terrassa',
        'Veure volar la tovallola del veí com una estelada'
      ]
    }
  },
  {
    id: 'sp56',
    spice: 'vermut',
    pack: 'costa_brava',
    left: { ca: 'Dinar d’estiu a Calella de Palafrugell' },
    right: { ca: 'Repte gastronòmic que fa por als valents' },
    hints: {
      ca: [
        'Obrir garotes acabades de pescar amb ganivet',
        'Escoltar havaneres amb un rom cremat ben calent',
        'Demanar una cadira a primera fila a la platja'
      ]
    }
  },
  {
    id: 'sp57',
    spice: 'vermut',
    pack: 'costa_brava',
    left: { ca: 'Passeig bucòlic pel camí de ronda' },
    right: { ca: 'Expedició de cabra muntesa amb xancletes' },
    hints: {
      ca: [
        'Portar una nevera gegant fins a una caleta de Begur',
        'Baixar escales de pedra amb una mà ocupada',
        'Aturar-se a cada mirador de Tossa per respirar'
      ]
    }
  },
  {
    id: 'sp58',
    spice: 'raval',
    pack: 'costa_brava',
    left: { ca: 'Vacances relaxades al càmping' },
    right: { ca: 'Drama logístic d’agost sense escapatòria' },
    hints: {
      ca: [
        'Clavar la tovallola a les 7 AM i tornar a les 11',
        'Dormir en una tenda a 36 graus a l’ombra',
        'Intentar muntar el tendal mentre bufa tramuntana'
      ]
    }
  },
  {
    id: 'sp59',
    spice: 'vermut',
    pack: 'nadal',
    left: { ca: 'Tradició nadalenca que uneix la família' },
    right: { ca: 'Prova física impossible de Sant Esteve' },
    hints: {
      ca: [
        'Menjar un polvoró sencer sense beure aigua',
        'Arribar viu a les postres després de l’escudella',
        'Explicar el mateix acudit del Tió cinc anys seguits'
      ]
    }
  },
  {
    id: 'sp60',
    spice: 'raval',
    pack: 'barcelona',
    left: { ca: 'Pla tranquil de barri de tota la vida' },
    right: { ca: 'Aglomeració que treu l’aire a qualsevol' },
    hints: {
      ca: [
        'Trobar taula al sol a una plaça de Sants',
        'Pujar als Búnkers un dissabte a la posta de sol',
        'Agafar la línia L4 plena de tovalloles humides'
      ]
    }
  },
  {
    id: 'sp61',
    spice: 'vermut',
    pack: 'nadal',
    left: { ca: 'Desastre teatral que encara recorda el rector' },
    right: { ca: 'Obra mestra dels Pastorets del poble' },
    hints: {
      ca: [
        'En Rovelló oblidant el text davant de tot el teatre',
        'El fum de l’infern disparant l’alarma d’incendis',
        'Un dimoni caient de l’escenari amb les banyes tortes'
      ]
    }
  },
  {
    id: 'sp62',
    spice: 'vermut',
    pack: 'nadal',
    left: { ca: 'Aigua tèbia amb un galet tristot' },
    right: { ca: 'Escudella i carn d’olla de matrícula' },
    hints: {
      ca: [
        'Pilota gegant de la mida d’un puny amb all i julivert',
        'Bullir-la sis hores fins que perfumi tot el bloc',
        'Servir-la freda perquè t’has adormit fent l’aperitiu'
      ]
    }
  },
  {
    id: 'sp63',
    spice: 'correfoc',
    pack: 'nadal',
    left: { ca: 'Campanades caòtiques amb raïm pel terra' },
    right: { ca: 'Cap d’Any elegant amb brindis de postal' },
    hints: {
      ca: [
        'Equivocar-se entre els quarts i les campanades de debò',
        'Obrir el cava abans d’hora i tacar el sostre del menjador',
        'Sopar amb pijama i repetir els desitjos cridant al balcó'
      ]
    }
  },
  {
    id: 'sp64',
    spice: 'vermut',
    pack: 'nadal',
    left: { ca: 'Maledicció de pagar el tortell fins al 2030' },
    right: { ca: 'Sort divina del Tortell de Reis' },
    hints: {
      ca: [
        'Trobar el rei i portar la corona fins al vespre',
        'Mastegar la fava d’amagat i intentar colar-la al plat del cosí',
        'Rebre un sac de carbó dolç quan t’esperaves un regalàs'
      ]
    }
  }
];

export const COARTADA_CASES_DB = [
  {
    id: 'case_tio',
    spice: 'vermut',
    pack: 'nadal',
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
          { ca: 'Esperant la línia R2 de Rodalies' },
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
    pack: 'barcelona',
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
          { ca: 'Atrapat en un altre tren de Rodalies' },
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
    pack: 'barcelona',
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
          { ca: 'Només Vichy Catalan, ho jurem' },
          { ca: 'Un porró compartit sense fons' },
          { ca: 'Ens acollim al silenci del Caganer' }
        ]
      }
    ]
  },
  {
    id: 'case_calcot',
    spice: 'correfoc',
    pack: 'sobretaula',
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
    pack: 'festa',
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
    pack: 'barcelona',
    headline: { ca: 'BARCA A PEDALS ROBADA A LA BARCELONETA RUMB A MALLORCA!' },
    brief: { ca: 'Salvament Marítim us ha remolcat a 2 km de la costa amb un tobogan de plàstic, una nevera plena i zero armilles.' },
    clues: [
      { ca: 'Digueu que el GPS us va marcar "drecera cap a Sitges".' },
      { ca: 'A la nevera només hi havia sandvitxos de fuet i gel.' },
      { ca: 'Un dofí sospitós us va empènyer mar endins.' },
      { ca: 'Portàveu una bandera pirata feta amb una tovallola.' },
      { ca: 'Jureu que crèieu que era un Bicing aquàtic.' },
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
    pack: 'festa',
    headline: { ca: 'COLA-T’HI AL BANQUET: LA COLLA S’INFILTRA EN UN CASAMENT DE LUXE!' },
    brief: { ca: 'Heu menjat marisc gratis, heu fet un discurs plorant i heu ballat el vals amb la padrina... fins que la núvia ha preguntat qui sou!' },
    clues: [
      { ca: 'Digueu que sou "els cosins d’Andorra del nuvi".' },
      { ca: 'Vau deixar un sobre buit signat com "Tota la família".' },
      { ca: 'Algú de la colla va segrestar el micròfon per cantar Sopa de Cabra.' },
      { ca: 'Insistiu que l’adreça de la invitació estava mal escrita.' },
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
    pack: 'sobretaula',
    headline: { ca: 'ALARMA AL MUSEU: SUBSTITUEIXEN UNA ESCULTURA PER UN PORRÓ!' },
    brief: { ca: 'Durant 6 hores els turistes han fet fotos admirant el vostre porró amb una barretina fins que ha sonat l’alarma.' },
    clues: [
      { ca: 'Digueu que era una "performance d’art contemporani".' },
      { ca: 'L’escultura original la vau deixar asseguda al bar del museu.' },
      { ca: 'El guarda us va deixar passar perquè portàveu armilla groga.' },
      { ca: 'El títol de l’obra era "Homenatge al Vermut Etern".' },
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
  },
  {
    id: 'case_piscina',
    spice: 'vermut',
    pack: 'barcelona',
    headline: { ca: 'INVASIÓ D’INFLABLES A LA PISCINA MUNICIPAL DE GRÀCIA!' },
    brief: { ca: 'A les 2 de la matinada els socorristes us van trobar dins la piscina olímpica fent curses sobre dos flamencs gegants i un cocodril.' },
    clues: [
      { ca: 'Digueu que provàveu un protocol nou de salvament aquàtic.' },
      { ca: 'Els flamencs us els va deixar un nebot de 6 anys.' },
      { ca: 'Vau entrar perquè la porta feia "un sorollet estrany".' },
      { ca: 'El termo no portava sangria: era "infusió d’hibisc freda".' },
      { ca: 'Jureu que buscàveu unes ulleres de sol molt valuoses.' },
      { ca: 'El vostre cap d’expedició es feia dir "Almirall Rauxa".' }
    ],
    questions: [
      {
        q: { ca: 'Què hi fèieu saltant la tanca de la piscina a les 2 AM?' },
        options: [
          { ca: 'Protocol nou de salvament aquàtic' },
          { ca: 'Buscàvem unes ulleres de sol perdudes' },
          { ca: 'La porta estava oberta i feia soroll' },
          { ca: 'Ordres directes de l’Almirall Rauxa' }
        ]
      },
      {
        q: { ca: 'D’on han sortit dos flamencs de 3 metres i un cocodril?' },
        options: [
          { ca: 'Són d’un nebot de 6 anys' },
          { ca: 'Equipament oficial de regata' },
          { ca: 'Ja flotaven aquí quan vam arribar' },
          { ca: 'Oferta irrefusable del basar xinès' }
        ]
      },
      {
        q: { ca: 'Què hi havia dins el termo blau de la vorera?' },
        options: [
          { ca: 'Infusió d’hibisc freda' },
          { ca: 'Clor artesanal de reserva' },
          { ca: 'Vermut amb gel... per emergències' },
          { ca: 'No sabem de quin termo ens parla' }
        ]
      }
    ]
  },
  {
    id: 'case_fuet',
    spice: 'vermut',
    pack: 'sobretaula',
    headline: { ca: 'EL GRAN ROBATORI DE VIC: DESAPAREIXEN 40 METRES DE FUET!' },
    brief: { ca: 'Us van aturar en un control de carretera amb el maleter ple d’embotit lligat amb cinta isolant i olor d’allioli.' },
    clues: [
      { ca: 'Digueu que era per un berenar "lleuger" de la colla.' },
      { ca: 'Insistiu que sou inspectors voluntaris de floridura.' },
      { ca: 'Vau pagar el lot amb monedes de col·lecció del 2002.' },
      { ca: 'Un fuet feia de pal de selfie oficial del viatge.' },
      { ca: 'Digueu que la iaia us va amenaçar si tornàveu amb les mans buides.' },
      { ca: 'L’olor d’allioli venia de l’ambientador del cotxe.' }
    ],
    questions: [
      {
        q: { ca: 'Per a què necessita una furgoneta 40 metres de fuet de Vic?' },
        options: [
          { ca: 'Un berenar lleuger de la colla' },
          { ca: 'La iaia no acceptava excuses' },
          { ca: 'Som inspectors voluntaris de floridura' },
          { ca: 'Reserva estratègica pel pròxim hivern' }
        ]
      },
      {
        q: { ca: 'Per què un fuet porta una càmera lligada amb goma?' },
        options: [
          { ca: 'És el pal de selfie oficial' },
          { ca: 'Documentàvem la ruta gastronòmica' },
          { ca: 'Tecnologia punta catalana, agent' },
          { ca: 'Es va lligar sol a les corbes' }
        ]
      },
      {
        q: { ca: 'I aquesta pudor intensa d’allioli que surt del cotxe?' },
        options: [
          { ca: 'És el nou ambientador del cotxe' },
          { ca: 'Un pot que va explotar de calor' },
          { ca: 'Aroma natural d’alta muntanya' },
          { ca: 'Ens ajuda a espantar els mosquits' }
        ]
      }
    ]
  },
  {
    id: 'case_metro',
    spice: 'correfoc',
    pack: 'barcelona',
    headline: { ca: 'DISCOTECA CLANDESTINA A L’L3: BALLEN RUMBA AL VAGÓ DE CUA!' },
    brief: { ca: 'Tres parades senceres bloquejades perquè algú va penjar una bola de miralls al sostre del metro i va muntar un bar plegable.' },
    clues: [
      { ca: 'Digueu que era una campanya oficial per animar el dilluns.' },
      { ca: 'La bola de miralls era "una llum de lectura discreta".' },
      { ca: 'Només servíeu aigua amb gas i patates xips de bossa.' },
      { ca: 'El revisor va demanar que poséssiu una d’Estopa.' },
      { ca: 'La culpa és de la connexió Wi-Fi del túnel.' },
      { ca: 'Teniu un bitllet T-Usual caducat però molta fe.' }
    ],
    questions: [
      {
        q: { ca: 'Com justifiqueu una bola de miralls penjant del metro?' },
        options: [
          { ca: 'És una llum de lectura discreta' },
          { ca: 'Campanya oficial per animar el dilluns' },
          { ca: 'Regal sorpresa per un aniversari' },
          { ca: 'Ja penjava aquí en pujar a Sants' }
        ]
      },
      {
        q: { ca: 'Què fèieu servint gots sobre una taula plegable de càmping?' },
        options: [
          { ca: 'Només aigua amb gas i patates xips' },
          { ca: 'Tast solidari de vermut sense alcohol' },
          { ca: 'Assajàvem per un concurs de cambrers' },
          { ca: 'El revisor ens ho va autoritzar!' }
        ]
      },
      {
        q: { ca: 'Què va fer exactament el revisor quan va entrar al vagó?' },
        options: [
          { ca: 'Va demanar una cançó d’Estopa' },
          { ca: 'Es va menjar quatre patates xips' },
          { ca: 'Va picar de mans tres segons' },
          { ca: 'Ens va dir que baixéssim a Diagonal' }
        ]
      }
    ]
  },
  {
    id: 'case_sardana',
    spice: 'correfoc',
    pack: 'festa',
    headline: { ca: 'LA SARDANA DEL SEGLE: 14 HORES DE PUNTS I UNA ROTLLANA EN UNA ROTONDA!' },
    brief: { ca: 'Heu tallat la carretera principal del poble a la matinada fent una rotllana gegant amb cons d’obra i un altaveu de casament.' },
    clues: [
      { ca: 'Digueu que intentàveu batre un rècord Guinness municipal.' },
      { ca: 'El GPS us va fer "donar una volta extra" a la rotonda.' },
      { ca: 'Els cons d’obra marcaven el pas llarg i el pas curt.' },
      { ca: 'Un camioner es va afegir durant dos compassos.' },
      { ca: 'Insistiu que la cobla estava "en quarantena tècnica".' },
      { ca: 'Portàveu espardenyes perquè és la llei.' }
    ],
    questions: [
      {
        q: { ca: 'Per què estàveu ballant sardanes dins una rotonda a les 3 AM?' },
        options: [
          { ca: 'Volíem batre un rècord Guinness' },
          { ca: 'El GPS ens va fer fer una volta extra' },
          { ca: 'Era la forma més segura de creuar' },
          { ca: 'La música ens va posseir, agent' }
        ]
      },
      {
        q: { ca: 'Qui va col·locar 18 cons d’obra al mig del cercle?' },
        options: [
          { ca: 'Marcaven els llargs i els curts' },
          { ca: 'Eren els membres més tímids del grup' },
          { ca: 'Mesura de seguretat homologada' },
          { ca: 'Els va portar un camioner simpàtic' }
        ]
      },
      {
        q: { ca: 'Com és que ningú sabia exactament on acabava la música?' },
        options: [
          { ca: 'La cobla estava en quarantena tècnica' },
          { ca: 'Es va bloquejar el botó de pausa' },
          { ca: 'No podíem deixar els punts a mitges' },
          { ca: 'Comptar fins a set no és el nostre fort' }
        ]
      }
    ]
  },
  {
    id: 'case_camping',
    spice: 'vermut',
    pack: 'costa_brava',
    headline: { ca: 'PAELLA DE 30 RACIONS: ALARMA AL CÀMPING DE LA COSTA BRAVA!' },
    brief: { ca: 'Un conegut vostre va muntar un cremador de gas gegant dins el porxo de la tenda. Ara la parcel·la sembla un volcà.' },
    clues: [
      { ca: 'Digueu que només volíeu torrar dues llesques de pa.' },
      { ca: 'La paella de 1 metre era "per rentar-hi els mitjons".' },
      { ca: 'El socarrat es va fer tan alt que va activar el sensor del cotxe.' },
      { ca: 'Culpeu el vent de tramuntana que va girar a l’hora crítica.' },
      { ca: 'Heu subornat els alemanys de la tenda del costat amb un plat.' },
      { ca: 'Prometeu que el xiringuito ja no accepta les vostres targetes.' }
    ],
    questions: [
      {
        q: { ca: 'Com és que una parcel·la de 4 m² sembla una farga medieval?' },
        options: [
          { ca: 'Només volíem torrar dues llesques' },
          { ca: 'La tramuntana va girar de cop' },
          { ca: 'Era una paella d’emergència familiar' },
          { ca: 'El cremador tenia vida pròpia' }
        ]
      },
      {
        q: { ca: 'Què hi fèieu amb una paellera d’un metre davant la tenda?' },
        options: [
          { ca: 'Era per rentar-hi els mitjons' },
          { ca: 'Serveix de para-sol quan no cuinem' },
          { ca: 'Pensàvem que hi vindria tot el càmping' },
          { ca: 'Ens la va deixar la direcció!' }
        ]
      },
      {
        q: { ca: 'Com vau convèncer els veïns alemanys de no avisar recepció?' },
        options: [
          { ca: 'Amb un plat de paella socarrada' },
          { ca: 'Prometent-los un porró a les 6' },
          { ca: 'Fent veure que no enteníem l’anglès' },
          { ca: 'Ens vam quedar sense excuses' }
        ]
      }
    ]
  },
  {
    id: 'case_karaoke',
    spice: 'raval',
    pack: 'festa',
    headline: { ca: 'ESTAT D’EXCEPCIÓ AL BAR: SEGREST DEL MICRÒFON DE KARAOKE!' },
    brief: { ca: 'Us vau atrinxerar 40 minuts a l’escenari cantant balades dels anys 90 en català mentre la clientela suplicava pietat.' },
    clues: [
      { ca: 'Digueu que el botó "Cançó següent" s’havia enganxat amb cervesa.' },
      { ca: 'Jureu que un caçatalents de TV3 era assegut al fons.' },
      { ca: 'Vau tallar la música només per fer un brindis molt emocionat.' },
      { ca: 'Algú va fer servir un pal d’escombra com a peu de micro.' },
      { ca: 'Prometíeu regalar un xupito a qui endevinés la lletra.' },
      { ca: 'En realitat ho fèieu per "salvar el local de l’avorriment".' }
    ],
    questions: [
      {
        q: { ca: 'Per què no vau deixar anar el micròfon durant 40 minuts seguits?' },
        options: [
          { ca: 'El botó estava enganxat amb cervesa' },
          { ca: 'Hi havia un caçatalents de TV3' },
          { ca: 'Estàvem salvant el local de l’avorriment' },
          { ca: 'Era el nostre contracte moral' }
        ]
      },
      {
        q: { ca: 'Què pintava un pal d’escombra embolicat amb paper d’alumini?' },
        options: [
          { ca: 'Peu de micro de gira mundial' },
          { ca: 'Antena per agafar millor el Bluetooth' },
          { ca: 'Estàvem escombrant amb passió' },
          { ca: 'L’atrezzo oficial de la balada' }
        ]
      },
      {
        q: { ca: 'Com vau intentar calmar els clients enfadats de la barra?' },
        options: [
          { ca: 'Prometent un xupito a qui encertés la lletra' },
          { ca: 'Amb un brindis molt emocionat' },
          { ca: 'Dedicar-los la següent cançó més fort' },
          { ca: 'Fugint per la porta del lavabo' }
        ]
      }
    ]
  },
  {
    id: 'case_festa_veins',
    spice: 'raval',
    pack: 'barcelona',
    headline: { ca: 'LA GUERRA DEL REPLÀ: UNA BARBACOA A L’ASCENSOR DE L’EIXAMPLE!' },
    brief: { ca: 'La comunitat ha convocat una junta d’urgència perquè l’ascensor fa olor de botifarra, té serpentines i una càpsula de cava encallada.' },
    clues: [
      { ca: 'Digueu que l’ascensor es va quedar aturat i "calia sobreviure".' },
      { ca: 'Les serpentines eren "senyalització de sortida d’emergència".' },
      { ca: 'La botifarra era freda dins un entrepà embolicat amb plata.' },
      { ca: 'El tap de cava el va disparar "un corrent d’aire vertical".' },
      { ca: 'La veïna del 2n va picar la paret seguint el ritme.' },
      { ca: 'Heu promès pintar tota l’escala... algun dilluns.' }
    ],
    questions: [
      {
        q: { ca: 'Com s’explica la pudor intensa de botifarra dins l’ascensor?' },
        options: [
          { ca: 'Ens vam quedar tancats i calia sobreviure' },
          { ca: 'Era un entrepà fred embolicat amb plata' },
          { ca: 'Algú va baixar a comprar el pa calent' },
          { ca: 'És la nova aroma de la comunitat' }
        ]
      },
      {
        q: { ca: 'Qui va llançar el tap de cava encallat al botó del 5è pis?' },
        options: [
          { ca: 'Un corrent d’aire vertical violent' },
          { ca: 'L’esperit de l’antic porter' },
          { ca: 'Se’ns va escapar obrint un Vichy' },
          { ca: 'No hi ha tap, és una il·lusió òptica' }
        ]
      },
      {
        q: { ca: 'Per què tot el sostre està ple de serpentines de colors?' },
        options: [
          { ca: 'Senyalització de sortida d’emergència' },
          { ca: 'Millora l’acústica del fil musical' },
          { ca: 'Faltava un toc d’alegria a l’escala' },
          { ca: 'Ho vam heretar de la festa del 2n' }
        ]
      }
    ]
  },
  {
    id: 'case_sagrada',
    spice: 'correfoc',
    pack: 'barcelona',
    headline: { ca: 'CONFUSIÓ A LA TERRASSA: UN DRON AMB BARRETINA ATERRAT A UN BALCÓ!' },
    brief: { ca: 'Volíeu fer una foto èpica del vermut de diumenge, però el dron va aterrar dins la cassola de macarrons del veí de davant.' },
    clues: [
      { ca: 'Digueu que provàveu un "servei de repartiment de fuet a domicili".' },
      { ca: 'La barretina li donava estabilitat aerodinàmica certificada.' },
      { ca: 'Crèieu sincerament que el balcó estava deshabitat.' },
      { ca: 'Heu promès pagar un quilo de formatge ratllat nou.' },
      { ca: 'El vent de garbí us va segrestar el comandament.' },
      { ca: 'La càmera només gravava el cel... i tres olives.' }
    ],
    questions: [
      {
        q: { ca: 'Per què volava un dron amb barretina cap a la cassola del veí?' },
        options: [
          { ca: 'Repartiment experimental de fuet' },
          { ca: 'El vent de garbí va prendre el control' },
          { ca: 'Crèiem que el balcó estava buit' },
          { ca: 'Volia comprovar el punt de la salsa' }
        ]
      },
      {
        q: { ca: 'Quina funció tècnica tenia la barretina enganxada al dron?' },
        options: [
          { ca: 'Estabilitat aerodinàmica certificada' },
          { ca: 'Camuflatge davant les gavines' },
          { ca: 'Identificació cultural obligatòria' },
          { ca: 'El feia semblar més simpàtic' }
        ]
      },
      {
        q: { ca: 'Com penseu compensar la pèrdua dels macarrons de diumenge?' },
        options: [
          { ca: 'Un quilo de formatge ratllat nou' },
          { ca: 'Convidar el veí a la pròxima calçotada' },
          { ca: 'Netejar les hèlixs i demanar perdó' },
          { ca: 'Retirar-nos de l’aviació per sempre' }
        ]
      }
    ]
  },
  {
    id: 'case_estany',
    spice: 'vermut',
    pack: 'banyoles',
    headline: { ca: 'ALERTA A L’ESTANY DE BANYOLES: UN INFLABLE GEGANT SURT A REMAR!' },
    brief: { ca: 'Us han enxampat a les 4 de la matinada prop de les pesqueres amb un bot de rem olímpic, una torxa i un monstre de plàstic!' },
    clues: [
      { ca: 'Digueu que buscàveu proves científiques del Monstre de Banyoles.' },
      { ca: 'Vau sortir a fer la volta a l’Estany però us vau equivocar de direcció.' },
      { ca: 'Portàveu un cistell del jaciment de la Draga ple de coca.' },
      { ca: 'Culpeu els ànecs de Porqueres que us van provocar.' },
      { ca: 'Jureu que el bot estava "aparcat massa a prop de l’aigua".' },
      { ca: 'Oferiu remar de tornada gratis fins a la sortida del sol.' }
    ],
    questions: [
      {
        q: { ca: 'Què hi fèieu remant de nit davant les pesqueres?' },
        options: [
          { ca: 'Buscàvem el Monstre de Banyoles' },
          { ca: 'Entrenament secret per Porqueres' },
          { ca: 'Ens vam perdre fent la volta a l’Estany' },
          { ca: 'Assaig per netejar algues' }
        ]
      },
      {
        q: { ca: 'Què portàveu amagat sota la manta del bot?' },
        options: [
          { ca: 'Un cistell amb coca i xocolata' },
          { ca: 'Un detector casolà de monstres' },
          { ca: 'Uns rems de recanvi de fusta' },
          { ca: 'Només tovalloles ben seques' }
        ]
      },
      {
        q: { ca: 'A qui doneu la culpa d’haver bolcat prop de la Draga?' },
        options: [
          { ca: 'A uns ànecs molt agressius' },
          { ca: 'A una onada misteriosa gegant' },
          { ca: 'A qui no sabia girar l’esquena' },
          { ca: 'A la foscor absoluta del llac' }
        ]
      }
    ]
  },
  {
    id: 'case_lleona',
    spice: 'correfoc',
    pack: 'girona',
    headline: { ca: 'COP AL BARRI VELL: EL CUL DE LA LLEONA APAREIX AMB BUFANDA!' },
    brief: { ca: 'La policia us ha aturat al pont Eiffel mentre portàveu unes ulleres de sol gegants i una escala plegable cap a la Catedral!' },
    clues: [
      { ca: 'Digueu que la Lleona agafava fred amb la humitat de l’Onyar.' },
      { ca: 'Només pujàveu les 90 escales de la Catedral per fer esport.' },
      { ca: 'L’escala plegable era per fer fotos més altes sense cues.' },
      { ca: 'Un guia de la ciutat us va assegurar que portava bona sort.' },
      { ca: 'Vau pagar el silenci d’un gat del Barri Vell amb pernil.' },
      { ca: 'Insistiu que la bufanda era un préstec temporal de 10 minuts.' }
    ],
    questions: [
      {
        q: { ca: 'Per què portava bufanda i ulleres de sol la Lleona de Girona?' },
        options: [
          { ca: 'Tenia fred per la humitat de l’Onyar' },
          { ca: 'Era un homenatge de moda gironina' },
          { ca: 'Per despistar els turistes del grup' },
          { ca: 'Ja les portava quan vam arribar' }
        ]
      },
      {
        q: { ca: 'Per a què servia l’escala plegable davant de les escales de la Catedral?' },
        options: [
          { ca: 'Per fer fotos sense cues' },
          { ca: 'Per pujar el 91è graó imaginari' },
          { ca: 'Era l’equip d’un amic pintor' },
          { ca: 'Ens ajuda a veure si venia algú' }
        ]
      },
      {
        q: { ca: 'Per què vau fugir corrents pel pont Eiffel?' },
        options: [
          { ca: 'Per agafar un bus imprevist' },
          { ca: 'Per mirar les cases de l’Onyar de nit' },
          { ca: 'Ens va perseguir un gat sospitós' },
          { ca: 'Buscàvem un bar obert per sopar' }
        ]
      }
    ]
  },
  {
    id: 'case_cadaques',
    spice: 'raval',
    pack: 'costa_brava',
    headline: { ca: 'DESEMBARCAMENT AL CAP DE CREUS: BARCA PLENA DE GAROTES I CREMAT!' },
    brief: { ca: 'Us han trobat encallats en una caleta secreta prop de Cadaqués amb una guitarra, una olla i zero permís de pesca!' },
    clues: [
      { ca: 'Digueu que la tramuntana us va arrossegar des de Begur.' },
      { ca: 'Les garotes eren "mostres fotogràfiques" que anàveu a retornar.' },
      { ca: 'L’olla del cremat era en realitat una sopera de reserva.' },
      { ca: 'Volíeu arribar pel camí de ronda però el GPS us va tirar al mar.' },
      { ca: 'Prometíeu una cantada d’havaneres improvisada a Calella de Palafrugell.' },
      { ca: 'Algú va confondre el far de Cap de Creus amb un bar de copes.' }
    ],
    questions: [
      {
        q: { ca: 'Com heu acabat encallats en aquesta caleta de Cadaqués?' },
        options: [
          { ca: 'Ens va empènyer la tramuntana' },
          { ca: 'El GPS del camí de ronda va fallar' },
          { ca: 'Ens vam despistar mirant el far' },
          { ca: 'Cercàvem refugi del sol de migdia' }
        ]
      },
      {
        q: { ca: 'D’on han sortit les 80 garotes dins la nevera blava?' },
        options: [
          { ca: 'Són mostres per fer fotos i prou' },
          { ca: 'Ens les va regalar un pescador d’allà' },
          { ca: 'Les portàvem comprades de Begur' },
          { ca: 'Van saltar soles dins la barca' }
        ]
      },
      {
        q: { ca: 'Què hi fèieu amb una guitarra i una olla gegant a la sorra?' },
        options: [
          { ca: 'Assaig d’havaneres amb cremat' },
          { ca: 'Concert sorpresa per a dues gavines' },
          { ca: 'L’olla era per guardar els mòbils secs' },
          { ca: 'Era el sopar tranquil del càmping' }
        ]
      }
    ]
  },
  {
    id: 'case_temps_flors',
    spice: 'vermut',
    pack: 'girona',
    headline: { ca: 'TEMPS DE FLORS EN XOC: APAREIX UN RAM DE TORRADES AL PONT EIFFEL!' },
    brief: { ca: 'Milers de visitants fan cua per fotografiar la vostra instal·lació artística feta amb torrades, gerros de la Devesa i cinta vermella!' },
    clues: [
      { ca: 'Digueu que és una crítica avantguardista sobre l’esmorzar.' },
      { ca: 'Els gerros els vau salvar d’un racó oblidat de la Devesa.' },
      { ca: 'Jureu que l’organització us va dir "sigues creatiu i ocupa el pont".' },
      { ca: 'Dos turistes ja han intentat pagar 40 € per un tros de pa.' },
      { ca: 'El títol oficial era "Primavera cruixent sobre l’Onyar".' },
      { ca: 'En realitat buscàveu on berenar sense fer cua al Barri Vell.' }
    ],
    questions: [
      {
        q: { ca: 'Com anomeneu aquesta instal·lació de torrades i gerros al pont Eiffel?' },
        options: [
          { ca: 'Primavera cruixent sobre l’Onyar' },
          { ca: 'Homenatge al berenar perdut' },
          { ca: 'Art efímer del Barri Vell' },
          { ca: 'Només era el nostre pícnic' }
        ]
      },
      {
        q: { ca: 'D’on vau treure els sis gerros gegants pintats de verd?' },
        options: [
          { ca: 'Estaven oblidats a la Devesa' },
          { ca: 'Préstec de la tieta d’un amic' },
          { ca: 'Els vam comprar al mercat del dimarts' },
          { ca: 'Venien amb el paquet del pont' }
        ]
      },
      {
        q: { ca: 'Per què hi havia una cinta vermella impedint el pas als vianants?' },
        options: [
          { ca: 'Per protegir el pa del vent' },
          { ca: 'Donava serietat de museu' },
          { ca: 'Ens va sobrar del regal de flors' },
          { ca: 'Era per marcar el torn del cafè' }
        ]
      }
    ]
  },
  {
    id: 'case_pesqueres',
    spice: 'correfoc',
    pack: 'banyoles',
    headline: { ca: 'OKUPES DE LUXE: FESTA DE PIJAMES EN UNA PESQUERA DE BANYOLES!' },
    brief: { ca: 'Els veïns van avisar en veure llums de neó, un altaveu portàtil i quinze coixins flotant sota el balcó d’una pesquera històrica!' },
    clues: [
      { ca: 'Digueu que celebràveu una reunió molt seriosa del club de rem.' },
      { ca: 'Els llums de neó eren per "no ensopegar amb els rems".' },
      { ca: 'Pensàveu sincerament que la pesquera era un allotjament reservat.' },
      { ca: 'Els coixins van caure per una ràfega inesperada de vent.' },
      { ca: 'Heu promès deixar l’Estany més net que quan hi vau arribar.' },
      { ca: 'Ningú de la colla recorda qui portava les claus de fusta.' }
    ],
    questions: [
      {
        q: { ca: 'Què hi fèieu dins una pesquera amb pijama i llums de colors?' },
        options: [
          { ca: 'Reunió seriosa del club de rem' },
          { ca: 'Confondre-la amb una casa rural' },
          { ca: 'Fèiem guàrdia esperant el Monstre' },
          { ca: 'Buscàvem refugi per la pluja' }
        ]
      },
      {
        q: { ca: 'Per què suren quinze coixins de sofà cap a Porqueres?' },
        options: [
          { ca: 'Una ràfega de vent se’ls va endur' },
          { ca: 'Són armilles salvavides de disseny' },
          { ca: 'Eren part d’una competició amistosa' },
          { ca: 'Ens van relliscar de la barana' }
        ]
      },
      {
        q: { ca: 'Com penseu arreglar l’embolic amb el propietari?' },
        options: [
          { ca: 'Deixar-ho impecable i portar galetes' },
          { ca: 'Convidar-lo al pròxim vermut' },
          { ca: 'Anar a buscar cada coixí nedant' },
          { ca: 'Fingir que érem uns altres turistes' }
        ]
      }
    ]
  },
  {
    id: 'case_sant_esteve',
    spice: 'vermut',
    pack: 'nadal',
    headline: { ca: 'CRISI A LA CUINA: DESAPAREIXEN 60 CANELONS DE SANT ESTEVE!' },
    brief: { ca: 'Just abans d’entrar la família al menjador, la safata gegant de beixamel ha quedat buida i us han vist amb forquilles a la butxaca!' },
    clues: [
      { ca: 'Digueu que només fèieu un "control de temperatura" molt rigorós.' },
      { ca: 'Doneu la culpa al gos del veí que sap obrir el forn.' },
      { ca: 'Insistiu que la iaia us va autoritzar "tastar un raconet".' },
      { ca: 'En realitat els teniu amagats en una altra cassola per sorpresa.' },
      { ca: 'Oferiu improvisar macarrons en 12 minuts cronometrats.' },
      { ca: 'La beixamel de la màniga és "un detall decoratiu nadalenc".' }
    ],
    questions: [
      {
        q: { ca: 'On són els 60 canelons que havien de sortir a taula?' },
        options: [
          { ca: 'Amagats en una cassola sorpresa' },
          { ca: 'Va ser el gos que obre el forn' },
          { ca: 'Control de qualitat massa exhaustiu' },
          { ca: 'Ja estaven així en entrar' }
        ]
      },
      {
        q: { ca: 'Com expliqueu la taca de beixamel al colze?' },
        options: [
          { ca: 'És neu artificial del pessebre' },
          { ca: 'Es va esquitxar en tastar la salsa' },
          { ca: 'Un toc modern de cuina nadalenca' },
          { ca: 'És crema de mans sabor formatge' }
        ]
      },
      {
        q: { ca: 'Quin pla B oferiu a la família afamada?' },
        options: [
          { ca: 'Macarrons exprés en 12 minuts' },
          { ca: 'Torrons i neules com a primer plat' },
          { ca: 'Repartir l’escudella que sobrava' },
          { ca: 'Anar a dinar al bar de la cantonada' }
        ]
      }
    ]
  },
  {
    id: 'case_pastorets',
    spice: 'vermut',
    pack: 'nadal',
    headline: { ca: 'ESCÀNDOL ALS PASTORETS: LLUQUET I ROVELLÓ FAN ARRIBAR ELS BOMBERS!' },
    brief: { ca: 'En plena funció de Nadal del teatre del poble, l’infern ha tret tant de fum i petards que han evacuat 200 avis amb abric.' },
    clues: [
      { ca: 'Volíeu que l’escena de Satanàs quedés «realista de cinema».' },
      { ca: 'En Rovelló havia amagat un entrepà de botifarra sota la capa.' },
      { ca: 'La caldera de l’infern era una màquina de fum llogada per internet.' },
      { ca: 'L’àngel Sant Miquel va baixar lligat amb cinta isolant de colors.' },
      { ca: 'Jureu que el text de Josep Maria Folch i Torres ja ho demanava.' },
      { ca: 'Els bombers es van quedar a fer la foto de final de funció.' }
    ],
    questions: [
      {
        q: { ca: 'Per què va sortir tant de fum de la caldera de Satanàs?' },
        options: [
          { ca: 'Màquina de fum llogada per internet' },
          { ca: 'Realisme de cinema per l’obra' },
          { ca: 'S’havia cremat un entrepà de botifarra' },
          { ca: 'Ho demanava Folch i Torres al guió!' }
        ]
      },
      {
        q: { ca: 'Com estava subjectat l’àngel Sant Miquel a la corda?' },
        options: [
          { ca: 'Amb cinta isolant de colors' },
          { ca: 'Amb una faixa de Festa Major' },
          { ca: 'Aguantat per dos bombers voluntaris' },
          { ca: 'Pura fe nadalenca, senyor jutge' }
        ]
      },
      {
        q: { ca: 'Què van fer els bombers un cop van entrar al teatre?' },
        options: [
          { ca: 'La foto oficial amb els actors' },
          { ca: 'Menjar neules al camerino' },
          { ca: 'Fer de dimonis substituts' },
          { ca: 'Demanar una altra sessió per Reis' }
        ]
      }
    ]
  },
  {
    id: 'case_cap_dany',
    spice: 'correfoc',
    pack: 'nadal',
    headline: { ca: 'CONFUSIÓ A LES CAMPANADES: LA COLLA CELEBRA EL CAP D’ANY A LES 23:42!' },
    brief: { ca: 'Heu despertat tot el bloc disparant cava, cridant «BON ANY!» i menjant raïm amb 18 minuts d’antelació per culpa d’un vídeo de l’any passat.' },
    clues: [
      { ca: 'El televisor estava posat en pausa sense que ningú ho veiés.' },
      { ca: 'Els taps de cava van impactar contra el fanal del balcó.' },
      { ca: 'Vau acabar el raïm dels 12 grans i vau començar una segona tanda.' },
      { ca: 'Un veí va sortir amb bata cridant que encara faltava un quart.' },
      { ca: 'Insistiu que sou pioners de la «franja horària empordanesa».' },
      { ca: 'La culpa és de qui va portar un rellotge sense piles.' }
    ],
    questions: [
      {
        q: { ca: 'Com és que vau cridar «BON ANY!» 18 minuts abans de mitjanit?' },
        options: [
          { ca: 'La tele estava en pausa sense adonar-nos-en' },
          { ca: 'Era un vídeo de l’any passat' },
          { ca: 'Franja horària empordanesa pròpia' },
          { ca: 'Un rellotge sense piles ens va trair' }
        ]
      },
      {
        q: { ca: 'On van anar a parar els taps de cava de la primera tanda?' },
        options: [
          { ca: 'Contra el fanal del balcó' },
          { ca: 'Dins el plat d’escudella sobrant' },
          { ca: 'A la finestra del veí amb bata' },
          { ca: 'Encara estan volant ara mateix' }
        ]
      },
      {
        q: { ca: 'Què vau fer quan van arribar les campanades reals a les 00:00?' },
        options: [
          { ca: 'Repetir els 12 grans de raïm amb honor' },
          { ca: 'Fer veure que ja estàvem dormint' },
          { ca: 'Convidar el veí amb bata a neules' },
          { ca: 'Substituir el raïm per galets bullits' }
        ]
      }
    ]
  }
];

export const TIO_CONTROLS_DB = [
  { id: 'bateja', pack: 'nadal', type: 'tap', label: { ca: 'BATEJA EL TIÓ' }, verb: { ca: 'CLAVA COP AL TIÓ!' }, color: '#D48C2E' },
  { id: 'porro_ang', pack: 'sobretaula', type: 'slider', min: 1, max: 5, label: { ca: 'ANGLE PORRÓ' }, verb: { ca: 'POSA ANGLE PORRÓ AL {v}!' }, color: '#8E3B63' },
  { id: 'allioli', pack: 'sobretaula', type: 'toggle', label: { ca: 'TURBO ALLIOLI' }, verb: { ca: 'POSA TURBO ALLIOLI {v}!' }, color: '#F4B942' },
  { id: 'correfoc', pack: 'festa', type: 'slider', min: 1, max: 5, label: { ca: 'ESPURNES FOC' }, verb: { ca: 'PUJA ESPURNES AL {v}!' }, color: '#E05A2B' },
  { id: 'guiri', pack: 'barcelona', type: 'toggle', label: { ca: 'SILENCIA GUIRI' }, verb: { ca: 'POSA SILENCIA GUIRI {v}!' }, color: '#2A6F97' },
  { id: 'caganer_hide', pack: 'nadal', type: 'toggle', label: { ca: 'AMAGA CAGANER' }, verb: { ca: 'POSA AMAGA CAGANER {v}!' }, color: '#C82333' },
  { id: 'rodalies', pack: 'barcelona', type: 'tap', label: { ca: 'CULPA RODALIES' }, verb: { ca: 'PREM CULPA RODALIES!' }, color: '#E05A2B' },
  { id: 'gralla', pack: 'festa', type: 'slider', min: 1, max: 5, label: { ca: 'VOLUM GRALLA' }, verb: { ca: 'POSA VOLUM GRALLA AL {v}!' }, color: '#2E8B57' },
  { id: 'cava', pack: 'nadal', type: 'tap', label: { ca: 'OBRE EL CAVA' }, verb: { ca: 'PREM OBRE EL CAVA!' }, color: '#F4B942' },
  { id: 'iaia', pack: 'sobretaula', type: 'toggle', label: { ca: 'BLOQUEJA IAIA' }, verb: { ca: 'POSA BLOQUEJA IAIA {v}!' }, color: '#B56576' },
  { id: 'braves', pack: 'sobretaula', type: 'slider', min: 1, max: 5, label: { ca: 'PICANT BRAVES' }, verb: { ca: 'POSA PICANT BRAVES AL {v}!' }, color: '#C82333' },
  { id: 'fuet', pack: 'sobretaula', type: 'tap', label: { ca: 'TALLA EL FUET' }, verb: { ca: 'PREM TALLA EL FUET!' }, color: '#D48C2E' },
  { id: 'vermut_tap', pack: 'sobretaula', type: 'tap', label: { ca: 'OMPLE VERMUT' }, verb: { ca: 'PREM OMPLE VERMUT!' }, color: '#8E3B63' },
  { id: 'castell_lock', pack: 'festa', type: 'toggle', label: { ca: 'APRETA FAIXA' }, verb: { ca: 'POSA APRETA FAIXA {v}!' }, color: '#2A6F97' },
  { id: 'romesco', pack: 'sobretaula', type: 'slider', min: 1, max: 5, label: { ca: 'DOSI ROMESCO' }, verb: { ca: 'POSA ROMESCO AL {v}!' }, color: '#E05A2B' },
  { id: 'sardana', pack: 'festa', type: 'toggle', label: { ca: 'MODE SARDANA' }, verb: { ca: 'POSA MODE SARDANA {v}!' }, color: '#1957A6' },
  { id: 'traca', pack: 'festa', type: 'tap', label: { ca: 'ENCÉN TRACA' }, verb: { ca: 'PREM ENCÉN TRACA!' }, color: '#E03A2B' },
  { id: 'pan_tomaquet', pack: 'sobretaula', type: 'slider', min: 1, max: 5, label: { ca: 'OLI AL PA' }, verb: { ca: 'POSA OLI AL PA AL {v}!' }, color: '#197A54' },
  { id: 'bizum', pack: 'sobretaula', type: 'tap', label: { ca: 'COBRA BIZUM' }, verb: { ca: 'PREM COBRA BIZUM!' }, color: '#2A6F97' },
  { id: 'barretina_mode', pack: 'festa', type: 'toggle', label: { ca: 'BARRETINA PRO' }, verb: { ca: 'POSA BARRETINA PRO {v}!' }, color: '#E03A2B' },
  { id: 'calcots', pack: 'sobretaula', type: 'tap', label: { ca: 'GIRA CALÇOTS' }, verb: { ca: 'PREM GIRA CALÇOTS!' }, color: '#197A54' },
  { id: 'clara', pack: 'sobretaula', type: 'slider', min: 1, max: 5, label: { ca: 'NIVELL CLARA' }, verb: { ca: 'POSA NIVELL CLARA AL {v}!' }, color: '#F5B700' },
  { id: 'crema', pack: 'sobretaula', type: 'tap', label: { ca: 'CREMA LA CREMA' }, verb: { ca: 'PREM CREMA LA CREMA!' }, color: '#E05A2B' },
  { id: 'bicing', pack: 'barcelona', type: 'toggle', label: { ca: 'FRENA BICING' }, verb: { ca: 'POSA FRENA BICING {v}!' }, color: '#C82333' },
  { id: 'olives', pack: 'sobretaula', type: 'tap', label: { ca: 'OMPLE OLIVES' }, verb: { ca: 'PREM OMPLE OLIVES!' }, color: '#2E8B57' },
  { id: 'tabal', pack: 'festa', type: 'slider', min: 1, max: 5, label: { ca: 'RITME TABAL' }, verb: { ca: 'POSA RITME TABAL AL {v}!' }, color: '#7D2E5E' },
  { id: 'sogres', pack: 'nadal', type: 'toggle', label: { ca: 'EVITA SOGRES' }, verb: { ca: 'POSA EVITA SOGRES {v}!' }, color: '#B56576' },
  { id: 'escudella', pack: 'nadal', type: 'slider', min: 1, max: 5, label: { ca: 'CALOR OLLA' }, verb: { ca: 'POSA CALOR OLLA AL {v}!' }, color: '#E03A2B' },
  { id: 'enxaneta', pack: 'festa', type: 'tap', label: { ca: 'FA L’ALETA' }, verb: { ca: 'PREM FA L’ALETA!' }, color: '#1957A6' },
  { id: 'seny', pack: 'sobretaula', type: 'slider', min: 1, max: 5, label: { ca: 'DOSI DE SENY' }, verb: { ca: 'POSA DOSI SENY AL {v}!' }, color: '#2A6F97' },
  { id: 'rauxa_btn', pack: 'festa', type: 'tap', label: { ca: 'ACTIVA RAUXA' }, verb: { ca: 'PREM ACTIVA RAUXA!' }, color: '#E03A2B' },
  { id: 'mosquit', pack: 'costa_brava', type: 'tap', label: { ca: 'XAFA MOSQUIT' }, verb: { ca: 'PREM XAFA MOSQUIT!' }, color: '#D48C2E' },
  { id: 'gavina', pack: 'costa_brava', type: 'toggle', label: { ca: 'ESPANTA GAVINA' }, verb: { ca: 'POSA ESPANTA GAVINA {v}!' }, color: '#2A6F97' },
  { id: 'caragols', pack: 'girona', type: 'slider', min: 1, max: 5, label: { ca: 'SAL CARAGOLS' }, verb: { ca: 'POSA SAL CARAGOLS AL {v}!' }, color: '#197A54' },
  { id: 'croqueta', pack: 'sobretaula', type: 'tap', label: { ca: 'SALVA CROQUETA' }, verb: { ca: 'PREM SALVA CROQUETA!' }, color: '#F4B942' },
  { id: 'siesta', pack: 'costa_brava', type: 'toggle', label: { ca: 'MODE MIGDIADA' }, verb: { ca: 'POSA MODE MIGDIADA {v}!' }, color: '#8E3B63' },
  { id: 'tramuntana', pack: 'costa_brava', type: 'slider', min: 1, max: 5, label: { ca: 'TRAMUNTANA' }, verb: { ca: 'POSA TRAMUNTANA AL {v}!' }, color: '#1957A6' },
  { id: 'canelons', pack: 'nadal', type: 'tap', label: { ca: 'GRATINA FORN' }, verb: { ca: 'PREM GRATINA FORN!' }, color: '#E05A2B' },
  { id: 'ventilador', pack: 'barcelona', type: 'slider', min: 1, max: 5, label: { ca: 'VENTILADOR' }, verb: { ca: 'POSA VENTILADOR AL {v}!' }, color: '#2A6F97' },
  { id: 'silenci_veins', pack: 'barcelona', type: 'toggle', label: { ca: 'SHHH VEÏNS' }, verb: { ca: 'POSA SHHH VEÏNS {v}!' }, color: '#7D2E5E' },
  { id: 'lleona', pack: 'girona', type: 'tap', label: { ca: 'PETÓ LLEONA' }, verb: { ca: 'CLAVA PETÓ LLEONA!' }, color: '#D48C2E' },
  { id: 'onyar', pack: 'girona', type: 'tap', label: { ca: 'FOTO ONYAR' }, verb: { ca: 'PREM FOTO ONYAR!' }, color: '#E05A2B' },
  { id: 'flors', pack: 'girona', type: 'toggle', label: { ca: 'MODE FLORS' }, verb: { ca: 'POSA MODE FLORS {v}!' }, color: '#B56576' },
  { id: 'monstre_estany', pack: 'banyoles', type: 'tap', label: { ca: 'MONSTRE ESTANY' }, verb: { ca: 'CRIDA AL MONSTRE!' }, color: '#197A54' },
  { id: 'rem_estany', pack: 'banyoles', type: 'slider', min: 1, max: 5, label: { ca: 'RITME DE REM' }, verb: { ca: 'POSA RITME REM AL {v}!' }, color: '#2A6F97' },
  { id: 'pesquera', pack: 'banyoles', type: 'toggle', label: { ca: 'TANCA PESQUERA' }, verb: { ca: 'POSA PESQUERA {v}!' }, color: '#1957A6' },
  { id: 'garotes', pack: 'costa_brava', type: 'tap', label: { ca: 'PELA GAROTES' }, verb: { ca: 'PREM PELA GAROTES!' }, color: '#8E3B63' },
  { id: 'ronda', pack: 'costa_brava', type: 'slider', min: 1, max: 5, label: { ca: 'CAMÍ DE RONDA' }, verb: { ca: 'POSA RONDA {v}!' }, color: '#2E8B57' },
  { id: 'tortell', pack: 'nadal', type: 'tap', label: { ca: 'TALLA TORTELL' }, verb: { ca: 'PREM TALLA TORTELL!' }, color: '#D48C2E' },
  { id: 'campanades', pack: 'nadal', type: 'tap', label: { ca: 'MENJA RAÏM' }, verb: { ca: 'PREM MENJA RAÏM!' }, color: '#7D2E5E' }
];

export const RAUXA_DILEMMAS_DB = [
  {
    id: 'rx1',
    spice: 'vermut',
    pack: 'barcelona',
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
    pack: 'sobretaula',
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
    pack: 'festa',
    prompt: { ca: 'En ple Correfoc, una espurna et crema la jaqueta preferida davant del teu crush. Com reacciones?' },
    options: [
      { ca: 'Fer-te el dur mentre fas fum com un calçot' },
      { ca: 'Treure’t la jaqueta com en una pel·lícula èpica' },
      { ca: 'Tirar-te la cervesa per sobre i dir que és un bateig' },
      { ca: 'Cridar en falset i amagar-te darrere un desconegut' }
    ]
  },
  {
    id: 'rx4',
    spice: 'raval',
    pack: 'barcelona',
    prompt: { ca: 'Són les 4:15 AM al Raval. Et creues el teu ex agafat de la mà d’un guiri amb barret de "Visc la Sangria". Què fas?' },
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
    pack: 'festa',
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
    pack: 'sobretaula',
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
    pack: 'barcelona',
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
    pack: 'nadal',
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
    pack: 'sobretaula',
    prompt: { ca: 'Envies per error un àudio de 2 minuts criticant el dinar familiar... al propi grup de la família! Què fas?' },
    options: [
      { ca: 'Esborrar-lo en 0,3 segons i fingir que t’han hackejat' },
      { ca: 'Enviar 15 adhesius de gats perquè quedi enterrat' },
      { ca: 'Trucar a la iaia plorant i comprar-li unes postres' },
      { ca: 'Sortir del grup i comprar un bitllet cap a Menorca' }
    ]
  },
  {
    id: 'rx10',
    spice: 'vermut',
    pack: 'sobretaula',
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
    pack: 'festa',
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
    pack: 'barcelona',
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
    pack: 'sobretaula',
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
    pack: 'festa',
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
    pack: 'festa',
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
    pack: 'barcelona',
    prompt: { ca: 'A la taula del costat uns turistes suquen pa amb tomàquet dins la sangria. Com actues?' },
    options: [
      { ca: 'Gravar-ho d’amagat per enviar-ho a tots els grups' },
      { ca: 'Mirar-los fixament amb cara de decepció històrica' },
      { ca: 'Apropar-m’hi amablement a donar-los una classe exprés' },
      { ca: 'Demanar una altra ronda i riure fins plorar' }
    ]
  },
  {
    id: 'rx17',
    spice: 'vermut',
    pack: 'nadal',
    prompt: { ca: 'Arribes a casa de la sogra i el dinar porta 40 minuts cremant-se al forn, però ella somriu feliç. Què fas?' },
    options: [
      { ca: 'Agafar el plat més negre i dir "m’encanta ben cruixent!"' },
      { ca: 'Ofegar-ho discretament en allioli i esperar que passi' },
      { ca: 'Cridar "mireu, un pardal!" i canviar els plats' },
      { ca: 'Admetre-ho amb humor i encarregar pizzes pel grup' }
    ]
  },
  {
    id: 'rx18',
    spice: 'vermut',
    pack: 'sobretaula',
    prompt: { ca: 'Comparteixes un tupper de croquetes casolanes amb la colla i en cau una al terra de la cuina. Com actues?' },
    options: [
      { ca: 'Regla dels 5 segons: bufar fort i cap dins!' },
      { ca: 'Deixar-la a un plat a part "per si algú té molta gana"' },
      { ca: 'Menjar-me-la jo d’amagat perquè no ho vegi ningú' },
      { ca: 'Fer un minut de silenci solemne i llençar-la' }
    ]
  },
  {
    id: 'rx19',
    spice: 'correfoc',
    pack: 'sobretaula',
    prompt: { ca: 'Al grup de WhatsApp de la colla hi ha una discussió acalorada de 120 missatges mentre tu estaves dormint. Què fas?' },
    options: [
      { ca: 'Posar un dit amunt sense llegir res i seguir vivint' },
      { ca: 'Llegir-ho tot amb crispetes i no escriure ni una lletra' },
      { ca: 'Demanar un resum de 2 línies perquè "venies conduint"' },
      { ca: 'Tirar un meme incendiari i marxar corrents' }
    ]
  },
  {
    id: 'rx20',
    spice: 'correfoc',
    pack: 'festa',
    prompt: { ca: 'Et saluda pel carrer algú que et coneix pel nom i t’abraça fort... però no tens ni idea de qui és! Què fas?' },
    options: [
      { ca: 'Seguir el rotllo dient "ei, crac!" i "com va tot?"' },
      { ca: 'Preguntar-li com es diu a Instagram per llegir el perfil' },
      { ca: 'Confessar la veritat rient abans que sigui més incòmode' },
      { ca: 'Presentar-li un amic per forçar que digui el seu nom' }
    ]
  },
  {
    id: 'rx21',
    spice: 'raval',
    pack: 'sobretaula',
    prompt: { ca: 'Una amiga et confessa un secret molt gros i et diu "no li diguis a ningú". Quant triga a saber-ho la teva parella o millor amic?' },
    options: [
      { ca: '12 segons: "no li diguis a ningú que t’ho he dit"' },
      { ca: 'Mai! Una tomba és més xafardera que jo' },
      { ca: 'Ho explico sense dir noms (però tothom ho endevina)' },
      { ca: 'Només si surt el tema després de tres vermuts' }
    ]
  },
  {
    id: 'rx22',
    spice: 'vermut',
    pack: 'barcelona',
    prompt: { ca: 'Et quedes tancat a l’ascensor 25 minuts amb el veí que sempre es queixa del soroll. Què fas?' },
    options: [
      { ca: 'Fer conversa sobre el temps com si fóssiu íntims' },
      { ca: 'Mirar fixament el sostre fins que torni la llum' },
      { ca: 'Aprofitar per demanar perdó per aquella festa de fa 2 anys' },
      { ca: 'Fingir que no tens cobertura i jugar a la calculadora' }
    ]
  },
  {
    id: 'rx23',
    spice: 'correfoc',
    pack: 'costa_brava',
    prompt: { ca: 'L’últim dia de vacances a la Costa Brava et toca dividir el compte de l’Airbnb i hi ha 6 € que no quadren. Què fas?' },
    options: [
      { ca: 'Fer un Excel amb fórmules i tres colors' },
      { ca: 'Pagar els 6 € en silenci perquè pari el drama' },
      { ca: 'Obrir una votació anònima pel grup' },
      { ca: 'Oblidar-me de qui va comprar el paper higiènic' }
    ]
  },
  {
    id: 'rx24',
    spice: 'raval',
    pack: 'festa',
    prompt: { ca: 'T’envien una foto teva desastrosa de la nit passada i volen posar-la de foto de perfil del grup. Què negocies?' },
    options: [
      { ca: 'Amenaçar de treure l’arxiu secret de fotos del 2018' },
      { ca: 'Acceptar amb orgull: ja soc una llegenda' },
      { ca: 'Oferir pagar una ronda de canyes a canvi del silenci' },
      { ca: 'Retallar-la fins que només es vegi un got i el meu colze' }
    ]
  },
  {
    id: 'rx25',
    spice: 'vermut',
    pack: 'barcelona',
    prompt: { ca: 'Fas cua de 25 minuts per un croissant famós i just davant teu s’emporten l’últim. Com reacciones?' },
    options: [
      { ca: 'Mirar el comprador amb rancor silenciós però educat' },
      { ca: 'Comprar una ensaïmada gegant per venjança emocional' },
      { ca: 'Sortir sospirant "déu n’hi do" i anar al bar del davant' },
      { ca: 'Posar-me una altra vegada a la cua per la següent fornada' }
    ]
  },
  {
    id: 'rx26',
    spice: 'correfoc',
    pack: 'festa',
    prompt: { ca: 'Fas un viatge en cotxe amb la colla i et cedeixen el cable Bluetooth per posar música 1 hora. Quin és el teu moviment?' },
    options: [
      { ca: 'Clàssics de festa catalana perquè canti fins i tot el GPS' },
      { ca: 'Una llista "chill" molt estudiada per quedar de modern' },
      { ca: 'Una barreja bipolar d’òpera, reggaeton i rumba' },
      { ca: 'Entrar en pànic i demanar al copilot que triï ell' }
    ]
  },
  {
    id: 'rx27',
    spice: 'raval',
    pack: 'sobretaula',
    prompt: { ca: 'En una primera cita, l’altra persona diu que no li agrada el pa amb tomàquet perquè "mulla massa el pa". Què fas?' },
    options: [
      { ca: 'Demanar el compte mentre encara mastega' },
      { ca: 'Intentar salvar-la com una missió humanitària' },
      { ca: 'Acceptar-ho perquè com a mínim em toca la seva ració' },
      { ca: 'Riure pensant que és broma... i horroritzar-me en veure que no' }
    ]
  },
  {
    id: 'rx28',
    spice: 'correfoc',
    pack: 'barcelona',
    prompt: { ca: 'Promets ajudar un amic a fer una mudança un diumenge a les 9 AM. A les 8:45 et lleves mort de son. Què fas?' },
    options: [
      { ca: 'Anar-hi puntual però encarregar-me només dels coixins' },
      { ca: 'Inventar una gastro-tragèdia dramàtica però creïble' },
      { ca: 'Arribar a les 11:30 amb croissants perquè em perdonin' },
      { ca: 'Dir que vinc només a conduir la furgoneta i fer de DJ' }
    ]
  },
  {
    id: 'rx29',
    spice: 'vermut',
    pack: 'barcelona',
    prompt: { ca: 'Al metro s’asseu davant teu algú amb la música del mòbil a tot volum sense auriculars. Quin és el teu pla?' },
    options: [
      { ca: 'Bufar fort, girar els ulls i mirar la finestra indignat' },
      { ca: 'Posar-me jo els meus auriculars al màxim i patir en silenci' },
      { ca: 'Posar-li una de la cobla ben forta al costat per empatar' },
      { ca: 'Demanar-li amb tota l’educació del món que la baixi' }
    ]
  },
  {
    id: 'rx30',
    spice: 'raval',
    pack: 'festa',
    prompt: { ca: 'Un amic t’envia una foto de l’ex de la teva parella dient "mira amb qui s’ha embolicat!". Qui és?' },
    options: [
      { ca: 'Posar-me en mode detectiu CSI i analitzar cada píxel' },
      { ca: 'Trucar immediatament per comentar-ho en directe' },
      { ca: 'Fingir maduresa zen: "m’és igual" (i fer zoom)' },
      { ca: 'Enviar-li una captura d’un meme per no deixar proves' }
    ]
  },
  {
    id: 'rx31',
    spice: 'correfoc',
    pack: 'sobretaula',
    prompt: { ca: 'És la teva festa d’aniversari i el cambrer et porta un pastís amb bengala mentre tothom canta ben fort. On mires?' },
    options: [
      { ca: 'A la taula desitjant que la terra m’empassi sencer' },
      { ca: 'Aixecar el got i fer show com si fos un concert' },
      { ca: 'Buscar el responsable amb la mirada per venjar-me' },
      { ca: 'Somriure congelat 45 segons i bufar fortíssim' }
    ]
  },
  {
    id: 'rx32',
    spice: 'vermut',
    pack: 'sobretaula',
    prompt: { ca: 'A la calçotada et taques la samarreta preferida amb romesco just abans de la foto oficial de la colla. Solució?' },
    options: [
      { ca: 'Tapar-la amb una barra de pa o un got de vermut' },
      { ca: 'Posar-me al darrere i només treure mig cap' },
      { ca: 'Presumir de la taca com una medalla d’honor' },
      { ca: 'Posar-me el pitet fins a les postres i fer-ne moda' }
    ]
  },
  {
    id: 'rx33',
    spice: 'raval',
    pack: 'festa',
    prompt: { ca: 'T’adorms al Nitbús després d’una nit llarga i despertes a l’última parada d’un poble desconegut. Primer pas?' },
    options: [
      { ca: 'Trucar a la colla suplicant rescat a canvi de braves' },
      { ca: 'Entrar al primer bar obert a fer un cafè com un filòsof' },
      { ca: 'Activar la caminada èpica d’una hora i mitja amb música' },
      { ca: 'Seure al banc fins que surti el primer bus de tornada' }
    ]
  },
  {
    id: 'rx34',
    spice: 'correfoc',
    pack: 'barcelona',
    prompt: { ca: 'El teu cap et demana treballar "un momentet" un divendres a les 18:45 quan ja portes ulleres de sol. Què respons?' },
    options: [
      { ca: 'Fer veure que no ho he vist fins dilluns a les 9:03' },
      { ca: 'Contestar amb una foto de les muntanyes: "sense cobertura"' },
      { ca: 'Resoldre-ho en 4 minuts rondinant en veu alta' },
      { ca: 'Enviar un correu passivoagressiu molt educat i ple d’accents' }
    ]
  },
  {
    id: 'rx35',
    spice: 'vermut',
    pack: 'sobretaula',
    prompt: { ca: 'S’apunta al sopar un conegut que no beu ni menja gairebé res, però quan arriba el compte vol posar la seva propina exacta de 10 cèntims. Què fas?' },
    options: [
      { ca: 'Donar-li un toc subtil rient: "deixa-ho que ja ho cobreixo"' },
      { ca: 'Fer-li la mirada catalana d’observació històrica' },
      { ca: 'Comentar-ho durant 40 minuts al cotxe de tornada' },
      { ca: 'Oblidar el seu nom la pròxima vegada que muntem pla' }
    ]
  },
  {
    id: 'rx36',
    spice: 'raval',
    pack: 'sobretaula',
    prompt: { ca: 'Trobes el diari secret d’un amic damunt el seu sofà mentre ell és al lavabo. Quanta força de voluntat tens?' },
    options: [
      { ca: 'Zero contacte: miro cap a l’altre costat com un monjo' },
      { ca: 'Obrir només la primera pàgina "per veure si hi surto"' },
      { ca: 'Donar-li la volta perquè no em tempti més' },
      { ca: 'Tancar-lo amb un post-it que posi "no he mirat, ho juro"' }
    ]
  },
  {
    id: 'rx37',
    spice: 'vermut',
    pack: 'girona',
    prompt: { ca: 'A Temps de Flors hi ha 45 minuts de cua per fer una foto a les escales de la Catedral de Girona. Què fas?' },
    options: [
      { ca: 'Fer la cua mentre em queixo de la quantitat de gent' },
      { ca: 'Fer una foto torta des de lluny i marxar a fer un vermut' },
      { ca: 'Fingir que soc del jurat per colar-me dos metres' },
      { ca: 'Voltar pel Barri Vell cercant un racó sense ningú' }
    ]
  },
  {
    id: 'rx38',
    spice: 'correfoc',
    pack: 'girona',
    prompt: { ca: 'Un grup d’escolars et grava mentre intentes fer el petó al Cul de la Lleona i gairebé rellisques. Quina és la teva reacció?' },
    options: [
      { ca: 'Acabar el petó amb salutació teatral com si fos un xou' },
      { ca: 'Marxar caminant ràpid mirant el mòbil molt seriós' },
      { ca: 'Dir en veu alta «això és per la sort, eh!» i riure' },
      { ca: 'Aprofitar per demanar a un amic que em pugi a coll' }
    ]
  },
  {
    id: 'rx39',
    spice: 'raval',
    pack: 'girona',
    prompt: { ca: 'Són les 4 AM a les barraques de la Devesa per Sant Narcís: plou, hi ha fang fins als turmells i perds la colla. Pla?' },
    options: [
      { ca: 'Entrar a la barraca més animada i ballar fins que pari' },
      { ca: 'Cercar aixopluc sota un plàtan i enviar la ubicació 8 cops' },
      { ca: 'Comprar xurros calents mentre espero el miracle' },
      { ca: 'Marxar caminant cap a casa i demà ja riurem' }
    ]
  },
  {
    id: 'rx40',
    spice: 'vermut',
    pack: 'banyoles',
    prompt: { ca: 'Quedes amb un amic per fer una volta a l’Estany de tranquis i ell apareix amb mallot i rellotge amb cronòmetre. Què fas?' },
    options: [
      { ca: 'Fer veure que em ve una rampada als primers 500 metres' },
      { ca: 'Seguir el meu ritme i quedar directament al bar de la riba' },
      { ca: 'Intentar seguir-lo 2 minuts i acabar suant com un pollastre' },
      { ca: 'Demanar-li si ens podem aturar a mirar cada ànec' }
    ]
  },
  {
    id: 'rx41',
    spice: 'correfoc',
    pack: 'banyoles',
    prompt: { ca: 'El teu amic assegura pàlid que ha vist el Monstre de Banyoles davant d’una pesquera, però clarament és un tronc. Què respons?' },
    options: [
      { ca: 'Seguir-li el joc i gravar un documental fals al moment' },
      { ca: 'Recomanar-li que begui més aigua abans del segon vermut' },
      { ca: 'Cridar fort cap a l’aigua per veure si s’espanta el tronc' },
      { ca: 'Dir-li la veritat rient abans que truqui a la premsa' }
    ]
  },
  {
    id: 'rx42',
    spice: 'raval',
    pack: 'banyoles',
    prompt: { ca: 'Et cau la clau del cotxe a l’aigua freda de l’Estany prop de Porqueres just quan comença a fosquejar. Com actues?' },
    options: [
      { ca: 'Arremangar-me els pantalons i entrar-hi amb valentia' },
      { ca: 'Demanar a la colla un sorteig honest de qui s’hi tira' },
      { ca: 'Mirar amb la llanterna del mòbil esperant veure-la brillar' },
      { ca: 'Trucar al familiar de recanvi prometent un sopar gratis' }
    ]
  },
  {
    id: 'rx43',
    spice: 'vermut',
    pack: 'costa_brava',
    prompt: { ca: 'Després d’una hora de camí de ronda arribes a una caleta preciosa de Begur i descobreixes que està plena de formigues i garotes. Què fas?' },
    options: [
      { ca: 'Quedar-me igual: el paisatge compensa el sacrifici' },
      { ca: 'Aixecar el campament i tornar a una platja amb xiringuito' },
      { ca: 'Fer-me una foto ràpida per presumir i banyar-me 30 segons' },
      { ca: 'Penjar la bossa d’un pi i fer equilibri sobre la roca' }
    ]
  },
  {
    id: 'rx44',
    spice: 'correfoc',
    pack: 'costa_brava',
    prompt: { ca: 'La tramuntana a Cadaqués arrenca el teu para-sol i el planta al mig d’una terrassa elegant. Quin és el teu moviment?' },
    options: [
      { ca: 'Córrer darrere dient «perdó, perdó!» en to de vergonya' },
      { ca: 'Seure a la mateixa terrassa i fingir que el para-sol no és meu' },
      { ca: 'Recollir-lo somrient i dir «regal del Cap de Creus!»' },
      { ca: 'Enviar el més valent del grup a rescatar-lo amb dignitat' }
    ]
  },
  {
    id: 'rx45',
    spice: 'raval',
    pack: 'costa_brava',
    prompt: { ca: 'Al càmping de Tossa o Calella de Palafrugell, els veïns obren una cantada d’havaneres a la 1 AM. Com reacciones?' },
    options: [
      { ca: 'Sortir de la tenda i afegir-me al cor amb una manta' },
      { ca: 'Posar-me taps d’oïdes i comptar els segons fins que parin' },
      { ca: 'Oferir-los patates xips si em deixen demanar una cançó' },
      { ca: 'Desitjar fortament que giri el vent cap a l’altra banda' }
    ]
  },
  {
    id: 'rx46',
    spice: 'vermut',
    pack: 'nadal',
    prompt: { ca: 'En ple dinar de Sant Esteve la tieta pregunta davant de tota la taula «i tu, quan tindràs pis i parella?». Resposta?' },
    options: [
      { ca: 'Canviar de tema lloant fortament els canelons' },
      { ca: 'Dir «quan em toqui la grossa de Cap d’Any» i brindar' },
      { ca: 'Fingir que m’ofego amb una neula fins que girin la vista' },
      { ca: 'Retornar la pregunta a un cosí innocent del costat' }
    ]
  },
  {
    id: 'rx47',
    spice: 'correfoc',
    pack: 'nadal',
    prompt: { ca: 'Et toca fer cagar el Tió als nebots petits i descobreixes 5 minuts abans que has oblidat els regals al maleter. Què fas?' },
    options: [
      { ca: 'Allargar la cançó cinc vegades mentre algú baixa corrents' },
      { ca: 'Dir que el Tió necessita descansar i fer una pausa d’aigua' },
      { ca: 'Posar provisionalment una mandarina i un paquet de galetes' },
      { ca: 'Confessar rient que el Tió encara està negociant el preu' }
    ]
  },
  {
    id: 'rx48',
    spice: 'raval',
    pack: 'barcelona',
    prompt: { ca: 'Diumenge d’agost, sense aire condicionat, portes una nevera de platja gegant al metro cap a casa. Quina és la teva actitud?' },
    options: [
      { ca: 'Asseure’m sobre la nevera com si fos un tron reial' },
      { ca: 'Demanar perdó a cada passatger amb un somriure suat' },
      { ca: 'Repartir una beguda freda si algú em fa lloc al seient' },
      { ca: 'Prometre’m que mai més aniré a la platja sense cotxe' }
    ]
  },
  {
    id: 'rx49',
    spice: 'vermut',
    pack: 'nadal',
    prompt: { ca: 'T’obliga la família a fer de Satanàs o dimoni als Pastorets del poble, però et quedes en blanc al mig del monòleg. Com salves l’escena?' },
    options: [
      { ca: 'Improvisar una rima dolenta sobre els canelons de Sant Esteve' },
      { ca: 'Riure malèficament 12 segons i tirar més fum de l’infern' },
      { ca: 'Mirar en Rovelló desesperat perquè em xiuxiuegi la frase' },
      { ca: 'Assenyalar el públic i culpar la calor dels focus' }
    ]
  },
  {
    id: 'rx50',
    spice: 'correfoc',
    pack: 'nadal',
    prompt: { ca: 'T’adones que has portat un Tortell de Reis sencer... però t’has menjat la part on creies que hi havia la fava. Quina estratègia fas servir?' },
    options: [
      { ca: 'Fingir cara d’innocent i observar qui mossega el següent tros' },
      { ca: 'Admetre-ho rient i pagar el tortell de l’any vinent per honor' },
      { ca: 'Anunciar solemnement que «avui la fava porta mala sort»' },
      { ca: 'Distracció mestra assenyalant les neules i canviant el ganivet' }
    ]
  },
  {
    id: 'rx51',
    spice: 'vermut',
    pack: 'nadal',
    prompt: { ca: 'La padrina obre el pot d’escudella i carn d’olla després de 5 hores i hi ha una pilota de la mida d’un meló. Quin moviment fas?' },
    options: [
      { ca: 'Agafar el cullerot amb respecte històric i servir-me doble' },
      { ca: 'Assegurar que deixaré lloc pels torrons (mentida absoluta)' },
      { ca: 'Partir-la en quatre trossets discrets mentre ningú mira' },
      { ca: 'Acabar fent la migdiada abans que arribin les neules' }
    ]
  },
  {
    id: 'rx52',
    spice: 'raval',
    pack: 'nadal',
    prompt: { ca: 'Cap d’Any a casa dels amics: a les 23:59 encara no heu pelat el raïm ni obert el cava. Quin paper assumeixes?' },
    options: [
      { ca: 'Repartir 12 grans a granel com si fossin fitxes de casino' },
      { ca: 'Voler fer saltar el tap del cava i gairebé trencar un vidre' },
      { ca: 'Cridar «tranquils, això encara són els quarts!» (era mentida)' },
      { ca: 'Rendir-me i menjar un polvoró sencer mentre brinden' }
    ]
  }
];

export const ROUND_HEADLINES_DB = {
  caganer_bullseye: [
    'DIANA DE CAGANER! TELEPATIA PURA!',
    'CLAVAT AL MIL·LÍMETRE! QUINA COLLA!',
    'BRODAT! LLEGIU LA MENT COM UN LLIBRE!',
    'COM UN RELLOTGE! EL PORRÓ US APLAUDEIX!',
    'PURA SINCRONIA DE FESTA MAJOR!'
  ],
  caganer_close: [
    'BON SENY! PROU A PROP!',
    'FREGANT LA DIANA! CASTELL AMUNT!',
    'NO ESTÀ GENS MALAMENT, COLLA!',
    'GAIREBÉ CLAVAT! PASSA EL VERMUT!',
    'BEN ENFILAT! SEGUEIX EL RITME!'
  ],
  caganer_miss: [
    'DESCONCERT TOTAL! EL CASTELL TREMOLA!',
    'NI A PROP! US CAL UN ALTRE VERMUT!',
    'AQUESTA PISTA NO L’HA ENTÈS NI EL TIÓ!',
    'LLUNY DE LA DIANA! CULPEU RODALIES!',
    'ERROR DE CÀLCUL! S’HA ESCAPAT EL PORRÓ!'
  ],
  coartada_perfect: [
    'COARTADA IMPECABLE! CAS ARXIVAT!',
    'MENTIDERS PROFESSIONALS! L’INSPECTOR APLAUDEIX!',
    'HISTÒRIA QUADRADÍSSIMA! NINGÚ SOSPITA RES!',
    'COARTADA DE PEL·LÍCULA! LLIBERTAT TOTAL!',
    'EXACTAMENT IGUALS! NI EN SHERLOCK US ENXAMPA!'
  ],
  coartada_pass: [
    'L’INSPECTOR S’HO HA EMPASSAT PELS PÈLS!',
    'SALVATS PER LA CAMPANA! COARTADA VÀLIDA!',
    'UNA MICA TREMOLOSA, PERÒ HA COLAT!',
    'DIES MILLORS I PITJORS: LLIURES PER AVUI!',
    'PELS PÈLS! NO US GIREU EN SORTIR!'
  ],
  coartada_fail: [
    'COARTADA ENFONSADA! US HEU DELATAT!',
    'CADA U HA DIT LA SEVA! CAP AL CALABÓS!',
    'CONTRADICCIONS PER TOT ARREU!',
    'ENXAMPATS! QUI HA XERRAT ABANS D’HORA?',
    'LA POLICIA RIU: US FALTAVA ASSAIG!'
  ],
  tio_win: [
    'EL TIÓ HA CAGAT TORRÓ D’OR!',
    'CAOS CONTROLAT! QUINS CRITS MÉS GLORIOSOS!',
    'SINCRONIA DE FESTA MAJOR! TIÓ SUPERAT!',
    'QUINA VELOCITAT! NI LA TRACA S’HO CREU!',
    'BOTONS FUMANT! EL TIÓ APLAUDEIX!'
  ],
  tio_pinya_win: [
    'PINYA LLEGENDÀRIA! TIÓ SUPERAT!',
    'FORÇA, EQUILIBRI I CRITS! TORRÓ PER TOTHOM!',
    'UNITAT ABSOLUTA! PINYA DE CINC ESTRELLES!',
    'TOTA LA COLLA A UNA! CAOS DOMAT!'
  ],
  tio_survive: [
    'HEU SOBREVISCUT AL CAOS DEL TIÓ!',
    'PELS PÈLS, PERÒ EL TIÓ HA CAGAT!',
    'SUDOR, CRITS I VICTÒRIA PELS PÈLS!',
    'NO HA ESTAT BONIC, PERÒ HA FUNCIONAT!'
  ],
  tio_fail: [
    'EL TIÓ HA CAGAT CARBÓ!',
    'MASSA CRITS I POCS BOTONS! CARBÓ PUR!',
    'DESCOORDINACIÓ TOTAL! TORNAREM A ASSAJAR!',
    'EL TIÓ US MIRA AMB DECEPCIÓ!'
  ],
  rauxa_perfect: [
    'CONEIXEU LA COLLA QUE FA POR!',
    'ENCERT ABSOLUT! NO TENIU SECRETS!',
    'CLAVAT! US CONEIXEU MILLOR QUE LA IAIA!',
    'PLE TOTAL! SOU UNA SOLA MENT!',
    'ZERO SORPRESES! AMICS DE PER VIDA!'
  ],
  rauxa_pass: [
    'BONA LECTURA DEL PERSONATGE!',
    'LA MAJORIA HO HA VIST VENIR!',
    'PROU CLAR! LA COLLA US TÉ FITXATS!',
    'GAIREBÉ UN PLE! MOLT BEN LLEGIT!'
  ],
  rauxa_fail: [
    'DESCOBERTS! NO US CONEIXEU GENS!',
    'SORPRESA TOTAL! NINGÚ S’HO ESPERAVA!',
    'CANVI DE GUIÓ! US HA ENGANYAT A TOTS!',
    'PERÒ QUÈ ACABEM DE DESCOBRIR?!'
  ],
  dites_win: [
    'MESTRES DEL DICCIONARI! NINGÚ US ENREDARÀ!',
    'QUINA SAVIESA POPULAR! NI EN POMPEU FABRA!',
    'CLAVADA! CONEIXEU ELS MOTS DE CASA!',
    'PURA CULTURA VIVA! UN PUNTÀS DE COLLA!'
  ],
  dites_tricked: [
    'ENREDATS DE PLE! QUINA MENTIDA MÉS FINA!',
    'HA COLAT FINS AL FONS! PREMI AL MILLOR INVENT!',
    'LA COLLA S’HA CREGUT UNA BARBARITAT!',
    'QUE BONA L’EXCUSA! FINS I TOT SEMBLAVA REAL!'
  ],
  dites_fail: [
    'US HAN ENREDAT A TOTS! CAL REPASSAR DITES!',
    'CAP ENCERT! MILLOR TORNEU A PARLAR AMB LA IAIA!',
    'NI A PROP! TOTHOM HA VOTAT UN INVENT!'
  ],
  bomba_win: [
    'BOMBA DESACTIVADA! QUINS REFLEXOS DE COLLA!',
    'PASSADES PERFECTES! NI UN ESGLAI!',
    'RITME INFERNAL! LA BOMBA S’HA RENDIT!',
    'SUPERVIVÈNCIA TOTAL! APLAUSOS A LA TAULA!'
  ],
  bomba_boom: [
    'BUM! HA PETAT A LES MANS! QUIN ENSURT!',
    'MASSA LENTS! EL TEMPS NO PERDONA!',
    'CENDRES I RIALLES! LA PRÒXIMA MÉS RÀPID!',
    'EXPLOSIÓ TOTAL! CAL UN ALTRE CAFÈ!'
  ],
  qui_colla_consensus: [
    'CONSENS ABSOLUT! US TENIU BEN FITXATS!',
    'TOTHOM HO SAP! ZERO DUBTES A LA TAULA!',
    'UNITAT TOTAL! NO ES POT AMAGAR LA REALITAT!',
    'DECISIÓ UNÀNIME! LA COLLA HA PARLAT!'
  ],
  qui_colla_split: [
    'OPINIONS DIVIDIDES! HI HA DEBAT PER ESTONA!',
    'CADA U VOTA EL SEU! CAP ACORD CLAR!',
    'EMPAT DE SOSPITES! TOTHOM ASSENYALA TOTHOM!',
    'CONFUSIÓ TOTAL! CAL UN SEGON VERMUT!'
  ],
  preu_just_bullseye: [
    'CLAVAT! QUIN ULL DE FALCÓ!',
    'EXACTE AL MIL·LÍMETRE! HO SABIES O QUÈ?!',
    'PREU JUST SUPERAT! RESPECTE TOTAL!',
    'PROU A PROP PER GUANYAR EL PREMI!'
  ],
  preu_just_close: ['PROU A PROP! BON CÀLCUL, COLLA!', 'BONA ESTIMACIÓ! FREGANT LA XIFRA!', 'NO ESTÀ GENS MALAMENT! BON SENTIT COMÚ!'],
  preu_just_miss: ['LLUNYÍSSIM! HEU DISPARAT A CEGUES!', 'ERROR DE CÀLCUL MONUMENTAL! TORNAREM A PROVAR!', 'NI A PROP! US FALTAVA UNA CALCULADORA!']
};
