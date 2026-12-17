/**
 * Base de données des mots romantiques.
 * Format : { mot, signification, quote }
 * Vous pouvez librement ajouter, modifier ou supprimer des entrées ici.
 */
export const ROMANTIC_WORDS = [
  {
    mot: "Ineffable",
    signification: "Ce qui est si beau, si profond ou si intense qu'aucun mot ne suffit à l'exprimer pleinement.",
    quote: "« Il est des silences entre deux cœurs qui disent l'ineffable mieux que tous les poèmes du monde. »"
  },
  // {
  //   mot: "Énamourer",
  //   signification: "S'éprendre d'un amour profond, tendre et soudain ; laisser son cœur se remplir d'une douce fascination.",
  //   quote: "« Je me suis énamouré de toi comme on s'émerveille devant une aurore : sans pouvoir détourner le regard. »"
  // },
  // {
  //   mot: "Sérendipité",
  //   signification: "L'art merveilleux de faire par hasard une rencontre inattendue qui illumine toute une existence.",
  //   quote: "« Tu es ma plus belle sérendipité : celle que je ne cherchais pas et sans qui rien n'a plus de sens. »"
  // },
  // {
  //   mot: "Alchimie",
  //   signification: "Cette magie invisible et inexplicable qui transforme deux âmes ordinaires en un lien d'or pur.",
  //   quote: "« Entre nos mains qui s'effleurent naît une alchimie que la raison renonce à comprendre. »"
  // },
  // {
  //   mot: "Étreinte",
  //   signification: "L'instant suspendu où deux corps se rapprochent pour ne former qu'un seul refuge contre le monde.",
  //   quote: "« Dans ton étreinte, le temps s'arrête et l'univers entier retrouve enfin sa place. »"
  // },
  // {
  //   mot: "Murmure",
  //   signification: "Une confidence soufflée à voix basse, si proche qu'elle semble écrite directement sur la peau.",
  //   quote: "« Tes murmures dans la nuit valent toutes les symphonies que les étoiles pourraient jouer. »"
  // },
  // {
  //   mot: "Ferveur",
  //   signification: "Une ardeur lumineuse et sincère du cœur, un élan passionné qui ne connaît ni tiédeur ni doute.",
  //   quote: "« Aimer avec ferveur, c'est offrir à chaque jour la promesse d'un premier matin. »"
  // },
  // {
  //   mot: "Tendresse",
  //   signification: "La forme la plus douce et la plus durable de l'amour, faite d'attention, de délicatesse et de chaleur.",
  //   quote: "« La tendresse est le repos de la passion, l'endroit où le cœur respire sans jamais craindre. »"
  // },
  // {
  //   mot: "Ivresse",
  //   signification: "Un étourdissement délicieux de l'âme, un bonheur si vif qu'il fait danser les pensées.",
  //   quote: "« Un seul de tes sourires suffit à me plonger dans une ivresse dont je ne veux jamais guérir. »"
  // },
  // {
  //   mot: "Éclosion",
  //   signification: "L'ouverture lente et miraculeuse d'un sentiment qui fleurit à la lumière d'un autre regard.",
  //   quote: "« Depuis que tu es là, chaque saison en moi ressemble à l'éclosion d'un printemps éternel. »"
  // },
  // {
  //   mot: "Crépuscule",
  //   signification: "Cette heure dorée et veloutée où le jour enlace la nuit, propice aux aveux et aux songes.",
  //   quote: "« Au crépuscule, quand le ciel rougit, je reconnais la couleur exacte de mon cœur près de toi. »"
  // },
  // {
  //   mot: "Harmonie",
  //   signification: "L'accord parfait de deux âmes qui vibrent à l'unisson tout en célébrant leurs nuances.",
  //   quote: "« Nous sommes deux notes différentes qui, réunies, composent la plus pure harmonie. »"
  // },
  // {
  //   mot: "Rêverie",
  //   signification: "Un voyage doux et éveillé où l'imagination dessine des mondes habités par l'être aimé.",
  //   quote: "« Chacune de mes rêveries finit toujours par emprunter le chemin qui mène à ton sourire. »"
  // },
  // {
  //   mot: "Soupir",
  //   signification: "Un souffle léger qui s'échappe des lèvres quand le cœur déborde d'émotion ou de désir.",
  //   quote: "« Un soupir partagé dans le silence pèse parfois plus lourd que mille serments. »"
  // },
  // {
  //   mot: "Velours",
  //   signification: "Une douceur enveloppante et soyeuse, image des gestes patients et des nuits apaisées.",
  //   quote: "« Ta voix a la douceur du velours sur mes pensées les plus agitées. »"
  // },
  // {
  //   mot: "Aurore",
  //   signification: "La première lueur rose à l'horizon, symbole d'un amour qui renouvelle chaque matin la beauté du monde.",
  //   quote: "« Tu es l'aurore qui dissipe mes ombres avant même que je sache qu'il faisait nuit. »"
  // },
  // {
  //   mot: "Caresse",
  //   signification: "Un effleurement plein de grâce qui dit sans parole : je suis là, je te sens, je t'aime.",
  //   quote: "« Une caresse déposée avec amour laisse sur l'âme une empreinte que les années n'effacent pas. »"
  // },
  // {
  //   mot: "Envoûtement",
  //   signification: "Un charme profond et magnétique qui captive l'esprit et retient le cœur dans un doux sortilège.",
  //   quote: "« Il y a dans ton regard un envoûtement si lumineux que je m'y perds avec bonheur. »"
  // },
  // {
  //   mot: "Éternité",
  //   signification: "Non pas une durée infinie, mais un instant d'amour si absolu qu'il échappe au passage du temps.",
  //   quote: "« Une seconde passée dans tes yeux contient toute l'éternité dont j'ai jamais rêvé. »"
  // },
  // {
  //   mot: "Flamme",
  //   signification: "La lumière ardente et vivante qui réchauffe deux êtres et résiste aux vents contraires.",
  //   quote: "« Garde près de toi cette flamme secrète : tant qu'elle danse, nos cœurs ne connaîtront jamais l'hiver. »"
  // },
  // {
  //   mot: "Luminescence",
  //   signification: "Une lueur douce qui rayonne dans l'obscurité, comme un amour sincère qui éclaire sans brûler.",
  //   quote: "« Ton amour a cette luminescence rare qui révèle la beauté cachée des nuits les plus sombres. »"
  // },
  // {
  //   mot: "Mélodie",
  //   signification: "Le rythme secret d'une voix, d'un rire ou d'un battement de cœur que l'on reconnaîtrait entre mille.",
  //   quote: "« Ton rire est la mélodie que mon cœur fredonne même lorsque la pièce est silencieuse. »"
  // },
  // {
  //   mot: "Promesse",
  //   signification: "Un fil d'or tendu vers demain, tissé de confiance, de fidélité et d'espérance partagée.",
  //   quote: "« Je ne te promets pas un ciel sans nuages, mais ma main dans la tienne sous chaque étoile. »"
  // },
  // {
  //   mot: "Refuge",
  //   signification: "L'espace sacré où l'on peut déposer ses armures et être aimé exactement tel que l'on est.",
  //   quote: "« Au milieu du tumulte du monde, ton épaule est mon plus doux refuge. »"
  // },
  // {
  //   mot: "Sillage",
  //   signification: "La trace délicate d'un parfum, d'une présence ou d'un souvenir qui flotte encore après un passage.",
  //   quote: "« Même lorsque tu t'éloignes, ton sillage continue d'illuminer l'air autour de moi. »"
  // },
  // {
  //   mot: "Solstice",
  //   signification: "Le point culminant de la lumière, instant rare où l'amour atteint sa plus haute plénitude.",
  //   quote: "« Notre rencontre fut un solstice : le jour où la lumière a décidé de rester plus longtemps. »"
  // },
  // {
  //   mot: "Sortilège",
  //   signification: "Un enchantement délicat qui fait paraître le monde plus vibrant dès que deux regards se croisent.",
  //   quote: "« Quel doux sortilège as-tu jeté sur mes jours pour que tout porte désormais ton éclat ? »"
  // },
  // {
  //   mot: "Symbiose",
  //   signification: "L'union profonde de deux êtres qui s'enrichissent mutuellement et grandissent ensemble.",
  //   quote: "« En symbiose parfaite, nos deux libertés s'entrelacent sans jamais se retenir. »"
  // },
  // {
  //   mot: "Vertige",
  //   signification: "Le frisson délicieux de tomber amoureux, entre abandon total et sensation de voler.",
  //   quote: "« T'aimer est le seul vertige où l'on se sent pousser des ailes en tombant. »"
  // },
  // {
  //   mot: "Volupté",
  //   signification: "Un plaisir des sens et de l'âme savouré avec lenteur, présence et émerveillement.",
  //   quote: "« Il existe une volupté infinie dans le simple fait de regarder le temps passer à tes côtés. »"
  // },
  // {
  //   mot: "Zéphyr",
  //   signification: "Une brise tiède et légère qui caresse le visage et porte les mots doux d'un cœur à l'autre.",
  //   quote: "« Que le zéphyr dépose sur tes joues tous les baisers que la distance retient ce soir. »"
  // },
  // {
  //   mot: "Émerveillement",
  //   signification: "La capacité précieuse de redécouvrir chaque jour l'être aimé avec des yeux neufs et éblouis.",
  //   quote: "« Le vrai secret de l'amour n'est pas l'habitude, mais l'émerveillement renouvelé. »"
  // },
  // {
  //   mot: "Destinée",
  //   signification: "Le fil invisible qui rapproche deux chemins lointains jusqu'au moment exact où ils devaient se croiser.",
  //   quote: "« Nos pas se cherchaient depuis longtemps, guidés en secret par la même destinée. »"
  // },
  // {
  //   mot: "Sérénité",
  //   signification: "La paix profonde qui habite deux cœurs lorsqu'ils savent qu'ils sont enfin rentrés à la maison.",
  //   quote: "« Près de toi, même le silence devient une sérénité qui guérit toutes les tempêtes. »"
  // },
  // {
  //   mot: "Élan",
  //   signification: "Le mouvement irrésistible et sincère qui pousse l'âme entière vers celle qu'elle a choisie.",
  //   quote: "« Mon cœur n'a pas hésité : il a suivi son premier élan, et cet élan portait ton nom. »"
  // },
  // {
  //   mot: "Infini",
  //   signification: "Un horizon sans frontière, à l'image des sentiments qui grandissent à mesure qu'on les partage.",
  //   quote: "« Entre ce que je ressens et ce que je peux dire, il y a tout l'infini d'une nuit étoilée. »"
  // },
  // {
  //   mot: "Écho",
  //   signification: "La résonance tendre d'une émotion qui répond à une autre, multipliant la beauté de chaque instant.",
  //   quote: "« Chaque battement de mon cœur trouve son plus juste écho dans le tien. »"
  // },
  // {
  //   mot: "Clair de lune",
  //   signification: "Cette lumière argentée et complice qui transforme les promesses nocturnes en souvenirs éternels.",
  //   quote: "« Sous le clair de lune, nos ombres se rejoignent avant même que nos mains ne se touchent. »"
  // },
  // {
  //   mot: "Baiser",
  //   signification: "Un poème écrit sans encre, scellant sur les lèvres ce que le cœur n'osait plus garder secret.",
  //   quote: "« Un baiser est une étincelle qui apprend au temps comment suspendre son vol. »"
  // },
  // {
  //   mot: "Étoile",
  //   signification: "Un repère lumineux dans la nuit, celle vers qui l'on lève toujours les yeux pour retrouver son chemin.",
  //   quote: "« Parmi les milliards de lumières du ciel, tu restes l'unique étoile qui guide mes rêves. »"
  // },
  {
    mot: "التَّأَنِّي",
    signification: "التدبّر والتأمّل بهدوء في الصعاب والمحن، مما يجعل تجاوزها أسهل وأهون.",
    quote: "« ومَنْ لم يزلْ يرعَى الشدائدَ فِكرُهُ ........ على مَهَلٍ هانتْ عليه الشدائدُ »"
  },
  {
    mot: "الحُبّ",
    signification: "شعورٌ دافئ يزهر ويتجدد في القلب يوماً بعد يوم، تماماً كالزهور التي تنمو بالرعاية.",
    quote: "« حبك في قلبي ينمو كالزهور. »"
  },
  {
    mot: "السَّعْي",
    signification: "المثابرة والعمل الدؤوب هما مفتاح التوفيق، فالأقدار تبارك دائماً خطوات المجتهدين.",
    quote: "« السماء مع السَّعْي. »"
  },
  {
    mot: "السَّعَادَة",
    signification: "شعورٌ بالبهجة والطمأنينة يزهر في الروح كالزهور، ويمنح الحياة لونها وعطرها.",
    quote: "« السعادة كالزهور، تزهر أينما وُجدت الرعاية والصفاء. »"
  },
];
