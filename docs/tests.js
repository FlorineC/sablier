// tests/specs.ts
var SPECS = [
  // ---------- L. Listes multiples ----------
  { id: "L1", group: "Listes en parall\xE8le", title: "Plusieurs listes", detail: "On peut cr\xE9er, renommer et supprimer des listes. Il y en a toujours au moins une. Une liste supprim\xE9e peut \xEAtre restaur\xE9e via \xAB Annuler \xBB." },
  { id: "L2", group: "Listes en parall\xE8le", title: "S\xE9lecteur de listes", detail: "En haut, un seul bouton montre la liste ouverte (point anim\xE9 si elle tourne, temps restant de sa t\xE2che en cours) et, s'il y en a, le nombre d'autres listes qui tournent (\xAB +1 \u23F1 \xBB). Le toucher ouvre la liste de toutes les listes, chacune avec son \xE9tat, sa t\xE2che en cours et son minuteur, et \xAB Nouvelle liste \xBB." },
  { id: "L3", group: "Listes en parall\xE8le", title: "Minuteurs simultan\xE9s", detail: "Chaque liste a son propre minuteur : plusieurs listes peuvent tourner en m\xEAme temps, ind\xE9pendamment. Dans une m\xEAme liste, une seule t\xE2che tourne \xE0 la fois." },
  { id: "L4", group: "Listes en parall\xE8le", title: "Vue d'ensemble des minuteurs", detail: "Pas de barre ni de widget suppl\xE9mentaire pour les autres listes : leurs minuteurs restent visibles dans les pastilles (point anim\xE9 + temps restant), un toucher ouvre la liste." },
  { id: "L6", group: "Listes en parall\xE8le", title: "Liste pr\xE9c\xE9dente / suivante", detail: "Les fl\xE8ches \u2039 \u203A de part et d'autre du s\xE9lecteur ouvrent la liste pr\xE9c\xE9dente ou suivante (masqu\xE9es quand il n'y a qu'une liste, gris\xE9es aux extr\xE9mit\xE9s). Clavier : [ et ]." },
  { id: "L5", group: "Listes en parall\xE8le", title: "D\xE9placer une t\xE2che vers une autre liste", detail: "Depuis le menu d'une t\xE2che ; si elle tournait, elle est mise en pause et son temps pass\xE9 est conserv\xE9." },
  // ---------- A. Tâches ----------
  { id: "A1", group: "T\xE2ches", title: "Ajout rapide", detail: "Un champ, plac\xE9 juste sous la carte \xAB Maintenant \xBB (au-dessus de la file), ajoute une t\xE2che \xE0 la liste ouverte avec Entr\xE9e. Titre obligatoire (espaces ignor\xE9s). Ajout en fin de liste par d\xE9faut." },
  { id: "A12", group: "T\xE2ches", title: "Ajouter en haut", detail: "Le bouton \u2912 \xE0 c\xF4t\xE9 du champ (ou Maj+Entr\xE9e) ajoute la t\xE2che en haut de la liste : juste apr\xE8s la t\xE2che en cours s'il y en a une, sinon elle devient la prochaine." },
  { id: "A13", group: "T\xE2ches", title: "Ins\xE9rer apr\xE8s une t\xE2che", detail: "Le bouton \xAB Ins\xE9rer \xBB d'une carte de la file ouvre un champ juste en dessous : Entr\xE9e ajoute la t\xE2che apr\xE8s celle-ci, et le champ reste ouvert sous la nouvelle t\xE2che pour en encha\xEEner d'autres ; \xC9chap ou \u2715 le ferme. Pour ins\xE9rer apr\xE8s la t\xE2che en cours : bouton \u2912 du champ d'ajout (ou Maj+Entr\xE9e)." },
  { id: "A14", group: "T\xE2ches", title: "Notes d'une t\xE2che", detail: "Une t\xE2che peut porter des notes (1 000 caract\xE8res au plus), par exemple le lien et le mot de passe d'un film : elles s'affichent sous le titre sur la carte de la file, la carte \xAB Maintenant \xBB et la vue maximis\xE9e, les liens sont cliquables (s'ouvrent dans un nouvel onglet), et elles se modifient dans la fiche \xAB Modifier \xBB." },
  { id: "A15", group: "T\xE2ches", title: "Heure pr\xE9vue d'une t\xE2che (rendez-vous)", detail: "Une t\xE2che peut avoir une heure pr\xE9vue (HH:MM), par exemple un rendez-vous : elle s'affiche \xAB \u23F0 12:05 \xBB sur la carte et la carte \xAB Maintenant \xBB, et c'est une contrainte : les t\xE2ches d'avant sont raccourcies au prorata pour qu'elle commence \xE0 l'heure (comme une fin voulue pos\xE9e sur la t\xE2che d'avant), jamais allong\xE9es ; avec de la marge, elle reste \xE0 son heure dans le planning et les suivantes partent de l\xE0. La contrainte suit la t\xE2che quand on la d\xE9place. Le badge souligne quand les t\xE2ches d'avant sont raccourcies et passe en rouge si l'heure est d\xE9pass\xE9e. L'heure vaut pour le jour de la liste si elle est dat\xE9e (journ\xE9es du planificateur), sinon pour le jour o\xF9 on la pose." },
  { id: "A2", group: "T\xE2ches", title: "Dur\xE9e dans la saisie", detail: "Une dur\xE9e en fin de saisie est reconnue et retir\xE9e du titre : \xAB 15 \xBB, \xAB 15m \xBB, \xAB 15 min \xBB, \xAB 1h \xBB, \xAB 1h30 \xBB, \xAB 1h 30m \xBB, \xAB 1,5h \xBB, \xAB 90' \xBB. Sinon : dur\xE9e par d\xE9faut des r\xE9glages." },
  { id: "A3", group: "T\xE2ches", title: "Dur\xE9e pr\xE9vue", detail: "La dur\xE9e pr\xE9vue s'affiche et se tape au format du minuteur : \xAB 25:00 \xBB, \xAB 01:30:00 \xBB \xE0 partir d'une heure (on peut aussi taper \xAB 25 \xBB, \xAB 90 \xBB, \xAB 1:30:00 \xBB, \xAB 1h30 \xBB). Entre 1 seconde et 600 minutes ; une valeur invalide est ignor\xE9e. Les \xE9tapes de routine utilisent le m\xEAme format (arrondi \xE0 la minute). En entrant dans le champ, toute la dur\xE9e est s\xE9lectionn\xE9e : on tape directement la nouvelle valeur, sans effacer." },
  { id: "A4", group: "T\xE2ches", title: "Emoji automatique", detail: "Sans emoji choisi, il est sugg\xE9r\xE9 d'apr\xE8s le titre : d'abord un dictionnaire de mots-cl\xE9s courants (FR/EN, sans accents, mots entiers \u2014 \xAB repas \xBB ne reconna\xEEt pas \xAB repasser \xBB), sinon les noms et mots-cl\xE9s fran\xE7ais de la base compl\xE8te (\u2248 1 800 emojis : nom exact > mot du nom > mot-cl\xE9, pluriels admis, petits mots ignor\xE9s). Quand on renomme une t\xE2che ou une \xE9tape, l'emoji automatique suit le nouveau titre ; un emoji choisi \xE0 la main est conserv\xE9. Une t\xE2che ajout\xE9e avec le titre d'une \xE9tape de routine (\xE0 la casse, aux accents et aux parenth\xE8ses pr\xE8s) reprend l'emoji choisi dans la routine \u2014 dans l'appli comme depuis le planificateur. D\xE9faut : \u{1F4CC} (l'ancien d\xE9faut \u{1F9E0} est remplac\xE9, sauf si le titre parle de cerveau)." },
  { id: "A5", group: "T\xE2ches", title: "\xC9dition", detail: "Titre et dur\xE9e modifiables directement dans la carte (dur\xE9e affich\xE9e sous le titre, avec le temps restant si la t\xE2che est entam\xE9e). L'emoji se change en touchant l'emoji : sur une carte (toucher sans glisser), sur la carte \xAB Maintenant \xBB ou dans la fiche \xAB Modifier \xBB ; le s\xE9lecteur (\u2248 1 800 emojis, cat\xE9gories, recherche en fran\xE7ais insensible aux accents, r\xE9cents, choix automatique) n'appara\xEEt qu'\xE0 ce moment-l\xE0. Un titre vid\xE9 est refus\xE9." },
  { id: "A6", group: "T\xE2ches", title: "R\xE9ordonner", detail: "On r\xE9ordonne avec la colonne de fl\xE8ches \xE0 gauche de chaque carte (tout en haut, monter, descendre, tout en bas), en touchant une fl\xE8che ou en glissant cette colonne : seule elle sert de poign\xE9e (glisser ailleurs fait d\xE9filer la page) et la fl\xE8che gliss\xE9e ne s'active pas en plus. Toucher l'emoji ouvre le s\xE9lecteur d'emoji, et toucher un jalon ouvre sa fiche (au doigt comme \xE0 la souris, la fiche reste ouverte). Pendant le glisser, la carte tenue suit le doigt, en transparence et l\xE9g\xE8rement soulev\xE9e ; les autres cartes glissent en douceur pour lui faire de la place (sans animation si \xAB r\xE9duire les animations \xBB est activ\xE9). Le r\xE9ordonnancement ne perd jamais de t\xE2che." },
  { id: "A10", group: "T\xE2ches", title: "Glisser vers \xAB Maintenant \xBB", detail: "Glisser une t\xE2che de la file au-dessus de la file (sur la carte \xAB Maintenant \xBB ou le champ d'ajout) en fait la t\xE2che courante : elle d\xE9marre si la liste tournait, reste en pause si la liste \xE9tait en pause, devient \xAB Prochaine \xBB sinon. L'ancienne t\xE2che courante repasse en t\xEAte de file avec son temps." },
  { id: "A11", group: "T\xE2ches", title: "Tout en haut / tout en bas", detail: "Fl\xE8ches de la carte : \xAB Tout en haut \xBB en fait la t\xE2che courante (comme la glisser sur \xAB Maintenant \xBB) ; \xAB Monter \xBB d'un cran, et sur la premi\xE8re carte de la file \xAB Monter \xBB en fait aussi la t\xE2che courante ; \xAB Descendre \xBB d'un cran ; \xAB Tout en bas \xBB en fin de liste. Les fl\xE8ches impossibles sont gris\xE9es. Les jalons \xAB Fin voulue \xBB restent \xE0 leur place dans la file quand on r\xE9ordonne (T3)." },
  { id: "A7", group: "T\xE2ches", title: "Dupliquer", detail: "Duplique juste en dessous, nouvel id, temps pass\xE9 \xE0 z\xE9ro." },
  { id: "A8", group: "T\xE2ches", title: "Supprimer avec annulation", detail: "En un geste : bouton Supprimer de chaque carte de la file, bouton \u{1F5D1} de la carte \xAB Maintenant \xBB, glisser vers le haut en vue maximis\xE9e. Supprime la t\xE2che ; si c'\xE9tait la t\xE2che en cours, la suivante prend sa place (elle d\xE9marre si le minuteur tournait et que l'encha\xEEnement automatique est activ\xE9). Un bandeau \xAB Annuler \xBB restaure l'\xE9tat pr\xE9c\xE9dent." },
  { id: "A9", group: "T\xE2ches", title: "Actions en un clic", detail: "Chaque carte de la file : \xE0 gauche, une colonne de quatre fl\xE8ches (Tout en haut \u2912, Monter \u2191, Descendre \u2193, Tout en bas \u2913) ; en bas, une rang\xE9e de cinq actions avec ic\xF4ne et libell\xE9 (Plus tard, Fait, Suppr., Ins\xE9rer, Modifier ; libell\xE9s masqu\xE9s sous 370 px), sans fond, s\xE9par\xE9e par un filet ; \xAB Supprimer \xBB est annulable. Le menu \xAB Modifier \xBB ne r\xE9p\xE8te pas ces actions : il contient l'\xE9dition (titre, dur\xE9e, emoji), Dupliquer, D\xE9placer vers une autre liste, et Supprimer uniquement pour la t\xE2che en cours." },
  // ---------- U. Hiérarchie visuelle ----------
  { id: "U1", group: "Hi\xE9rarchie visuelle", title: "Carte \xAB Maintenant \xBB compacte", detail: "Bandeau compact : petite horloge \xE0 gauche (temps dedans), libell\xE9 d'\xE9tat, emoji, titre et \xAB pr\xE9vu \u2026 \xB7 \u2026 pass\xE9es \xBB \xE0 droite ; une rang\xE9e de boutons ronds : \u22125, +5, lecture/pause (accentu\xE9), terminer, vue maximis\xE9e. Plus tard, remise \xE0 z\xE9ro (si entam\xE9e) et Modifier en ic\xF4nes dans l'en-t\xEAte. L'heure de fin estim\xE9e coupe le cadre. Sur un t\xE9l\xE9phone, le champ d'ajout et au moins une t\xE2che de la file restent visibles sans d\xE9filer." },
  { id: "U2", group: "Hi\xE9rarchie visuelle", title: "File \xAB \xC0 suivre \xBB", detail: "Les autres t\xE2ches s'affichent dessous, dans l'ordre o\xF9 elles viendront (sans num\xE9ro)." },
  { id: "U4", group: "Hi\xE9rarchie visuelle", title: "Heure estim\xE9e de chaque t\xE2che", detail: "Chaque t\xE2che de la file affiche son cr\xE9neau estim\xE9 \xAB d\xE9but \u2192 fin \xBB (encha\xEEnement depuis maintenant, temps d\xE9j\xE0 pass\xE9 d\xE9duit), en gras, centr\xE9 horizontalement sur le bord sup\xE9rieur de la carte qu'il \xAB coupe \xBB (comme Llama Life) ; la carte \xAB Maintenant \xBB affiche de m\xEAme son heure de fin. Mis \xE0 jour en continu, sans trembler d'une seconde \xE0 l'autre pendant que le minuteur tourne." },
  { id: "U3", group: "Hi\xE9rarchie visuelle", title: "Progression de la liste", detail: "Temps restant de la liste en grand chiffre, avec heure de fin et nombre de t\xE2ches ; un r\xE9capitulatif : t\xE2ches restantes, temps restant, heure de fin, et une barre de progression (temps pass\xE9 / temps pr\xE9vu, t\xE2ches termin\xE9es aujourd\u2019hui dans la liste incluses)." },
  { id: "U5", group: "Hi\xE9rarchie visuelle", title: "Utilisable au doigt sur mobile", detail: "Sur un \xE9cran de t\xE9l\xE9phone : toutes les commandes font au moins 40 \xD7 40 px, les champs de saisie au moins 16 px (pas de zoom automatique sur iPhone), aucun d\xE9filement horizontal, ic\xF4nes vectorielles nettes." },
  { id: "U6", group: "Hi\xE9rarchie visuelle", title: "Interface sobre", detail: "Pas de textes d'aide permanents (\xAB toucher l'horloge\u2026 \xBB, \xAB dur\xE9e en fin de saisie\u2026 \xBB) : les indications passent par les libell\xE9s accessibles, les infobulles et les textes d'exemple des champs." },
  { id: "U7", group: "Hi\xE9rarchie visuelle", title: "Accessibilit\xE9 (WCAG 2.1 AA)", detail: "Aucune violation d\xE9tect\xE9e par axe-core (r\xE8gles WCAG 2.0/2.1 A et AA) sur la liste, le menu d'une t\xE2che, les routines et les r\xE9glages, en th\xE8me clair et sombre : contrastes suffisants, libell\xE9s, r\xF4les, ordre des titres." },
  { id: "U8", group: "Hi\xE9rarchie visuelle", title: "Responsive", detail: "De 320 \xE0 600 px de large : aucun d\xE9bordement horizontal, aucun \xE9l\xE9ment de la carte \xAB Maintenant \xBB ne sort de la carte." },
  // ---------- T. Heures limites ----------
  { id: "T1", group: "Heures limites", title: "Heure de fin voulue", detail: "On peut fixer une heure de fin voulue apr\xE8s n'importe quelle t\xE2che. Les dur\xE9es pr\xE9vues ne changent pas ; si le temps disponible est plus court, un deuxi\xE8me temps (ajust\xE9) est calcul\xE9 : les t\xE2ches depuis la limite pr\xE9c\xE9dente (ou maintenant) sont raccourcies proportionnellement pour finir \xE0 l'heure. Jamais allong\xE9es. Retirer l'heure remet tout comme avant." },
  { id: "T2", group: "Heures limites", title: "Plusieurs limites dans une liste", detail: "Une limite peut \xEAtre pos\xE9e au milieu de la liste : seules les t\xE2ches jusqu'\xE0 elle sont raccourcies ; les suivantes repartent de cette heure (ou de la fin ajust\xE9e), avec leur propre limite \xE9ventuelle." },
  { id: "T3", group: "Heures limites", title: "Jalon dans la file", detail: "Un jalon \xAB Fin voulue HH:MM \xBB appara\xEEt dans la file juste apr\xE8s la t\xE2che concern\xE9e. Il reste \xE0 sa place quand on r\xE9ordonne les t\xE2ches (fl\xE8ches, glisser, \u25B6, Passer) ; si on supprime ou met de c\xF4t\xE9 la t\xE2che juste au-dessus, il passe \xE0 la pr\xE9c\xE9dente ; avec le temps pr\xE9vu, le temps disponible et l'\xE9cart (ou la marge). \xAB \uFF0B Heure de fin voulue \xBB sous la file en pose un apr\xE8s la derni\xE8re t\xE2che ; on le glisse entre deux t\xE2ches (ou \u2191 \u2193 au clavier) ; le toucher permet de changer l'heure ou de le retirer, et son bouton \xD7 le retire directement (annulable). Dans la fiche \xAB Modifier \xBB d'une t\xE2che : \xAB Finir cette t\xE2che avant HH:MM \xBB, dont le \xD7 retire l'heure tout de suite (annulable). Les cr\xE9neaux et la carte \xAB Maintenant \xBB utilisent le temps ajust\xE9 ; la dur\xE9e pr\xE9vue appara\xEEt barr\xE9e \xE0 c\xF4t\xE9." },
  { id: "T4", group: "Heures limites", title: "Les autres t\xE2ches s'adaptent", detail: "Dans un tron\xE7on raccourci, changer la dur\xE9e pr\xE9vue d'une t\xE2che redistribue le temps disponible entre toutes les t\xE2ches du tron\xE7on (au prorata des dur\xE9es pr\xE9vues). Le minuteur de la t\xE2che en cours d\xE9compte son temps ajust\xE9 \xE0 vitesse normale et sonne \xE0 sa fin ajust\xE9e ; r\xE9gler son temps (\u22125/+5, saisie) lui donne exactement ce temps (budget fig\xE9 : sa dur\xE9e pr\xE9vue ne change pas, la carte montre \xAB pr\xE9vu \xB7 ajust\xE9 \xBB), elle n'est plus raccourcie au prorata, et les autres t\xE2ches du tron\xE7on se partagent le reste ; au-del\xE0 de l'heure limite, le temps est limit\xE9 \xE0 ce qui reste (message). Changer ensuite sa dur\xE9e pr\xE9vue la remet au prorata. Si la t\xE2che en cours d\xE9passe son temps, elle continue de d\xE9compter en d\xE9passement et les suivantes absorbent le d\xE9passement ; quand l'heure limite ne peut plus \xEAtre tenue, le jalon est signal\xE9 en retard et les t\xE2ches suivantes reprennent leur dur\xE9e pr\xE9vue." },
  { id: "F7", group: "Routines", title: "Horaire d'une routine", detail: "Dans l'\xE9diteur : \xAB Pas d'horaire / Commencer \xE0 / Finir \xE0 \xBB + heure ; l'autre borne est calcul\xE9e et affich\xE9e, et la liste des routines montre le cr\xE9neau. \xAB Lancer \xBB ouvre un choix pr\xE9-rempli avec cet horaire et modifiable : maintenant (fin estim\xE9e affich\xE9e), finir \xE0 HH:MM (pose l'heure de fin voulue sur la nouvelle liste, raccourci affich\xE9), commencer \xE0 HH:MM (fin estim\xE9e affich\xE9e)." },
  // ---------- B. Récapitulatif ----------
  { id: "B1", group: "R\xE9capitulatif", title: "Compteur et temps restant", detail: "Par liste : nombre de t\xE2ches et somme du temps restant (estim\xE9 \u2212 d\xE9j\xE0 pass\xE9, jamais n\xE9gatif)." },
  { id: "B2", group: "R\xE9capitulatif", title: "Heure de fin estim\xE9e", detail: "Maintenant + temps restant, format 24 h. \xAB \u2014:\u2014 \xBB si la liste est vide." },
  // ---------- C. Minuteur ----------
  { id: "C1", group: "Minuteur", title: "D\xE9marrer", detail: "\u25B6 sur une t\xE2che la d\xE9marre et la place en t\xEAte de liste. Le bouton principal d\xE9marre la t\xE2che en cours, sinon la premi\xE8re. D\xE9marrer une autre t\xE2che de la m\xEAme liste met la pr\xE9c\xE9dente en pause en conservant son temps." },
  { id: "C2", group: "Minuteur", title: "Pause / reprise fiables", detail: "Temps calcul\xE9 par horodatage : juste apr\xE8s rechargement, onglet en arri\xE8re-plan ou changement d'appareil. Mettre en pause ou reprendre ne fait bouger aucun temps affich\xE9 ni aucune heure de fin (le temps pass\xE9 est compt\xE9 \xE0 la milliseconde). Sous une heure limite, l'heure avance aussi pendant la pause : la t\xE2che en pause et les suivantes perdent du temps au prorata de leur dur\xE9e pr\xE9vue, et la fin voulue reste tenue. Sans heure limite (ou avec assez de temps), une t\xE2che en pause garde son temps." },
  { id: "C3", group: "Minuteur", title: "Ajuster le temps", detail: "\u22125 / +5 min sur la carte \xAB Maintenant \xBB, \u22125 / +1 / +5 en vue maximis\xE9e. Toucher l'horloge ouvre la saisie pr\xE9-remplie (mm:ss) : \xAB 25 \xBB, \xAB 19:30 \xBB, \xAB 1:02:03 \xBB ; valider sans changer ne fait rien. Le temps d\xE9j\xE0 pass\xE9 est conserv\xE9. Sous une heure limite, on r\xE8gle le temps affich\xE9 (ajust\xE9) : les autres t\xE2ches du tron\xE7on s'adaptent (T4)." },
  { id: "C4", group: "Minuteur", title: "Fin du temps et d\xE9passement", detail: "\xC0 z\xE9ro, un signal (son + visuel + bandeau nommant la liste) une seule fois par t\xE2che ; le minuteur continue en \xAB +MM:SS \xBB. Ajouter du temps r\xE9arme le signal." },
  { id: "C5", group: "Minuteur", title: "Terminer", detail: "Archive la t\xE2che avec son temps r\xE9el et active la suivante. Si le minuteur tournait et que l'encha\xEEnement automatique est actif, la suivante d\xE9marre." },
  { id: "C6", group: "Minuteur", title: "Passer", detail: "Envoie la t\xE2che en cours en fin de liste (temps conserv\xE9) et active la suivante." },
  { id: "C7", group: "Minuteur", title: "Vue maximis\xE9e", detail: "Bouton \u2922 de la carte \xAB Maintenant \xBB (ou touche F) : plein \xE9cran avec nom de la liste, emoji, titre, grande horloge, contr\xF4les, \xAB Ensuite : \u2026 \xBB. Glisser la t\xE2che vers la gauche la termine, vers le haut la supprime, avec annulation possible ; un glisser trop court revient en place. L'\xE9cran reste allum\xE9 tant que la vue est affich\xE9e. Retour avec \u2190 ou \xC9chap." },
  { id: "C8", group: "Minuteur", title: "Titre de l'onglet", detail: "Affiche le minuteur le plus proche de z\xE9ro parmi les listes qui tournent, et \xAB +N \xBB s'il y en a d'autres." },
  { id: "C10", group: "Minuteur", title: "Styles d'horloge", detail: "R\xE9glage : anneau (part de la t\xE2che restante), cadran minuteur (vraie horloge type Time Timer : cadran 60 minutes gradu\xE9, chiffres 0 \xE0 55, la part color\xE9e montre les minutes restantes et se replie vers 0) ou chiffres seuls. L'horloge est l'\xE9l\xE9ment principal de la carte \xAB Maintenant \xBB (\u2265 60 % de la largeur d'un t\xE9l\xE9phone) et du mode focus (\u2265 75 %), avec le temps restant \xE9crit au centre ; toucher l'horloge permet de taper le temps restant." },
  { id: "C11", group: "Minuteur", title: "Passage automatique \xE0 la fin du temps", detail: "R\xE9glage (d\xE9sactiv\xE9 par d\xE9faut) : quand le temps d'une t\xE2che est \xE9coul\xE9, elle est termin\xE9e et la suivante d\xE9marre aussit\xF4t, \xE0 l'instant exact de la fin (y compris si plusieurs t\xE2ches ont expir\xE9 pendant que l'onglet dormait)." },
  { id: "C12", group: "Minuteur", title: "Remettre le temps \xE0 z\xE9ro", detail: "Un bouton \u21BA en bas de la carte \xAB Maintenant \xBB (et en mode focus, et \xE0 c\xF4t\xE9 du temps restant d'une t\xE2che entam\xE9e dans la file) remet le temps pass\xE9 \xE0 z\xE9ro : la t\xE2che repart de sa dur\xE9e pr\xE9vue compl\xE8te. Si elle tournait, elle continue de tourner ; sinon elle reste en pause. Annulable. Le bouton n'appara\xEEt que si du temps a \xE9t\xE9 pass\xE9." },
  { id: "C13", group: "Minuteur", title: "Avertissement avant la fin", detail: "R\xE9glage \xAB Pr\xE9venir avant la fin \xBB (d\xE9sactiv\xE9, 10, 20, 25, 33 ou 50 % de la dur\xE9e) : quand il reste moins que ce pourcentage de la dur\xE9e (ajust\xE9e s'il y a une heure limite), l'anneau, le camembert ou les chiffres passent en couleur d'alerte et un son discret retentit une fois par t\xE2che (de nouveau si on rajoute du temps). Sur Android, une notification est aussi programm\xE9e \xE0 ce moment." },
  { id: "U9", group: "Hi\xE9rarchie visuelle", title: "Vue maximis\xE9e sur t\xE9l\xE9phone", detail: "Les boutons du bas (remise \xE0 z\xE9ro, passer, lecture/pause, terminer) tiennent toujours dans l'\xE9cran, quel que soit le libell\xE9 (\xAB Reprendre \xBB) et d\xE8s 320 px de large." },
  { id: "U10", group: "Hi\xE9rarchie visuelle", title: "Pas de bandeau en haut", detail: "Pas d'en-t\xEAte avec le nom de l'appli ni l'\xE9tat de synchronisation : l'\xE9cran commence par les listes. L'\xE9tat de synchronisation et la connexion sont dans R\xE9glages \u2192 Compte & synchronisation." },
  { id: "C9", group: "Minuteur", title: "Formats d'affichage", detail: "MM:SS sous une heure, HH:MM:SS \xE0 partir d'une heure (\xAB 01:00:00 \xBB), \xAB +MM:SS \xBB en d\xE9passement ; dur\xE9es en toutes lettres \xAB 25 min \xBB, \xAB 1 h \xBB, \xAB 1 h 05 \xBB." },
  // ---------- D. Plus tard ----------
  { id: "D1", group: "Plus tard", title: "D\xE9prioriser", detail: "Envoie une t\xE2che dans \xAB Plus tard \xBB en un clic (bouton \u{1F553} de la carte ou de la carte \xAB Maintenant \xBB), avec pause si elle tournait et possibilit\xE9 d'annuler." },
  { id: "D2", group: "Plus tard", title: "R\xE9activer / supprimer", detail: "R\xE9activer remet la t\xE2che en fin de la liste ouverte ; supprimer la retire." },
  // ---------- E. Terminées ----------
  { id: "E1", group: "Termin\xE9es", title: "Historique", detail: "T\xE2ches termin\xE9es, la plus r\xE9cente en haut, avec liste d'origine, temps estim\xE9 vs r\xE9el, et le total pass\xE9." },
  { id: "E2", group: "Termin\xE9es", title: "Rouvrir / vider", detail: "Rouvrir remet la t\xE2che dans sa liste d'origine si elle existe encore, sinon dans la liste ouverte. \xAB Vider \xBB efface l'historique (avec confirmation)." },
  { id: "E4", group: "Termin\xE9es", title: "Termin\xE9es en bas de la liste", detail: "En bas de chaque liste, un interrupteur \xAB Termin\xE9es (N) \xBB affiche ou masque les t\xE2ches termin\xE9es de cette liste (choix m\xE9moris\xE9). Chacune peut \xEAtre remise dans la liste en un clic." },
  { id: "E3", group: "Termin\xE9es", title: "C\xE9l\xE9bration", detail: "Terminer la derni\xE8re t\xE2che d'une liste affiche une c\xE9l\xE9bration." },
  // ---------- F. Routines ----------
  { id: "F1", group: "Routines", title: "Cr\xE9er une routine de z\xE9ro", detail: "Depuis l'onglet Routines : nom + \xE9tapes (emoji, titre, dur\xE9e) ajout\xE9es une \xE0 une, avec la m\xEAme saisie rapide \xAB Titre 15m \xBB. Enregistrement impossible sans nom ou sans \xE9tape." },
  { id: "F2", group: "Routines", title: "Modifier une routine", detail: "Renommer, modifier, r\xE9ordonner, supprimer des \xE9tapes ; \xAB Annuler \xBB abandonne les modifications. Toucher l'emoji d'une \xE9tape ouvre le m\xEAme s\xE9lecteur que pour les t\xE2ches (recherche, cat\xE9gories, r\xE9cents, \u2728 Auto)." },
  { id: "F3", group: "Routines", title: "Lancer une routine", detail: "\xAB Lancer \xBB cr\xE9e une nouvelle liste nomm\xE9e comme la routine, l'ouvre et d\xE9marre la premi\xE8re \xE9tape. Elle tourne en parall\xE8le des autres listes." },
  { id: "F4", group: "Routines", title: "Charger dans la liste ouverte", detail: "Ajouter (en bas ou en haut de la liste selon le r\xE9glage \xAB Charger une routine \xBB, en haut = juste apr\xE8s la t\xE2che en cours), ou remplacer (avec confirmation int\xE9gr\xE9e \xE0 la page)." },
  { id: "F5", group: "Routines", title: "Enregistrer une liste comme routine", detail: "Copie la liste ouverte (titres, emojis, dur\xE9es) dans une nouvelle routine." },
  { id: "F6", group: "Routines", title: "Supprimer une routine", detail: "Avec confirmation et possibilit\xE9 d'annuler." },
  // ---------- G. Persistance ----------
  { id: "G1", group: "Persistance", title: "Sauvegarde locale", detail: "Chaque changement est enregistr\xE9 dans le navigateur ; un rechargement restaure listes, minuteurs, routines et r\xE9glages." },
  { id: "G2", group: "Persistance", title: "Synchronisation entre appareils", detail: "La base partag\xE9e est charg\xE9e au d\xE9marrage (jamais \xE9cras\xE9e par un \xE9tat vide) et re\xE7oit les changements, une \xE9criture \xE0 la fois. La liste ouverte est la m\xEAme sur tous les appareils (celle choisie en dernier). V\xE9rifi\xE9 sur des centaines de sc\xE9narios simul\xE9s (r\xE9seau lent ou coup\xE9, r\xE9ponses perdues, appli relanc\xE9e, horloges d\xE9cal\xE9es) : les appareils finissent toujours identiques, rien ne revient, rien ne se perd." },
  { id: "G3", group: "Persistance", title: "R\xE9solution des conflits", detail: "Une version du serveur plus r\xE9cente que la derni\xE8re connue est adopt\xE9e si cet appareil n'a rien modifi\xE9 entre-temps (sinon elle est fusionn\xE9e, voir G7) ; une version plus ancienne (r\xE9ponse arriv\xE9e en retard) et l'\xE9cho de sa propre \xE9criture sont ignor\xE9s : une t\xE2che qu'on vient de terminer ne r\xE9appara\xEEt pas. Les changements automatiques (signal de fin, passage automatique) faits pendant qu'un appareil n'est pas \xE0 jour (au lancement, au retour sur l'appli, au r\xE9veil, hors ligne) ne sont pas envoy\xE9s : un t\xE9l\xE9phone qu'on rouvre adopte l'\xE9tat du PC au lieu de l'\xE9craser. Au lancement et au retour sur l'appli, les signaux attendent les donn\xE9es fra\xEEches (4 s au plus). Un signal d\xE9j\xE0 donn\xE9 sur cet appareil ne se r\xE9p\xE8te pas quand l'\xE9tat distant arrive." },
  { id: "G7", group: "Persistance", title: "Jamais d'\xE9crasement \xE0 l'aveugle", detail: "Avant chaque envoi, Sablier relit la version du serveur (transaction). Si elle a chang\xE9 depuis la derni\xE8re connue de cet appareil, il fusionne au lieu d'\xE9craser : chaque changement fait d'un c\xF4t\xE9 depuis la version commune est gard\xE9, champ par champ (titre, dur\xE9e, temps pass\xE9, notes\u2026). Une t\xE2che supprim\xE9e, termin\xE9e ou d\xE9plac\xE9e d'un c\xF4t\xE9 l'est aussi, m\xEAme si l'autre c\xF4t\xE9 l'avait modifi\xE9e : les t\xE2ches d'hier ne reviennent pas. Une t\xE2che cr\xE9\xE9e d'un c\xF4t\xE9 est gard\xE9e \xE0 sa place ; l'ordre est celui du c\xF4t\xE9 qui a r\xE9ordonn\xE9. Le m\xEAme champ modifi\xE9 des deux c\xF4t\xE9s : la version du serveur, et un message le signale. Une liste cr\xE9\xE9e d'un c\xF4t\xE9 est gard\xE9e ; supprim\xE9e d'un c\xF4t\xE9 et modifi\xE9e de l'autre, elle est gard\xE9e. Routines, \xAB Plus tard \xBB et r\xE9glages suivent la m\xEAme r\xE8gle ; termin\xE9es, journal des suppressions et requ\xEAtes de Claude sont r\xE9unis. La derni\xE8re version connue est gard\xE9e sur l'appareil : la fusion marche aussi apr\xE8s un red\xE9marrage hors ligne, m\xEAme avant le premier envoi. Une t\xE2che termin\xE9e ou supprim\xE9e d'un c\xF4t\xE9 ne revient pas si l'autre c\xF4t\xE9 l'a d\xE9plac\xE9e (autre liste, \xAB Plus tard \xBB)." },
  { id: "G11", group: "Persistance", title: "Historique sous la taille permise", detail: "Le document synchronis\xE9 reste sous la limite de Firestore (1 Mio, au-del\xE0 plus aucune \xE9criture ne passe) : termin\xE9es gard\xE9es 120 jours, notes de l'historique (termin\xE9es, journal des suppressions) gard\xE9es 14 jours, et si c'est encore trop gros, les entr\xE9es les plus anciennes partent d'abord. Appliqu\xE9 \xE0 chaque modification et \xE0 chaque fusion, dans l'appli comme dans le connecteur." },
  { id: "G8", group: "Persistance", title: "R\xE9veil de l'ordinateur", detail: "Une pause de plus de 15 s entre deux battements de l'horloge (veille, onglet gel\xE9), le retour du r\xE9seau ou la restauration de la page comptent comme un retour sur l'appli : l'appareil n'est plus consid\xE9r\xE9 \xE0 jour et relit aussit\xF4t le serveur." },
  { id: "G9", group: "Persistance", title: "Horloges d\xE9cal\xE9es", detail: "Chaque modification est dat\xE9e strictement apr\xE8s la version dont elle part, m\xEAme si l'horloge de l'appareil retarde sur celle d'un autre : une suppression ou un changement fait sur un appareil en retard n'est jamais pris pour plus ancien." },
  { id: "G10", group: "Persistance", title: "Synchro qui ne se bloque jamais", detail: "Un envoi qui ne r\xE9pond pas (r\xE9seau coup\xE9 en plein envoi, appli mise en veille) est abandonn\xE9 au bout de 20 s puis relanc\xE9 ; pendant ce temps, l'appareil continue de recevoir les changements des autres. Si l'\xE9coute du serveur est coup\xE9e par une erreur, elle est r\xE9tablie et le serveur relu. Un appareil ne peut donc pas rester sourd et muet jusqu'\xE0 ce qu'on relance l'appli. Un envoi dont la r\xE9ponse s'est perdue mais qui a bien \xE9t\xE9 \xE9crit est reconnu comme sa propre \xE9criture (pas de faux conflit, le minuteur n'est pas arr\xEAt\xE9), m\xEAme apr\xE8s une relance de l'appli ; si plusieurs versions arrivent pendant un envoi, la plus r\xE9cente est gard\xE9e." },
  { id: "G4", group: "Persistance", title: "Migration", detail: "Les donn\xE9es v1 et v2 (une seule liste) deviennent la liste \xAB Ma liste \xBB sans perte ; les donn\xE9es invalides sont nettoy\xE9es." },
  { id: "G5", group: "Persistance", title: "Exporter / importer mes donn\xE9es", detail: "R\xE9glages \u2192 Sauvegarde : \xAB Exporter \xBB affiche toutes les donn\xE9es (listes, routines, historique, r\xE9glages) en texte \xE0 copier ; \xAB Importer \xBB accepte ce texte coll\xE9, le valide et remplace les donn\xE9es apr\xE8s confirmation (annulable). Sert \xE0 migrer vers l'appli autonome." },
  { id: "G6", group: "Persistance", title: "Journ\xE9es et historique pour Claude", detail: "Une liste peut repr\xE9senter une journ\xE9e (date, horaire, \xE9crite par Claude ou Florine). Chaque t\xE2che garde sa source (routine, ClickUp, Cin\xE9Pride, objectif, agenda, manuelle) et qui l'a cr\xE9\xE9e. Une t\xE2che termin\xE9e garde sa journ\xE9e ; une t\xE2che supprim\xE9e ou mise \xAB Plus tard \xBB est not\xE9e dans un journal (90 jours, 2 000 entr\xE9es au plus) pour que Claude sache ce qui n'a pas \xE9t\xE9 fait. Chaque liste retient l'heure de sa derni\xE8re modification de contenu (pas le minuteur), pour d\xE9tecter les conflits." },
  // ---------- S. Appli autonome ----------
  { id: "S1", group: "Appli autonome", title: "Compte et connexion", detail: "Hors de Claude, R\xE9glages \u2192 \xAB Compte & synchronisation \xBB est toujours visible et indique l'\xE9tat (non configur\xE9e, configuration invalide, non connect\xE9e, connect\xE9e). La configuration Firebase peut se faire sans toucher au code : on colle le bloc firebaseConfig copi\xE9 depuis la console Firebase (fichier firebase-config.js tol\xE9r\xE9 aussi : export default ou export const firebaseConfig). Connexion par e-mail et mot de passe (cr\xE9ation de compte, erreurs en fran\xE7ais), d\xE9connexion ; l'indicateur en haut \xE0 droite ouvre la connexion. Sans compte, l'appli fonctionne en local." },
  { id: "S2", group: "Appli autonome", title: "Synchronisation web \u2194 Android", detail: "Les donn\xE9es de chaque compte sont dans un document Firestore priv\xE9 (users/{uid}), avec les m\xEAmes r\xE8gles que G2/G3 : charg\xE9es au d\xE9marrage sans jamais \xEAtre \xE9cras\xE9es par un \xE9tat vide, mises \xE0 jour en temps r\xE9el, le plus r\xE9cent l'emporte." },
  { id: "S3", group: "Appli autonome", title: "Installable (PWA)", detail: "Manifeste (nom, ic\xF4nes, couleurs) et service worker : installable depuis le navigateur et utilisable hors ligne. D\xE9sactiv\xE9 \xE0 l'int\xE9rieur de Claude." },
  { id: "N1", group: "Appli autonome", title: "Alarmes Android t\xE9l\xE9phone verrouill\xE9", detail: "Dans l'appli Android, une notification est programm\xE9e \xE0 l'heure exacte de fin de chaque t\xE2che en cours (et des suivantes si le passage automatique est activ\xE9), puis reprogramm\xE9e \xE0 chaque changement (pause, ajout de temps, t\xE2che termin\xE9e\u2026)." },
  { id: "N2", group: "Appli autonome", title: "Alarmes : quel t\xE9l\xE9phone sonne", detail: "R\xE9glage propre \xE0 l'appareil (Android) : alarmes pour toutes les listes, ou seulement pour les t\xE2ches d\xE9marr\xE9es sur ce t\xE9l\xE9phone. Les alarmes sont reprogramm\xE9es d\xE8s que l'\xE9tat synchronis\xE9 change ; limite : une appli ferm\xE9e ne peut pas apprendre qu'une t\xE2che a \xE9t\xE9 termin\xE9e ailleurs (il faudrait un serveur d'envoi de notifications)." },
  { id: "N3", group: "Appli autonome", title: "Notification \xAB minuteur en cours \xBB", detail: "Dans l'appli Android, tant qu'un minuteur tourne, une notification permanente (sans son) affiche la t\xE2che, sa liste et le d\xE9compte jusqu'\xE0 sa fin (ajust\xE9e s'il y a une heure limite), avec \xAB Pause \xBB et \xAB Terminer \xBB. Elle maintient l'appli active : la synchro continue en arri\xE8re-plan, donc une t\xE2che termin\xE9e, mise en pause ou supprim\xE9e ailleurs met \xE0 jour la notification et les alarmes du t\xE9l\xE9phone. Plusieurs listes en cours : celle qui finit le plus t\xF4t, \xAB +N autres listes \xBB. Elle dispara\xEEt quand plus rien ne tourne. R\xE9glages propres au t\xE9l\xE9phone : l'activer ou non, et \xAB batterie non restreinte \xBB pour que la synchro continue aussi en veille prolong\xE9e." },
  { id: "N4", group: "Appli autonome", title: "Notifications qui ne tra\xEEnent pas", detail: "Les notifications de fin de t\xE2che et d'avertissement d\xE9j\xE0 affich\xE9es sur le t\xE9l\xE9phone disparaissent d\xE8s qu'elles ne servent plus : quand on revient dans l'appli, et quand la t\xE2che concern\xE9e n'est plus en cours (termin\xE9e, mise en pause, supprim\xE9e, pass\xE9e \u2014 ici ou sur un autre appareil). Toucher une notification ouvre l'appli et la retire." },
  // ---------- H. Réglages ----------
  { id: "H1", group: "R\xE9glages", title: "Pr\xE9f\xE9rences", detail: "Son on/off, encha\xEEner automatiquement, dur\xE9e par d\xE9faut (1\u2013600), th\xE8me auto/clair/sombre, affichage des termin\xE9es dans la liste, encha\xEEnement au clic sur Termin\xE9, passage automatique \xE0 la fin du temps, style d'horloge, couleur, position des routines charg\xE9es." },
  // ---------- I. Clavier ----------
  { id: "H2", group: "R\xE9glages", title: "Couleur d'accentuation", detail: "16 couleurs, celles du th\xE8me Obsidian Retroma (rouge, vermillon, orange, ambre, jaune, citron vert, vert, sarcelle, cyan, bleu, indigo, pourpre, violet, magenta, rose, gris), calcul\xE9es en OKLCH pour le clair et le sombre, appliqu\xE9es imm\xE9diatement et m\xE9moris\xE9es. Toute l'interface suit la couleur choisie (fonds et gris teint\xE9s, ic\xF4nes) : plus aucun \xE9l\xE9ment ne reste dans la couleur pr\xE9c\xE9dente. L'ancienne couleur \xAB rose \xBB devient \xAB magenta \xBB." },
  { id: "H4", group: "R\xE9glages", title: "Style visuel", detail: "R\xE9glages \u2192 Style : Moderne (par d\xE9faut) ; Jeu (voir H7) ; R\xE9tro, en skeuomorphisme : papier teint\xE9 avec un grain l\xE9ger, cartes pos\xE9es comme des feuilles (d\xE9grad\xE9, liser\xE9 clair, ombre douce), boutons bomb\xE9s et brillants qui s'enfoncent, champs creus\xE9s, minuteur sur un cadran (gorge creus\xE9e, anneau lumineux, bouton central bomb\xE9), interrupteurs et barres de progression fa\xE7on mat\xE9riel, heures de fin voulue en pense-b\xEAte scotch\xE9 ; N\xE9obrutaliste (d'apr\xE8s neobrutalism.dev et neubrutalism.com) : fond teint\xE9 par l'accent, couleurs vives et franches comme leurs palettes en clair, plus profondes en sombre pour ne pas \xE9blouir, t\xE2che en cours sur une carte de couleur vive, traits noirs de 2 px, coins peu arrondis, ombres franches courtes (y compris sur les boutons, plus de ronds), cr\xE9neaux comme des autocollants, tuiles d'emoji pastel en clair et sombres bord\xE9es de couleur en sombre, interrupteurs, typographie grasse. Les boutons restent \xE0 l'int\xE9rieur de leur carte, ombres comprises. Chaque style suit l'accent et l'harmonie, existe en clair et en sombre, respecte les contrastes WCAG AA et est m\xE9moris\xE9 et synchronis\xE9." },
  { id: "H5", group: "R\xE9glages", title: "Harmonie de couleurs", detail: "R\xE9glages \u2192 Apparence \u2192 Harmonie : Unie (par d\xE9faut, une seule couleur) ou les huit harmonies de Retroma \u2014 analogue, compl\xE9mentaire divis\xE9e, triade, monochrome, et leur version invers\xE9e. Deux couleurs d'appoint tir\xE9es de l'accent se voient partout : l'anneau du minuteur passe de l'accent \xE0 la 2e couleur, les cartes de la file alternent les trois couleurs (tuile de l'emoji, cr\xE9neau, bouton \u25B6, cadre), l'heure de fin et le nombre de t\xE2ches, la progression, les titres. Chaque choix montre ses trois couleurs. Toutes sont ajust\xE9es pour garder un contraste AA en clair comme en sombre. Les tuiles des emojis restent claires en th\xE8me clair et sombres en th\xE8me sombre (jamais la couleur vive, ni blanches en sombre) : l'emoji garde un contraste d'au moins 3:1." },
  { id: "H6", group: "R\xE9glages", title: "Couleurs vives (R\xE9tro)", detail: "Avec le style R\xE9tro, R\xE9glages \u2192 Apparence \u2192 Intensit\xE9 : Douces (par d\xE9faut) ou Vives, comme Retroma : le fond prend franchement la couleur de l'accent (la clart\xE9 de ses panneaux, saturation \xD7 0,45), et chaque carte de la file est teint\xE9e par sa couleur de l'harmonie. Les textes en couleur sont assombris pour garder le contraste AA sur ce fond plus soutenu ; en sombre, fonds color\xE9s profonds. L'option n'appara\xEEt qu'avec le style R\xE9tro ; elle est m\xE9moris\xE9e et synchronis\xE9e." },
  { id: "H7", group: "R\xE9glages", title: "Style Jeu et ses ic\xF4nes", detail: "R\xE9glages \u2192 Style \u2192 Jeu : une interface ludique originale (police ronde Fredoka, panneaux arrondis \xE0 rebord color\xE9, boutons-bonbons qui s'enfoncent, \xE9tiquettes d'heure en pastilles, barre d'onglets flottante, fond \xE0 pois teint\xE9 par l'accent), en clair et en sombre, qui suit l'accent et l'harmonie. Les emojis des t\xE2ches (carte en cours, file, vue maximis\xE9e, termin\xE9es, plus tard, routines, fiche) sont remplac\xE9s par une famille d'une soixantaine d'ic\xF4nes dessin\xE9es pour Sablier, toutes du m\xEAme trait : choisie d'apr\xE8s l'emoji de la t\xE2che (tous ceux de l'emoji automatique sont couverts), sinon les mots du titre, sinon la cat\xE9gorie de l'emoji ; par d\xE9faut une punaise. Changer l'emoji change l'ic\xF4ne. En sombre, les ic\xF4nes ont un liser\xE9 clair d'autocollant." },
  { id: "H3", group: "R\xE9glages", title: "Choix du son", detail: "Cinq sons de fin de temps sobres : une ou deux notes au plus, registre m\xE9dium (fr\xE9quences entre 250 Hz et 3 kHz, filtre adoucissant les aigus), parfaitement centr\xE9s (m\xEAme signal dans les deux oreilles), volume mod\xE9r\xE9 et homog\xE8ne : carillon, cloche, bol chantant, marimba, harpe. Choisir un son le fait entendre ; le bouton \xAB Tester \xBB rejoue le son choisi. Les anciens choix (gong, bip) sont convertis." },
  { id: "I1", group: "Clavier", title: "Raccourcis", detail: "N nouvelle t\xE2che, Espace lecture/pause, T terminer, L plus tard, S passer, E modifier, F vue maximis\xE9e, + / \u2212 ajouter ou retirer 5 min, H heure de fin voulue, [ ] liste pr\xE9c\xE9dente / suivante, 1 \xE0 5 onglets, ? page des raccourcis, \xC9chap fermer / quitter ; dans le champ d'ajout Maj+Entr\xE9e ajoute en haut. Ignor\xE9s pendant une saisie ou si une fen\xEAtre est ouverte." },
  { id: "I2", group: "Clavier", title: "Page des raccourcis", detail: "Une page \xAB Raccourcis et gestes \xBB (touche ?, ou R\xE9glages \u2192 Raccourcis) liste tous les raccourcis clavier et les gestes tactiles." }
];

// tests/testkit.ts
var registry = [];
function spec(specId, name, fn) {
  registry.push({ specId, name, fn });
}
var AssertionError = class extends Error {
};
function show(v) {
  try {
    return JSON.stringify(v);
  } catch {
    return String(v);
  }
}
function deepEqual(a, b) {
  if (a === b) return true;
  if (typeof a !== typeof b || a === null || b === null || typeof a !== "object") return false;
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  const x = a, y = b;
  const ka = Object.keys(x), kb = Object.keys(y);
  if (ka.length !== kb.length) return false;
  return ka.every((k) => deepEqual(x[k], y[k]));
}
function expect(actual) {
  const fail = (msg) => {
    throw new AssertionError(msg);
  };
  return {
    toBe(exp) {
      if (actual !== exp) fail(`attendu ${show(exp)}, obtenu ${show(actual)}`);
    },
    toEqual(exp) {
      if (!deepEqual(actual, exp)) fail(`attendu ${show(exp)}, obtenu ${show(actual)}`);
    },
    toBeTruthy() {
      if (!actual) fail(`attendu une valeur vraie, obtenu ${show(actual)}`);
    },
    toBeFalsy() {
      if (actual) fail(`attendu une valeur fausse, obtenu ${show(actual)}`);
    },
    toBeNull() {
      if (actual !== null) fail(`attendu null, obtenu ${show(actual)}`);
    },
    toContain(x) {
      if (!actual || !actual.includes(x)) fail(`${show(actual)} ne contient pas ${show(x)}`);
    },
    toBeGreaterThan(n) {
      if (!(actual > n)) fail(`attendu plus de ${n}, obtenu ${show(actual)}`);
    },
    toBeLessThan(n) {
      if (!(actual < n)) fail(`attendu moins de ${n}, obtenu ${show(actual)}`);
    },
    toBeCloseTo(n, tolerance = 1e-6) {
      if (!(Math.abs(actual - n) <= tolerance)) fail(`attendu ${n} (\xB1 ${tolerance}), obtenu ${show(actual)}`);
    },
    toHaveLength(n) {
      if (!actual || actual.length !== n) fail(`longueur attendue ${n}, obtenue ${actual && actual.length}`);
    },
    not: {
      toBe(exp) {
        if (actual === exp) fail(`ne devait pas valoir ${show(exp)}`);
      },
      toEqual(exp) {
        if (deepEqual(actual, exp)) fail(`ne devait pas \xE9galer ${show(exp)}`);
      }
    }
  };
}
async function runAll() {
  const results = [];
  for (const t of registry) {
    try {
      await t.fn();
      results.push({ specId: t.specId, name: t.name, ok: true });
    } catch (e) {
      results.push({ specId: t.specId, name: t.name, ok: false, error: e instanceof Error ? e.message : String(e) });
    }
  }
  return results;
}

// src/domain/types.ts
var SOURCE_KINDS = ["routine", "clickup", "cinepride", "goal", "calendar", "manual"];
var THEMES = ["auto", "light", "dark"];
var CLOCK_STYLES = ["ring", "pie", "digital"];
var SOUNDS = ["chime", "bell", "bowl", "marimba", "harp"];
var ROUTINE_INSERTS = ["bottom", "top"];
var STYLES = ["modern", "skeuo", "brutal", "game"];
var TINTS = ["soft", "vivid"];
var WARN_PERCENTS = [0, 10, 20, 25, 33, 50];
var ACCENT_HEX = {
  red: "#d32f2f",
  vermillion: "#ff5722",
  orange: "#ff9800",
  amber: "#ffb300",
  yellow: "#ffeb3b",
  lime: "#8bc34a",
  green: "#4caf50",
  teal: "#009688",
  cyan: "#00bcd4",
  blue: "#2196f3",
  indigo: "#3f51b5",
  purple: "#673ab7",
  violet: "#9c27b0",
  magenta: "#e91e63",
  rose: "#f48fb1",
  gray: "#79777e"
};
var ACCENTS = Object.keys(ACCENT_HEX);
var HARMONIES = ["single", "analogous", "analogous-flip", "split", "split-flip", "triadic", "triadic-flip", "mono", "mono-flip"];
var MIN_MINUTES = 1;
var MAX_MINUTES = 600;
var NOTES_MAX = 1e3;
var HISTORY_MAX = 30;
var MAIN_LIST_ID = "main";
var MAIN_LIST_NAME = "Ma liste";

// src/domain/util.ts
function newId() {
  return Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-5) + Math.random().toString(36).slice(2, 5);
}
var clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
var pad2 = (n) => String(n).padStart(2, "0");
var deepCopy = (value) => JSON.parse(JSON.stringify(value));
function produce(value, change) {
  const draft = deepCopy(value);
  change(draft);
  return draft;
}
function sameData(a, b) {
  if (a === b) return true;
  if (typeof a !== "object" || typeof b !== "object" || a === null || b === null) return false;
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  if (Array.isArray(a)) {
    const y2 = b;
    return a.length === y2.length && a.every((v, i) => sameData(v, y2[i]));
  }
  const x = a, y = b;
  const keys = (o) => Object.keys(o).filter((k) => o[k] !== void 0);
  const kx = keys(x), ky = keys(y);
  return kx.length === ky.length && kx.every((k) => sameData(x[k], y[k]));
}
var isFiniteNumber = (v) => typeof v === "number" && Number.isFinite(v);
function normalizeText(str) {
  return String(str ?? "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[’]/g, "'");
}
var isIsoDate = (v) => typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v);
function hashId(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 1 || 1;
}

// src/domain/time.ts
function parseDuration(input) {
  const str = String(input ?? "").trim().toLowerCase().replace(",", ".");
  if (!str) return null;
  let m = str.match(/^(\d+(?:\.\d+)?)\s*h(?:\s*(\d+)\s*(?:m|mn|min|mins|minutes?)?)?$/);
  if (m) return Math.round(parseFloat(m[1]) * 60 + (m[2] ? parseInt(m[2], 10) : 0));
  m = str.match(/^(\d+)\s*(?:m|mn|min|mins|minutes?|')?$/);
  if (m) return parseInt(m[1], 10);
  return null;
}
var TRAILING_DURATION = /\s+(\d+(?:[.,]\d+)?\s*h(?:\s*\d+\s*(?:m|mn|min|mins|minutes?)?)?|\d+\s*(?:m|mn|min|mins|minutes?|')|\d+)$/i;
function parseQuickAdd(text) {
  const raw = String(text ?? "").trim();
  const m = raw.match(TRAILING_DURATION);
  if (m && m.index !== void 0) {
    const title = raw.slice(0, m.index).trim();
    const minutes = parseDuration(m[1]);
    if (title && minutes !== null) return { title, minutes };
  }
  return { title: raw, minutes: null };
}
function parseClock(input) {
  const str = String(input ?? "").trim();
  if (!str) return null;
  const parts = str.split(/\s*[:.,\s]\s*/).filter((x) => x !== "");
  if (!parts.length || parts.length > 3 || parts.some((x) => !/^\d+$/.test(x))) return null;
  const n = parts.map(Number);
  let sec2;
  if (n.length === 1) sec2 = n[0] * 60;
  else if (n.length === 2) {
    if (n[1] > 59) return null;
    sec2 = n[0] * 60 + n[1];
  } else {
    if (n[1] > 59 || n[2] > 59) return null;
    sec2 = n[0] * 3600 + n[1] * 60 + n[2];
  }
  return sec2 > 0 ? sec2 : null;
}
function parseDurationInput(input) {
  const str = String(input ?? "").trim();
  if (!str) return null;
  const clock = parseClock(str);
  if (clock !== null) return clock;
  const minutes = parseDuration(str);
  return minutes !== null ? Math.round(minutes * 60) : null;
}
function toMinutes(v) {
  const n = typeof v === "number" ? v : parseInt(String(v ?? "").trim(), 10);
  if (!Number.isFinite(n)) return null;
  return clamp(Math.round(n), MIN_MINUTES, MAX_MINUTES);
}
function toStoredMinutes(v) {
  if (typeof v !== "number" || !Number.isFinite(v)) return toMinutes(v);
  if (v <= 0) return MIN_MINUTES;
  return clamp(Math.round(v * 1e4) / 1e4, 1 / 60, MAX_MINUTES);
}
var minutesFromSec = (sec2) => clamp(Math.round(sec2 / 60 * 1e4) / 1e4, 1 / 60, MAX_MINUTES);
function fmtTimer(totalSec) {
  const neg = totalSec < 0;
  let v = Math.abs(Math.round(totalSec));
  const h = Math.floor(v / 3600);
  v -= h * 3600;
  const m = Math.floor(v / 60), sec2 = v % 60;
  const body = h ? `${pad2(h)}:${pad2(m)}:${pad2(sec2)}` : `${pad2(m)}:${pad2(sec2)}`;
  return neg ? "+" + body : body;
}
function fmtDuration(minutes) {
  const m = Math.max(0, Math.round(minutes));
  if (m < 60) return `${m} min`;
  const h = Math.floor(m / 60), r = m % 60;
  return r ? `${h} h ${pad2(r)}` : `${h} h`;
}
function fmtClock(ms) {
  const d = new Date(ms);
  return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}
function normalizeHHMM(v) {
  const m = String(v ?? "").trim().match(/^(\d{1,2}):(\d{2})$/);
  return m && +m[1] < 24 && +m[2] < 60 ? `${pad2(+m[1])}:${m[2]}` : null;
}
function timeOfDayToMs(now, hhmm) {
  const m = String(hhmm ?? "").trim().match(/^(\d{1,2}):(\d{2})$/);
  if (!m || +m[1] > 23 || +m[2] > 59) return null;
  const d = new Date(now);
  d.setHours(+m[1], +m[2], 0, 0);
  return d.getTime();
}
var shownSec = (x) => Math.ceil(x - 1e-6);
var sameDayLocal = (a, b) => {
  const x = new Date(a), y = new Date(b);
  return x.getFullYear() === y.getFullYear() && x.getMonth() === y.getMonth() && x.getDate() === y.getDate();
};

// src/domain/emoji.ts
var DEFAULT_EMOJI = "\u{1F4CC}";
var LEGACY_DEFAULT_EMOJI = "\u{1F9E0}";
var DICTIONARY = [
  [["email", "mail", "mails", "courriel", "inbox", "boite mail"], "\u{1F4E7}"],
  [["reunion", "meeting", "point equipe", "point d'equipe", "daily", "standup", "retro"], "\u{1F5D3}\uFE0F"],
  [["telephone", "coup de fil", "appel"], "\u{1F4DE}"],
  [["visio", "zoom", "teams", "meet"], "\u{1F4F9}"],
  [["presentation", "slide", "slides", "pitch", "deck"], "\u{1F4CA}"],
  [["code", "coder", "dev", "developpement", "bug", "debug", "refacto", "refactor", "review", "revue de code", "deploy", "pr "], "\u{1F4BB}"],
  [["design", "maquette", "figma", "ui", "ux"], "\u{1F3A8}"],
  [["ecrire", "redaction", "rediger", "rapport", "compte rendu", "compte-rendu", "doc", "documentation", "article de blog"], "\u{1F4DD}"],
  [["lire", "lecture", "livre", "article", "veille"], "\u{1F4D6}"],
  [["projet", "planifier", "planning", "roadmap", "organiser", "prioriser"], "\u{1F5C2}\uFE0F"],
  [["facture", "impot", "impots", "comptabilite", "budget", "banque", "finance", "compta", "virement"], "\u{1F9FE}"],
  [["administratif", "admin", "papier", "papiers", "dossier", "formulaire", "syndic", "assurance", "copro"], "\u{1F4C1}"],
  [["formation", "cours", "apprendre", "apprentissage", "etudier", "revision", "reviser", "certif", "certification"], "\u{1F393}"],
  [["menage", "nettoyer", "nettoyage", "rangement", "ranger", "aspirateur", "vaisselle"], "\u{1F9F9}"],
  [["linge", "lessive", "repassage", "machine"], "\u{1F9FA}"],
  [["cuisine", "cuisiner", "repas", "recette", "diner", "dejeuner", "manger", "eplucher", "legumes", "cuire", "riz", "pates", "four"], "\u{1F373}"],
  [["courses", "supermarche", "epicerie"], "\u{1F6D2}"],
  [["jardin", "plante", "plantes", "arrosage", "arroser"], "\u{1F331}"],
  [["reparation", "reparer", "bricolage", "bricoler", "travaux"], "\u{1F527}"],
  [["animal", "chat", "chats", "chien", "veterinaire", "litiere"], "\u{1F43E}"],
  [["famille", "enfant", "enfants", "parents"], "\u{1F46A}"],
  [["sport", "gym", "muscu", "musculation", "course a pied", "running", "entrainement", "salle"], "\u{1F3CB}\uFE0F"],
  [["yoga", "meditation", "mediter", "respiration", "relaxation", "etirements"], "\u{1F9D8}"],
  [["medecin", "docteur", "dentiste", "pharmacie", "ordonnance", "kine"], "\u{1FA7A}"],
  [["dormir", "sieste", "repos", "sommeil"], "\u{1F634}"],
  [["pause", "detente", "break", "cafe"], "\u2615"],
  [["marche", "promenade", "balade"], "\u{1F6B6}"],
  [["voyage", "vacances", "avion", "valise", "billet"], "\u2708\uFE0F"],
  [["voiture", "conduire", "essence", "garage", "recharge"], "\u{1F697}"],
  [["train", "transport", "tram", "bus"], "\u{1F686}"],
  [["cadeau", "anniversaire", "fete"], "\u{1F381}"],
  [["guitare"], "\u{1F3B8}"],
  [["musique", "piano", "instrument", "repetition", "solfege"], "\u{1F3B9}"],
  [["appeler", "contacter", "relancer", "rappeler"], "\u260E\uFE0F"],
  [["envoyer", "colis", "poste", "livraison"], "\u{1F4E6}"],
  [["achat", "acheter", "commander", "commande"], "\u{1F6CD}\uFE0F"],
  [["trier", "tri"], "\u{1F5C3}\uFE0F"],
  [["echecs", "echec"], "\u265F\uFE0F"],
  [["drag", "maquillage", "costume", "perruque"], "\u{1F484}"]
];
var DICTIONARY_EMOJIS = [...new Set(DICTIONARY.map(([, e]) => e))];
var escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
var PREFIX_STEMS = /* @__PURE__ */ new Set(["appel", "admin", "copro", "muscu", "retro", "kine", "visio", "doc", "impot", "debug", "devel"]);
var COMPILED = DICTIONARY.flatMap(
  ([keywords, emoji]) => keywords.map((kw) => {
    const n = normalizeText(kw);
    const tail = n.length >= 6 || PREFIX_STEMS.has(n) ? "" : "(s|x)?($|[^a-z0-9])";
    return { len: n.length, emoji, re: new RegExp("(^|[^a-z0-9])" + escapeRe(n) + tail) };
  })
);
var emojiIndex = null;
var STOP_WORDS = new Set(
  "les des une un le la de du et en au aux pour par sur avec dans mon ma mes ton ta tes son sa ses notre nos votre vos leur leurs ce cet cette ces qui que quoi faire fait refaire aller passer prendre mettre voir petit petite grand grande gros bien tout tous toute toutes tache taches chose choses truc trucs the and for with".split(" ")
);
function registerEmojiData(data) {
  emojiIndex = Array.isArray(data) ? data.filter((r) => Array.isArray(r) && r[3] !== 9).map((r) => ({
    emoji: r[0],
    label: normalizeText(r[1]).replace(/[^a-z0-9' ]+/g, " ").trim(),
    labelWords: normalizeText(r[1]).split(/[^a-z0-9]+/).filter(Boolean),
    tagWords: normalizeText(r[2]).split(/[^a-z0-9]+/).filter(Boolean)
  })) : null;
}
var singular = (w) => w.length > 4 && /[sx]$/.test(w) ? w.slice(0, -1) : w;
function searchIndex(norm) {
  if (!emojiIndex) return null;
  const words2 = [...new Set(norm.split(/[^a-z0-9]+/).filter((w) => w.length >= 3 && !STOP_WORDS.has(w) && !/^\d+$/.test(w)))];
  let best = null;
  for (const word of words2) {
    const forms = [.../* @__PURE__ */ new Set([word, singular(word)])];
    for (const row of emojiIndex) {
      let score = 99;
      for (const w of forms) {
        const eq = (x) => x === w || singular(x) === w;
        if (row.label === w) score = Math.min(score, 0);
        else if (row.labelWords.some(eq)) score = Math.min(score, 1 + row.labelWords.length * 0.01);
        else if (row.tagWords.some(eq)) score = Math.min(score, 2);
        else if (w.length >= 5 && row.labelWords.some((x) => x.startsWith(w))) score = Math.min(score, 3);
        else if (w.length >= 5 && row.tagWords.some((x) => x.startsWith(w))) score = Math.min(score, 4);
      }
      if (score < 99 && (!best || score < best.score || score === best.score && word.length > best.len)) best = { score, len: word.length, emoji: row.emoji };
    }
  }
  return best ? best.emoji : null;
}
function suggestEmoji(title) {
  const norm = normalizeText(title);
  if (!norm.trim()) return DEFAULT_EMOJI;
  let best = null;
  for (const k of COMPILED) if (k.re.test(norm) && (!best || k.len > best.len)) best = k;
  if (best) return best.emoji;
  return searchIndex(norm) || DEFAULT_EMOJI;
}
var titleKey = (t) => normalizeText(t).replace(/\([^)]*\)/g, " ").replace(/[^a-z0-9]+/g, " ").trim();
function personalEmoji(state, title) {
  const key = titleKey(title);
  if (!key || !state) return null;
  for (const r of state.routines || []) for (const it of r.items || []) if (it.emoji && titleKey(it.title) === key) return it.emoji;
  return null;
}
var emojiFor = (state, title) => personalEmoji(state, title) || suggestEmoji(title);
var migrateEmoji = (emoji, title) => emoji === LEGACY_DEFAULT_EMOJI ? suggestEmoji(title) : emoji;
function searchEmoji(data, query) {
  const q = normalizeText(query).trim();
  if (!q) return data.slice();
  const scored = [];
  data.forEach((row, i) => {
    const label = normalizeText(row[1]), tags = normalizeText(row[2]);
    const words2 = label.split(/\s+/), tagWords = tags.split(/\s+/);
    let score = -1;
    if (label === q) score = 0;
    else if (label.startsWith(q)) score = 1;
    else if (words2.some((w) => w.startsWith(q))) score = 2;
    else if (tagWords.some((w) => w.startsWith(q))) score = 3;
    else if (label.includes(q) || tags.includes(q)) score = 4;
    if (score >= 0) scored.push([score, i, row]);
  });
  return scored.sort((a, b) => a[0] - b[0] || a[1] - b[1]).map((x) => x[2]);
}

// src/domain/settings.ts
var DEFAULT_SETTINGS = Object.freeze({
  sound: true,
  autoStartNext: true,
  defaultMinutes: 25,
  theme: "auto",
  showDone: false,
  clockStyle: "ring",
  accent: "green",
  autoAdvance: false,
  routineInsert: "bottom",
  soundType: "chime",
  warnPercent: 0,
  style: "modern",
  harmony: "single",
  tint: "soft"
});
var ACCENT_ALIASES = { pink: "magenta" };
var SOUND_ALIASES = { gong: "bowl", beep: "harp" };
var oneOf = (values, v) => values.includes(v);
function normalizeSettings(raw) {
  const r = raw && typeof raw === "object" ? raw : {};
  const bool = (k) => typeof r[k] === "boolean" ? r[k] : DEFAULT_SETTINGS[k];
  const warn = Number(r.warnPercent);
  return {
    sound: bool("sound"),
    autoStartNext: bool("autoStartNext"),
    defaultMinutes: toMinutes(r.defaultMinutes) ?? DEFAULT_SETTINGS.defaultMinutes,
    theme: oneOf(THEMES, r.theme) ? r.theme : DEFAULT_SETTINGS.theme,
    showDone: bool("showDone"),
    clockStyle: oneOf(CLOCK_STYLES, r.clockStyle) ? r.clockStyle : DEFAULT_SETTINGS.clockStyle,
    accent: oneOf(ACCENTS, r.accent) ? r.accent : ACCENT_ALIASES[String(r.accent)] || DEFAULT_SETTINGS.accent,
    harmony: oneOf(HARMONIES, r.harmony) ? r.harmony : DEFAULT_SETTINGS.harmony,
    autoAdvance: bool("autoAdvance"),
    routineInsert: oneOf(ROUTINE_INSERTS, r.routineInsert) ? r.routineInsert : DEFAULT_SETTINGS.routineInsert,
    soundType: oneOf(SOUNDS, r.soundType) ? r.soundType : SOUND_ALIASES[String(r.soundType)] || DEFAULT_SETTINGS.soundType,
    warnPercent: oneOf(WARN_PERCENTS, warn) ? warn : DEFAULT_SETTINGS.warnPercent,
    style: oneOf(STYLES, r.style) ? r.style : DEFAULT_SETTINGS.style,
    tint: oneOf(TINTS, r.tint) ? r.tint : DEFAULT_SETTINGS.tint
  };
}
function updateSettings(state, patch = {}) {
  return produce(state, (s) => {
    const cur = s.settings;
    for (const k of ["sound", "autoStartNext", "showDone", "autoAdvance"]) if (typeof patch[k] === "boolean") cur[k] = patch[k];
    if ("defaultMinutes" in patch) {
      const m = toMinutes(patch.defaultMinutes);
      if (m !== null) cur.defaultMinutes = m;
    }
    if (oneOf(THEMES, patch.theme)) cur.theme = patch.theme;
    if (oneOf(CLOCK_STYLES, patch.clockStyle)) cur.clockStyle = patch.clockStyle;
    if (oneOf(ACCENTS, patch.accent)) cur.accent = patch.accent;
    if (oneOf(ROUTINE_INSERTS, patch.routineInsert)) cur.routineInsert = patch.routineInsert;
    if (oneOf(SOUNDS, patch.soundType)) cur.soundType = patch.soundType;
    if ("warnPercent" in patch && oneOf(WARN_PERCENTS, Number(patch.warnPercent))) cur.warnPercent = Number(patch.warnPercent);
    if (oneOf(STYLES, patch.style)) cur.style = patch.style;
    if (oneOf(HARMONIES, patch.harmony)) cur.harmony = patch.harmony;
    if (oneOf(TINTS, patch.tint)) cur.tint = patch.tint;
  });
}

// src/domain/state.ts
function newList(id, name) {
  return { id, name, tasks: [], active: null, alertedTaskId: null };
}
function createState() {
  return {
    version: 3,
    lists: [newList(MAIN_LIST_ID, MAIN_LIST_NAME)],
    currentListId: MAIN_LIST_ID,
    later: [],
    done: [],
    trash: [],
    requests: [],
    routines: [],
    settings: { ...DEFAULT_SETTINGS },
    updatedAtMs: 0,
    history: [],
    writer: null
  };
}
function getList(state, listId) {
  return state.lists.find((l) => l.id === listId) || null;
}
function locateTask(state, taskId) {
  for (const list2 of state.lists) {
    const index = list2.tasks.findIndex((t) => t.id === taskId);
    if (index >= 0) return { list: list2, index, task: list2.tasks[index] };
  }
  return null;
}

// src/domain/running.ts
var plannedSec = (t) => Math.round(t.minutes * 60);
var isListRunning = (list2) => !!list2 && !!list2.active && list2.active.startedAtMs !== null && list2.active.startedAtMs !== void 0;
function runningMs(list2, taskId, now) {
  return list2.active && list2.active.taskId === taskId && isListRunning(list2) ? Math.max(0, now - list2.active.startedAtMs) : 0;
}
var toMs = (sec2) => Math.round(sec2 * 1e3) / 1e3;
function bankRunningTime(list2, now) {
  if (!isListRunning(list2)) return;
  const t = list2.tasks.find((x) => x.id === list2.active.taskId);
  if (t) t.spentSec = toMs(t.spentSec + runningMs(list2, t.id, now) / 1e3);
  list2.active.startedAtMs = null;
}
var isRunning = (state, listId) => isListRunning(getList(state, listId));
function nextTask(state, listId) {
  const l = getList(state, listId);
  return l && l.active ? l.tasks[1] || null : null;
}
var activeLists = (state) => state.lists.filter((l) => l.active);
var headTask = (list2) => list2.active ? list2.tasks.find((x) => x.id === list2.active.taskId) : list2.tasks[0];
function elapsedSec(state, taskId, now) {
  const loc = locateTask(state, taskId);
  return loc ? Math.floor((Math.round(loc.task.spentSec * 1e3) + runningMs(loc.list, taskId, now)) / 1e3) : 0;
}
function preciseElapsedSec(state, taskId, now) {
  const loc = locateTask(state, taskId);
  return loc ? loc.task.spentSec + runningMs(loc.list, taskId, now) / 1e3 : 0;
}
function remainingSec(state, taskId, now) {
  const loc = locateTask(state, taskId);
  return loc ? plannedSec(loc.task) - elapsedSec(state, taskId, now) : 0;
}

// src/domain/history.ts
var TRASH_MAX = 2e3;
var TRASH_DAYS = 90;
var REQUESTS_MAX = 50;
function logRemoval(s, list2, task, now, how) {
  const { finishByMs: _milestone, lockedBudgetSec: _lock, ...t } = task;
  const entry = { ...t, deletedAtMs: now, how, listId: list2.id, listName: list2.name, ...list2.date ? { date: list2.date } : {} };
  const limit = now - TRASH_DAYS * 864e5;
  s.trash = [entry, ...(s.trash || []).filter((x) => x.deletedAtMs >= limit)].slice(0, TRASH_MAX);
}
var DAY = 864e5;
var DONE_DAYS = 120;
var HISTORY_NOTES_DAYS = 14;
var DOC_BUDGET_BYTES = 7e5;
var byteLength = (x) => new TextEncoder().encode(JSON.stringify(x)).length;
function compactHistory(state, now) {
  const doneLimit = now - DONE_DAYS * DAY, notesLimit = now - HISTORY_NOTES_DAYS * DAY;
  let changed = false;
  const strip = (t, at2) => {
    if (t.notes === void 0 || at2 >= notesLimit) return t;
    changed = true;
    const { notes: _notes, ...rest } = t;
    return rest;
  };
  let done = state.done.filter((t) => !(t.completedAtMs < doneLimit)).map((t) => strip(t, t.completedAtMs));
  let trash = (state.trash || []).map((t) => strip(t, t.deletedAtMs));
  if (done.length !== state.done.length) changed = true;
  let excess = byteLength({ ...state, done, trash }) - DOC_BUDGET_BYTES;
  if (excess > 0) {
    const entries = [
      ...done.map((t) => ({ at: t.completedAtMs, item: t })),
      ...trash.map((t) => ({ at: t.deletedAtMs, item: t }))
    ].sort((x, y) => x.at - y.at);
    const dropped = /* @__PURE__ */ new Set();
    for (const e of entries) {
      if (excess <= 0) break;
      dropped.add(e.item);
      excess -= byteLength(e.item) + 1;
    }
    done = done.filter((t) => !dropped.has(t));
    trash = trash.filter((t) => !dropped.has(t));
    changed = true;
  }
  return changed ? { ...state, done, trash } : state;
}
function doneEntry(task, list2, now) {
  const { finishByMs: _milestone, lockedBudgetSec: _lock, ...rest } = task;
  return { ...rest, completedAtMs: now, listId: list2.id, listName: list2.name, ...list2.date ? { date: list2.date } : {} };
}
function doneStats(state) {
  return {
    count: state.done.length,
    spentSec: state.done.reduce((a, t) => a + t.spentSec, 0),
    estimatedSec: state.done.reduce((a, t) => a + t.minutes * 60, 0)
  };
}
function reopenDone(state, id, fallbackListId) {
  const idx = state.done.findIndex((t) => t.id === id);
  if (idx < 0) return state;
  return produce(state, (s) => {
    const [{ completedAtMs: _c, listId, listName: _n, date: _d, ...task }] = s.done.splice(idx, 1);
    const target = getList(s, listId) || getList(s, fallbackListId) || s.lists[0];
    target.tasks.push(task);
  });
}
function clearDone(state) {
  if (!state.done.length) return state;
  return produce(state, (s) => {
    s.done = [];
  });
}
var doneForList = (state, listId) => state.done.filter((d) => d.listId === listId);
function isListCleared(state, listId) {
  const l = getList(state, listId);
  return !!l && l.tasks.length === 0 && state.done.some((d) => d.listId === listId);
}

// src/domain/schedule.ts
var rendezVousMs = (l, i) => {
  const ms = l.tasks[i].plannedStartMs;
  return i > 0 && isFiniteNumber(ms) ? ms : null;
};
var hasDeadlines = (l) => !!l && (isFiniteNumber(l.finishByMs) || l.tasks.some((t, i) => isFiniteNumber(t.finishByMs) || rendezVousMs(l, i) !== null));
var lockOf = (l, t) => isFiniteNumber(t.lockedBudgetSec) && hasDeadlines(l) ? t.lockedBudgetSec : null;
var EPSILON = 1e-6;
function releaseLocksIfUnconstrained(list2) {
  if (hasDeadlines(list2)) return;
  for (const t of list2.tasks) delete t.lockedBudgetSec;
}
function constraints(l) {
  const n = l.tasks.length;
  const out = [];
  l.tasks.forEach((t, i) => {
    let deadline = isFiniteNumber(t.finishByMs) ? t.finishByMs : null;
    if (i === n - 1 && isFiniteNumber(l.finishByMs)) deadline = deadline === null ? l.finishByMs : Math.min(deadline, l.finishByMs);
    const explicit = deadline !== null;
    const rdv = i + 1 < n ? rendezVousMs(l, i + 1) : null;
    if (rdv !== null) deadline = deadline === null ? rdv : Math.min(deadline, rdv);
    if (deadline !== null) out.push([i, deadline, !explicit]);
  });
  return out;
}
function prorata(ids, budget, P, E, keep) {
  let kept = ids.slice();
  const exhausted = [];
  let factor = 1;
  for (let guard = 0; guard < 100; guard++) {
    const sumP = kept.reduce((a, i) => a + P[i], 0);
    factor = sumP > 0 ? Math.min(1, budget / sumP) : 1;
    const over = kept.filter((i) => i !== keep && P[i] * factor < E[i]);
    if (!over.length) break;
    for (const i of over) {
      exhausted.push([i, factor]);
      budget -= E[i];
    }
    kept = kept.filter((i) => !over.includes(i));
  }
  return { factor, kept, exhausted };
}
function plan(state, listId, now) {
  const l = getList(state, listId);
  if (!l) return { tasks: [], segments: [] };
  const activeId = l.active ? l.active.taskId : null;
  const n = l.tasks.length;
  const P = l.tasks.map((t) => plannedSec(t));
  const E = l.tasks.map((t) => preciseElapsedSec(state, t.id, now));
  const locked = l.tasks.map((t) => lockOf(l, t) !== null);
  const B = l.tasks.map((t, i) => lockOf(l, t) ?? P[i]);
  const rem = l.tasks.map((t, i) => t.id === activeId ? B[i] - E[i] : Math.max(0, B[i] - E[i]));
  const adjusted = rem.slice();
  const budgets = B.slice();
  const factors = l.tasks.map(() => 1);
  const notBefore = (i) => {
    const t = l.tasks[i];
    return i < n && t.id !== activeId && !(E[i] > 0) && isFiniteNumber(t.plannedStartMs) ? t.plannedStartMs : -Infinity;
  };
  const segments = [];
  let first = 0, cursor = now;
  for (const [last, deadline, rdvOnly] of constraints(l)) {
    cursor = Math.max(cursor, notBefore(first));
    const idx = [];
    for (let i = first; i <= last; i++) idx.push(i);
    const planned = idx.reduce((a, i) => a + Math.max(0, rem[i]), 0);
    const available = (deadline - cursor) / 1e3;
    const free = idx.filter((i) => !locked[i]);
    const head = free.find((i) => l.tasks[i].id === activeId);
    const queued = free.filter((i) => i !== head);
    const room = available - idx.reduce((a, i) => a + (locked[i] ? Math.max(0, rem[i]) : 0), 0);
    let factor = 1;
    let late = false;
    if (available < planned) {
      if (head !== void 0) {
        const K = room + free.reduce((a, i) => a + E[i], 0);
        if (K > EPSILON) {
          const share = prorata(free, K, P, E, head);
          budgets[head] = P[head] * share.factor;
          adjusted[head] = budgets[head] - E[head];
          factors[head] = factor = share.factor;
        } else late = true;
      }
      const roomLeft = room - (head !== void 0 ? Math.max(0, adjusted[head]) : 0);
      const plannedLeft = queued.reduce((a, i) => a + Math.max(0, rem[i]), 0);
      if (plannedLeft > roomLeft) {
        if (roomLeft > EPSILON) {
          const share = prorata(queued, roomLeft + queued.reduce((a, i) => a + E[i], 0), P, E);
          for (const [i, f] of share.exhausted) {
            adjusted[i] = 0;
            budgets[i] = P[i] * f;
            factors[i] = f;
          }
          for (const i of share.kept) {
            adjusted[i] = P[i] * share.factor - E[i];
            budgets[i] = P[i] * share.factor;
            factors[i] = share.factor;
          }
          factor = share.factor;
        } else late = true;
      }
    }
    segments.push({
      endIndex: last,
      deadlineAtMs: deadline,
      plannedSec: Math.round(planned),
      availableSec: Math.max(0, Math.round(available)),
      factor,
      late,
      ...rdvOnly ? { rdv: true } : {}
    });
    cursor += idx.reduce((a, i) => a + Math.max(0, adjusted[i]), 0) * 1e3;
    first = last + 1;
  }
  let t0 = now;
  const tasks2 = l.tasks.map((t, i) => {
    t0 = Math.max(t0, notBefore(i));
    const start = Math.round(t0);
    t0 += Math.max(0, adjusted[i]) * 1e3;
    return { taskId: t.id, startAtMs: start, endAtMs: Math.round(t0), plannedSec: rem[i], adjustedSec: adjusted[i], budgetSec: budgets[i], factor: factors[i] };
  });
  return { tasks: tasks2, segments };
}
function slotOf(state, taskId, now) {
  const loc = locateTask(state, taskId);
  return loc ? plan(state, loc.list.id, now).tasks.find((x) => x.taskId === taskId) || null : null;
}
function effectiveRemainingSec(state, taskId, now) {
  const slot = slotOf(state, taskId, now);
  return slot ? shownSec(slot.adjustedSec) : 0;
}
function anchorPlanned(state, toMs2) {
  let changed = false;
  const lists = state.lists.map((l) => {
    let listChanged = false;
    const tasks2 = l.tasks.map((t) => {
      if (!t.plannedStart) return t;
      if (!l.date && isFiniteNumber(t.plannedStartMs)) return t;
      const ms = toMs2(l.date || null, t.plannedStart);
      if (!isFiniteNumber(ms) || ms === t.plannedStartMs) return t;
      listChanged = true;
      return { ...t, plannedStartMs: ms };
    });
    if (!listChanged) return l;
    changed = true;
    return { ...l, tasks: tasks2 };
  });
  return changed ? { ...state, lists } : state;
}
function totals(state, listId, now) {
  const l = getList(state, listId);
  if (!l) return { count: 0, remainingSec: 0, finishAtMs: null, progress: 0 };
  let remaining = 0, planned = 0, achieved = 0;
  for (const t of l.tasks) {
    const p = plannedSec(t);
    remaining += Math.max(0, remainingSec(state, t.id, now));
    planned += p;
    achieved += Math.min(p, elapsedSec(state, t.id, now));
  }
  for (const d of state.done) {
    if (d.listId === listId && sameDayLocal(d.completedAtMs, now)) {
      planned += d.minutes * 60;
      achieved += d.minutes * 60;
    }
  }
  const count = l.tasks.length;
  return { count, remainingSec: remaining, finishAtMs: count ? now + remaining * 1e3 : null, progress: planned ? achieved / planned : 0 };
}
function runningTimers(state, now) {
  return state.lists.filter(isListRunning).map((list2) => {
    const task = list2.tasks.find((x) => x.id === list2.active.taskId);
    return { list: list2, task, remaining: effectiveRemainingSec(state, task.id, now) };
  }).sort((a, b) => a.remaining - b.remaining);
}

// src/domain/milestones.ts
var milestonePositions = (tasks2) => tasks2.map((t) => isFiniteNumber(t.finishByMs) ? t.finishByMs : null);
function restoreMilestones(list2, positions) {
  list2.tasks.forEach((t) => {
    delete t.finishByMs;
  });
  positions.forEach((ms, i) => {
    if (ms !== null && list2.tasks[i]) list2.tasks[i].finishByMs = ms;
  });
}
function keepingMilestones(list2, reorder) {
  const positions = milestonePositions(list2.tasks);
  reorder();
  restoreMilestones(list2, positions);
}
function handOverMilestone(list2, index) {
  const t = list2.tasks[index];
  if (!t || !isFiniteNumber(t.finishByMs)) return;
  const prev = list2.tasks[index - 1];
  if (prev && !isFiniteNumber(prev.finishByMs)) prev.finishByMs = t.finishByMs;
  delete t.finishByMs;
}
function setTaskFinishBy(state, taskId, ms) {
  if (!locateTask(state, taskId)) return state;
  return produce(state, (s) => {
    const { list: list2, task } = locateTask(s, taskId);
    if (isFiniteNumber(ms)) task.finishByMs = ms;
    else delete task.finishByMs;
    releaseLocksIfUnconstrained(list2);
  });
}
function setListFinishBy(state, listId, ms) {
  if (!getList(state, listId)) return state;
  return produce(state, (s) => {
    const l = getList(s, listId);
    if (isFiniteNumber(ms)) l.finishByMs = ms;
    else delete l.finishByMs;
    releaseLocksIfUnconstrained(l);
  });
}
function moveFinishBy(state, listId, fromTaskId, toTaskId) {
  const l = getList(state, listId);
  if (!l) return state;
  const from = fromTaskId ? l.tasks.find((t) => t.id === fromTaskId) : null;
  const ms = from ? from.finishByMs : l.finishByMs;
  const to = l.tasks.find((t) => t.id === toTaskId);
  if (!isFiniteNumber(ms) || !to || to === from || isFiniteNumber(to.finishByMs)) return state;
  return produce(state, (s) => {
    const list2 = getList(s, listId);
    if (fromTaskId) delete list2.tasks.find((t) => t.id === fromTaskId).finishByMs;
    else delete list2.finishByMs;
    list2.tasks.find((t) => t.id === toTaskId).finishByMs = ms;
  });
}

// src/domain/timer.ts
function pinActiveFirst(list2) {
  if (!list2.active) return;
  const i = list2.tasks.findIndex((t) => t.id === list2.active.taskId);
  if (i > 0) list2.tasks.unshift(list2.tasks.splice(i, 1)[0]);
}
function startTask(state, listId, taskId, now) {
  const l = getList(state, listId);
  if (!l) return state;
  const target = taskId || l.active && l.active.taskId || l.tasks[0] && l.tasks[0].id;
  if (!target || !l.tasks.some((t) => t.id === target)) return state;
  if (isListRunning(l) && l.active.taskId === target) return state;
  return produce(state, (s) => {
    const list2 = getList(s, listId);
    bankRunningTime(list2, now);
    keepingMilestones(list2, () => {
      list2.active = { taskId: target, startedAtMs: now };
      pinActiveFirst(list2);
    });
  });
}
function pauseTask(state, listId, now) {
  if (!isRunning(state, listId)) return state;
  return produce(state, (s) => bankRunningTime(getList(s, listId), now));
}
var toggleTimer = (state, listId, now) => isRunning(state, listId) ? pauseTask(state, listId, now) : startTask(state, listId, null, now);
function adjustTime(state, listId, deltaMin) {
  const l = getList(state, listId);
  if (!l || !l.tasks.length) return state;
  return produce(state, (s) => {
    const list2 = getList(s, listId);
    const t = headTask(list2);
    if (isFiniteNumber(t.lockedBudgetSec)) t.lockedBudgetSec = clamp(t.lockedBudgetSec + deltaMin * 60, 1, MAX_MINUTES * 60);
    else t.minutes = clamp(t.minutes + deltaMin, MIN_MINUTES, MAX_MINUTES);
    list2.alertedTaskId = null;
  });
}
function setRemainingSec(state, listId, remaining, now) {
  const r = Number(remaining);
  const l = getList(state, listId);
  if (remaining === null || !Number.isFinite(r) || r < 1 || !l || !l.tasks.length) return state;
  return produce(state, (s) => {
    const list2 = getList(s, listId);
    const t = headTask(list2);
    if (isListRunning(list2)) {
      bankRunningTime(list2, now);
      list2.active.startedAtMs = now;
    }
    t.minutes = minutesFromSec(Math.min(r, MAX_MINUTES * 60) + Math.floor(t.spentSec));
    delete t.lockedBudgetSec;
    list2.alertedTaskId = null;
  });
}
function setRemaining(state, listId, remainingMin, now) {
  const m = toMinutes(remainingMin);
  if (m === null) return state;
  const s = setRemainingSec(state, listId, m * 60, now);
  if (s === state) return state;
  return produce(s, (x) => {
    const t = headTask(getList(x, listId));
    t.minutes = clamp(t.minutes, MIN_MINUTES, MAX_MINUTES);
  });
}
function setShownRemaining(state, listId, sec2, now) {
  const l = getList(state, listId);
  const r = Number(sec2);
  if (!l || !l.tasks.length || sec2 === null || !Number.isFinite(r) || r < 1) return { state, capped: false };
  if (!hasDeadlines(l)) return { state: setRemainingSec(state, listId, r, now), capped: false };
  const head = headTask(l);
  const index = l.tasks.indexOf(head);
  const before = plan(state, listId, now);
  const segment = before.segments.find((g) => g.endIndex >= index);
  const start = before.tasks[index].startAtMs;
  const room = segment && segment.deadlineAtMs > start ? (segment.deadlineAtMs - start) / 1e3 : Infinity;
  const want = Math.min(r, room);
  const next = produce(state, (s) => {
    const list2 = getList(s, listId);
    if (isListRunning(list2)) {
      bankRunningTime(list2, now);
      list2.active.startedAtMs = now;
    }
    const t = list2.tasks[index];
    t.lockedBudgetSec = clamp(preciseElapsedSec(s, t.id, now) + want, 1, MAX_MINUTES * 60);
    list2.alertedTaskId = null;
  });
  return { state: next, capped: r > room + 1 };
}
function resetTime(state, taskId, now) {
  if (!locateTask(state, taskId)) return state;
  return produce(state, (s) => {
    const { list: list2, task } = locateTask(s, taskId);
    task.spentSec = 0;
    task.minutes = clamp(Math.round(task.minutes), MIN_MINUTES, MAX_MINUTES);
    delete task.lockedBudgetSec;
    if (list2.active && list2.active.taskId === taskId && isListRunning(list2)) list2.active.startedAtMs = now;
    if (list2.alertedTaskId === taskId) list2.alertedTaskId = null;
  });
}
function completeTask(state, listId, now, taskId, startNext) {
  const l = getList(state, listId);
  if (!l) return state;
  const targetId = taskId || l.active && l.active.taskId;
  const index = l.tasks.findIndex((t) => t.id === targetId);
  if (index < 0) return state;
  return produce(state, (s) => {
    const list2 = getList(s, listId);
    const wasActive = !!(list2.active && list2.active.taskId === targetId);
    const wasRunning = wasActive && isListRunning(list2);
    if (wasActive) bankRunningTime(list2, now);
    const [task] = list2.tasks.splice(index, 1);
    s.done.unshift(doneEntry(task, list2, now));
    if (list2.alertedTaskId === targetId) list2.alertedTaskId = null;
    if (wasActive) {
      handOverTimer(list2, wasRunning && (startNext ?? s.settings.autoStartNext), now);
    }
  });
}
function handOverTimer(list2, start, now) {
  const by = list2.active && list2.active.startedBy;
  const next = list2.tasks[0];
  list2.active = next ? { taskId: next.id, startedAtMs: start ? now : null, ...by ? { startedBy: by } : {} } : null;
}
function skipTask(state, listId, now) {
  const l = getList(state, listId);
  if (!l || !l.active || l.tasks.length < 2) return state;
  return produce(state, (s) => {
    const list2 = getList(s, listId);
    const wasRunning = isListRunning(list2);
    bankRunningTime(list2, now);
    keepingMilestones(list2, () => {
      const i = list2.tasks.findIndex((t) => t.id === list2.active.taskId);
      list2.tasks.push(list2.tasks.splice(i, 1)[0]);
    });
    handOverTimer(list2, wasRunning, now);
  });
}
function markNewStarts(prev, next, deviceId) {
  let out = next;
  for (const l of next.lists) {
    if (!isListRunning(l)) continue;
    const p = prev.lists.find((x) => x.id === l.id);
    const started = !p || !p.active || p.active.taskId !== l.active.taskId || p.active.startedAtMs !== l.active.startedAtMs;
    if (started) out = markStartedBy(out, l.id, deviceId);
  }
  return out;
}
function markStartedBy(state, listId, deviceId) {
  const l = getList(state, listId);
  if (!l || !l.active || !deviceId || l.active.startedBy === deviceId) return state;
  return produce(state, (s) => {
    getList(s, listId).active.startedBy = deviceId;
  });
}

// src/domain/tasks.ts
function addTask(state, listId, { title, minutes, emoji } = {}, { position = "bottom", afterId = null } = {}) {
  const parsed = parseQuickAdd(title);
  if (!parsed.title || !getList(state, listId)) return state;
  const mins2 = toMinutes(minutes) ?? parsed.minutes;
  return produce(state, (s) => {
    const list2 = getList(s, listId);
    const task = {
      id: newId(),
      emoji: String(emoji ?? "").trim() || emojiFor(state, parsed.title),
      title: parsed.title,
      minutes: mins2 !== null ? clamp(mins2, MIN_MINUTES, MAX_MINUTES) : s.settings.defaultMinutes,
      spentSec: 0
    };
    const after = afterId ? list2.tasks.findIndex((t) => t.id === afterId) : -1;
    if (after >= 0) list2.tasks.splice(after + 1, 0, task);
    else if (position === "top") list2.tasks.splice(list2.active ? 1 : 0, 0, task);
    else list2.tasks.push(task);
  });
}
function updateTask(state, taskId, patch = {}) {
  if (!locateTask(state, taskId)) return state;
  return produce(state, (s) => {
    const { list: list2, task: t } = locateTask(s, taskId);
    if ("title" in patch) {
      const v = String(patch.title ?? "").trim();
      const automatic = t.emoji === suggestEmoji(t.title) || t.emoji === personalEmoji(state, t.title);
      if (v && v !== t.title && !("emoji" in patch) && automatic) t.emoji = emojiFor(state, v);
      if (v) t.title = v;
    }
    if ("minutes" in patch) {
      const m = toMinutes(patch.minutes);
      if (m !== null) {
        t.minutes = m;
        delete t.lockedBudgetSec;
      }
    }
    if ("notes" in patch) {
      const n = String(patch.notes ?? "").trim().slice(0, NOTES_MAX);
      if (n) t.notes = n;
      else delete t.notes;
    }
    if ("plannedStart" in patch) {
      const p = normalizeHHMM(patch.plannedStart);
      if (p) t.plannedStart = p;
      else delete t.plannedStart;
      if (p && isFiniteNumber(patch.plannedStartMs)) t.plannedStartMs = patch.plannedStartMs;
      else delete t.plannedStartMs;
      releaseLocksIfUnconstrained(list2);
    }
    if ("durationSec" in patch) {
      const d = Number(patch.durationSec);
      if (Number.isFinite(d) && d >= 1) {
        t.minutes = minutesFromSec(d);
        delete t.lockedBudgetSec;
      }
    }
    if ("emoji" in patch) t.emoji = String(patch.emoji ?? "").trim() || emojiFor(state, t.title);
  });
}
function deleteTask(state, taskId, now) {
  if (!locateTask(state, taskId)) return state;
  return produce(state, (s) => {
    const { list: list2, index } = locateTask(s, taskId);
    const wasActive = !!(list2.active && list2.active.taskId === taskId);
    const wasRunning = wasActive && isListRunning(list2);
    handOverMilestone(list2, index);
    if (wasActive) bankRunningTime(list2, now);
    logRemoval(s, list2, list2.tasks[index], now, "delete");
    list2.tasks.splice(index, 1);
    if (wasActive) {
      handOverTimer(list2, wasRunning && s.settings.autoStartNext, now);
      if (list2.alertedTaskId === taskId) list2.alertedTaskId = null;
    }
  });
}
function duplicateTask(state, taskId) {
  if (!locateTask(state, taskId)) return state;
  return produce(state, (s) => {
    const { list: list2, index, task } = locateTask(s, taskId);
    const { finishByMs: _milestone, lockedBudgetSec: _lock, ...copy } = task;
    list2.tasks.splice(index + 1, 0, { ...copy, id: newId(), spentSec: 0 });
  });
}
function moveTask(state, taskId, delta) {
  const loc = locateTask(state, taskId);
  if (!loc) return state;
  const to = loc.index + delta;
  const top = loc.list.active ? 1 : 0;
  if (loc.index < top || to < top || to >= loc.list.tasks.length) return state;
  return produce(state, (s) => {
    const { list: list2 } = locateTask(s, taskId);
    keepingMilestones(list2, () => {
      const [t] = list2.tasks.splice(loc.index, 1);
      list2.tasks.splice(to, 0, t);
    });
  });
}
function reorderTasks(state, listId, orderedIds) {
  if (!getList(state, listId)) return state;
  return produce(state, (s) => {
    const list2 = getList(s, listId);
    keepingMilestones(list2, () => {
      const byId = new Map(list2.tasks.map((t) => [t.id, t]));
      const out = [];
      for (const id of orderedIds) {
        const t = byId.get(id);
        if (t) {
          out.push(t);
          byId.delete(id);
        }
      }
      list2.tasks = out.concat([...byId.values()]);
      pinActiveFirst(list2);
    });
  });
}
function promoteTask(state, listId, taskId, now) {
  const l = getList(state, listId);
  if (!l) return state;
  const index = l.tasks.findIndex((t) => t.id === taskId);
  if (index <= 0) return state;
  if (isListRunning(l)) return startTask(state, listId, taskId, now);
  return produce(state, (s) => {
    const list2 = getList(s, listId);
    keepingMilestones(list2, () => {
      list2.tasks.unshift(list2.tasks.splice(index, 1)[0]);
    });
    if (list2.active) list2.active = { taskId, startedAtMs: null };
  });
}
function moveTaskToEdge(state, taskId, edge) {
  const loc = locateTask(state, taskId);
  if (!loc) return state;
  const top = loc.list.active ? 1 : 0;
  if (loc.index < top) return state;
  const target = edge === "top" ? top : loc.list.tasks.length - 1;
  if (target === loc.index) return state;
  return produce(state, (s) => {
    const { list: list2 } = locateTask(s, taskId);
    keepingMilestones(list2, () => {
      const [t] = list2.tasks.splice(loc.index, 1);
      list2.tasks.splice(target, 0, t);
    });
  });
}
function moveTaskToList(state, taskId, targetListId, now) {
  const loc = locateTask(state, taskId);
  if (!loc || !getList(state, targetListId) || loc.list.id === targetListId) return state;
  return produce(state, (s) => {
    const { list: list2, index } = locateTask(s, taskId);
    if (list2.active && list2.active.taskId === taskId) {
      bankRunningTime(list2, now);
      list2.active = null;
    }
    handOverMilestone(list2, index);
    const [t] = list2.tasks.splice(index, 1);
    delete t.lockedBudgetSec;
    getList(s, targetListId).tasks.push(t);
  });
}
function moveToLater(state, taskId, now) {
  if (!locateTask(state, taskId)) return state;
  return produce(state, (s) => {
    const { list: list2, index } = locateTask(s, taskId);
    if (list2.active && list2.active.taskId === taskId) {
      bankRunningTime(list2, now);
      list2.active = null;
    }
    handOverMilestone(list2, index);
    logRemoval(s, list2, list2.tasks[index], now, "later");
    const [t] = list2.tasks.splice(index, 1);
    delete t.lockedBudgetSec;
    s.later.push(t);
  });
}
function reactivateLater(state, id, listId) {
  const index = state.later.findIndex((t) => t.id === id);
  if (index < 0 || !getList(state, listId)) return state;
  return produce(state, (s) => {
    getList(s, listId).tasks.push(s.later.splice(index, 1)[0]);
  });
}
function deleteLater(state, id) {
  if (!state.later.some((t) => t.id === id)) return state;
  return produce(state, (s) => {
    s.later = s.later.filter((t) => t.id !== id);
  });
}

// src/domain/lists.ts
function createList(state, name) {
  return produce(state, (s) => {
    const list2 = newList(newId(), String(name ?? "").trim() || `Liste ${s.lists.length + 1}`);
    s.lists.push(list2);
    s.currentListId = list2.id;
  });
}
function renameList(state, listId, name) {
  const n = String(name ?? "").trim();
  if (!n || !getList(state, listId)) return state;
  return produce(state, (s) => {
    getList(s, listId).name = n;
  });
}
function deleteList(state, listId, now) {
  const index = state.lists.findIndex((l) => l.id === listId);
  if (index < 0 || state.lists.length < 2) return state;
  return produce(state, (s) => {
    const gone = s.lists[index];
    for (const t of [...gone.tasks].reverse()) logRemoval(s, gone, t, now, "list");
    s.lists.splice(index, 1);
    if (s.currentListId === listId) s.currentListId = (s.lists[index] || s.lists[index - 1]).id;
  });
}
function setCurrentList(state, listId) {
  if (!getList(state, listId) || state.currentListId === listId) return state;
  return { ...state, currentListId: listId };
}

// src/domain/routines.ts
function cleanTiming(t) {
  const raw = t;
  if (!raw || typeof raw !== "object" || !raw.mode || !["start", "end"].includes(raw.mode)) return null;
  const m = String(raw.time ?? "").trim().match(/^(\d{1,2}):(\d{2})$/);
  if (!m || +m[1] > 23 || +m[2] > 59) return null;
  return { mode: raw.mode, time: `${pad2(+m[1])}:${m[2]}` };
}
function cleanRoutineItems(items) {
  const out = [];
  for (const it of Array.isArray(items) ? items : []) {
    if (!it || typeof it !== "object") continue;
    const p = parseQuickAdd(it.title);
    if (!p.title) continue;
    const m = toMinutes(it.minutes) ?? p.minutes;
    out.push({
      title: p.title,
      emoji: migrateEmoji(String(it.emoji ?? "").trim(), p.title) || suggestEmoji(p.title),
      minutes: m !== null ? clamp(m, MIN_MINUTES, MAX_MINUTES) : DEFAULT_SETTINGS.defaultMinutes
    });
  }
  return out;
}
function createRoutine(state, name, items, timing) {
  const n = String(name ?? "").trim();
  const clean = cleanRoutineItems(items);
  if (!n || !clean.length) return state;
  return produce(state, (s) => {
    const r = { id: newId(), name: n, items: clean };
    const t = cleanTiming(timing);
    if (t) r.timing = t;
    s.routines.push(r);
  });
}
function updateRoutine(state, id, { name, items, timing } = {}) {
  const n = String(name ?? "").trim();
  const clean = cleanRoutineItems(items);
  if (!n || !clean.length || !state.routines.some((r) => r.id === id)) return state;
  return produce(state, (s) => {
    const r = s.routines.find((x) => x.id === id);
    r.name = n;
    r.items = clean;
    const t = cleanTiming(timing);
    if (t) r.timing = t;
    else delete r.timing;
  });
}
function deleteRoutine(state, id) {
  if (!state.routines.some((r) => r.id === id)) return state;
  return produce(state, (s) => {
    s.routines = s.routines.filter((r) => r.id !== id);
  });
}
function saveListAsRoutine(state, listId, name) {
  const l = getList(state, listId);
  if (!l || !l.tasks.length) return state;
  return createRoutine(state, name, l.tasks.map(({ title, emoji, minutes }) => ({ title, emoji, minutes })));
}
var freshTasks = (r) => r.items.map((it) => ({ id: newId(), emoji: it.emoji, title: it.title, minutes: it.minutes, spentSec: 0 }));
function loadRoutine(state, routineId, listId, mode = "replace") {
  const r = state.routines.find((x) => x.id === routineId);
  if (!r || !getList(state, listId)) return state;
  return produce(state, (s) => {
    const list2 = getList(s, listId);
    if (mode === "append") list2.tasks = list2.tasks.concat(freshTasks(r));
    else if (mode === "top") list2.tasks.splice(list2.active ? 1 : 0, 0, ...freshTasks(r));
    else {
      list2.tasks = freshTasks(r);
      list2.active = null;
      list2.alertedTaskId = null;
    }
  });
}
function launchRoutine(state, routineId, now, { start = true, finishByMs } = {}) {
  const r = state.routines.find((x) => x.id === routineId);
  if (!r) return state;
  return produce(state, (s) => {
    const list2 = newList(newId(), r.name);
    list2.tasks = freshTasks(r);
    if (start && list2.tasks.length) list2.active = { taskId: list2.tasks[0].id, startedAtMs: now };
    if (finishByMs === void 0 && r.timing && r.timing.mode === "end") {
      const end = timeOfDayToMs(now, r.timing.time);
      if (end !== null && end > now) list2.finishByMs = end;
    } else if (isFiniteNumber(finishByMs) && finishByMs > now) list2.finishByMs = finishByMs;
    s.lists.push(list2);
    s.currentListId = list2.id;
  });
}
function routineWindow(routine) {
  if (!routine || !routine.timing) return null;
  const totalMin = routine.items.reduce((a, it) => a + Math.round(it.minutes), 0);
  const [h, m] = routine.timing.time.split(":").map(Number);
  const base = h * 60 + m;
  const fmt = (x) => {
    const v = (x % 1440 + 1440) % 1440;
    return `${pad2(Math.floor(v / 60))}:${pad2(v % 60)}`;
  };
  return routine.timing.mode === "start" ? { start: fmt(base), end: fmt(base + totalMin), totalMin } : { start: fmt(base - totalMin), end: fmt(base), totalMin };
}

// src/domain/alerts.ts
function advanceTimeUp(state, now) {
  const completed = [];
  if (!state.settings.autoAdvance) return { state, completed };
  let s = state;
  for (const { id } of state.lists) {
    for (let guard = 0; guard < 1e3; guard++) {
      const list2 = getList(s, id);
      if (!list2 || !isListRunning(list2)) break;
      const taskId = list2.active.taskId;
      if (effectiveRemainingSec(s, taskId, now) > 0) break;
      const slot = slotOf(s, taskId, now);
      const timeUpAt = Math.round(now + Math.min(0, slot ? slot.adjustedSec : 0) * 1e3);
      s = completeTask(s, id, Math.max(list2.active.startedAtMs, timeUpAt), taskId, true);
      completed.push({ listId: id, taskId });
    }
  }
  return { state: s, completed };
}
function checkTimeUp(state, now) {
  const fired = [];
  for (const l of state.lists) {
    if (!isListRunning(l)) continue;
    const id = l.active.taskId;
    if (l.alertedTaskId !== id && effectiveRemainingSec(state, id, now) <= 0) fired.push({ listId: l.id, taskId: id });
  }
  if (!fired.length) return { state, fired };
  const next = produce(state, (s) => {
    for (const f of fired) getList(s, f.listId).alertedTaskId = f.taskId;
  });
  return { state: next, fired };
}
function headBudget(state, l, now) {
  const head = l.tasks.find((x) => x.id === l.active?.taskId);
  if (!head) return null;
  const slot = plan(state, l.id, now).tasks.find((y) => y.taskId === head.id);
  return slot ? { head, rem: slot.adjustedSec, budget: slot.budgetSec } : { head, rem: remainingSec(state, head.id, now), budget: plannedSec(head) };
}
function inWarnZone(state, taskId, now) {
  const pct = state.settings.warnPercent || 0;
  const loc = locateTask(state, taskId);
  if (!pct || !loc || !loc.list.active || loc.list.active.taskId !== taskId) return false;
  const w = headBudget(state, loc.list, now);
  return !!w && w.rem > 0 && w.rem <= w.budget * pct / 100;
}
function warnDue(state, now) {
  const out = [];
  if (!(state.settings.warnPercent > 0)) return out;
  for (const l of state.lists) {
    if (!isListRunning(l) || !inWarnZone(state, l.active.taskId, now)) continue;
    const w = headBudget(state, l, now);
    out.push({ listId: l.id, taskId: w.head.id, key: `${l.id}|${w.head.id}|${Math.round(w.budget)}` });
  }
  return out;
}
function upcomingAlarms(state, now, { deviceId = null, onlyMine = false } = {}) {
  const out = [];
  const pct = state.settings.warnPercent || 0;
  for (const l of state.lists) {
    if (!isListRunning(l)) continue;
    if (onlyMine && l.active.startedBy !== deviceId) continue;
    const head = l.tasks.find((x) => x.id === l.active.taskId);
    let chain;
    const p = plan(state, l.id, now).tasks;
    if (hasDeadlines(l)) {
      chain = (state.settings.autoAdvance ? p : p.filter((x) => x.taskId === head.id)).map((x) => ({
        t: l.tasks.find((y) => y.id === x.taskId),
        end: x.taskId === head.id ? Math.round((now + x.adjustedSec * 1e3) / 1e3) * 1e3 : Math.round(x.endAtMs / 1e3) * 1e3,
        budget: x.budgetSec
      }));
    } else {
      let cursor = l.active.startedAtMs + (plannedSec(head) - head.spentSec) * 1e3;
      chain = [{ t: head, end: cursor, budget: plannedSec(head) }];
      if (state.settings.autoAdvance) {
        cursor = Math.max(cursor, now);
        for (const t of l.tasks) {
          if (t.id === head.id) continue;
          cursor += Math.max(0, plannedSec(t) - t.spentSec) * 1e3;
          chain.push({ t, end: cursor, budget: plannedSec(t) });
        }
      }
    }
    for (const { t, end, budget } of chain) {
      const base = { listId: l.id, listName: l.name, taskId: t.id, title: t.title, emoji: t.emoji };
      if (pct > 0) {
        const at2 = Math.round(end - budget * pct / 100 * 1e3);
        if (at2 > now) out.push({ ...base, kind: "warn", id: hashId(l.id + "|" + t.id + "|warn"), atMs: at2, leftMin: Math.round(budget * pct / 100 / 60) });
      }
      if (end > now) out.push({ ...base, kind: "end", id: hashId(l.id + "|" + t.id), atMs: end });
    }
  }
  return out;
}
function ongoingInfo(state, now) {
  const items = runningTimers(state, now).map(({ list: list3, task: task2, remaining }) => ({ list: list3, task: task2, end: exactEnd(list3, task2, now, remaining) }));
  if (!items.length) return null;
  items.sort((a, b) => a.end - b.end);
  const { list: list2, task, end } = items[0];
  const more = items.length - 1;
  return {
    listId: list2.id,
    title: `${task.emoji} ${task.title}`,
    text: list2.name + (more ? ` \xB7 +${more} autre${more > 1 ? "s" : ""} liste${more > 1 ? "s" : ""}` : ""),
    endAtMs: end
  };
}
function exactEnd(list2, task, now, remaining) {
  if (!hasDeadlines(list2)) return list2.active.startedAtMs + (plannedSec(task) - task.spentSec) * 1e3;
  return Math.round((now + remaining * 1e3) / 1e3) * 1e3;
}
function tabTitle(state, now) {
  const running = runningTimers(state, now);
  if (!running.length) return activeLists(state).length ? "\u23F8 Sablier" : "Sablier";
  const [first] = running;
  return `${fmtTimer(first.remaining)} \xB7 ${first.task.title}${running.length > 1 ? ` (+${running.length - 1})` : ""}`;
}

// src/domain/normalize.ts
var isObject = (v) => !!v && typeof v === "object";
function copyOptionalFields(t, raw) {
  if (typeof raw.notes === "string" && raw.notes.trim()) t.notes = raw.notes.trim().slice(0, NOTES_MAX);
  const planned = normalizeHHMM(raw.plannedStart);
  if (planned) t.plannedStart = planned;
  if (planned && isFiniteNumber(raw.plannedStartMs)) t.plannedStartMs = raw.plannedStartMs;
  const src = raw.source;
  if (isObject(src) && SOURCE_KINDS.includes(src.kind)) {
    t.source = { kind: src.kind };
    if (src.ref !== void 0 && src.ref !== null && String(src.ref).trim()) t.source.ref = String(src.ref).trim().slice(0, 200);
  }
  if (raw.createdBy === "claude" || raw.createdBy === "florine") t.createdBy = raw.createdBy;
  if (isFiniteNumber(raw.lockedBudgetSec)) t.lockedBudgetSec = raw.lockedBudgetSec;
  else if (raw.fixed === true) t.lockedBudgetSec = Math.round(t.minutes * 60);
}
function normalizeTasks(arr, seen, extra) {
  const out = [];
  for (const raw of Array.isArray(arr) ? arr : []) {
    if (!isObject(raw)) continue;
    const title = String(raw.title ?? "").trim();
    if (!title) continue;
    let id = typeof raw.id === "string" && raw.id ? raw.id : newId();
    if (seen) {
      while (seen.has(id)) id = newId();
      seen.add(id);
    }
    const spent = Number(raw.spentSec);
    const t = {
      id,
      emoji: migrateEmoji(String(raw.emoji ?? "").trim(), title) || suggestEmoji(title),
      title,
      minutes: toStoredMinutes(raw.minutes) ?? DEFAULT_SETTINGS.defaultMinutes,
      spentSec: Number.isFinite(spent) && spent > 0 ? Math.round(spent * 1e3) / 1e3 : 0
    };
    if (isFiniteNumber(raw.finishByMs)) t.finishByMs = raw.finishByMs;
    copyOptionalFields(t, raw);
    if (extra) extra(t, raw);
    out.push(t);
  }
  return out;
}
function normalizeActive(list2, raw) {
  if (!isObject(raw) || !list2.tasks.some((t) => t.id === raw.taskId)) return;
  const active = { taskId: raw.taskId, startedAtMs: isFiniteNumber(raw.startedAtMs) ? raw.startedAtMs : null };
  if (typeof raw.startedBy === "string" && raw.startedBy) active.startedBy = raw.startedBy;
  list2.active = active;
  pinActiveFirst(list2);
}
function normalizeList(raw, index, seenLists, seenTasks) {
  let id = typeof raw.id === "string" && raw.id ? raw.id : newId();
  while (seenLists.has(id)) id = newId();
  seenLists.add(id);
  const list2 = newList(id, String(raw.name ?? "").trim() || `Liste ${index + 1}`);
  list2.tasks = normalizeTasks(raw.tasks, seenTasks);
  normalizeActive(list2, raw.active);
  list2.alertedTaskId = typeof raw.alertedTaskId === "string" ? raw.alertedTaskId : null;
  if (isFiniteNumber(raw.finishByMs)) list2.finishByMs = raw.finishByMs;
  if (isIsoDate(raw.date)) list2.date = raw.date;
  const time = isObject(raw.schedule) ? normalizeHHMM(raw.schedule.time) : null;
  if (time && ["start_at", "end_at"].includes(raw.schedule.mode)) list2.schedule = { mode: raw.schedule.mode, time };
  if (raw.writtenBy === "claude" || raw.writtenBy === "florine") list2.writtenBy = raw.writtenBy;
  if (isFiniteNumber(raw.updatedAtMs)) list2.updatedAtMs = raw.updatedAtMs;
  return list2;
}
function legacySingleList(raw, seenTasks) {
  const list2 = newList(MAIN_LIST_ID, MAIN_LIST_NAME);
  list2.tasks = normalizeTasks(raw.tasks, seenTasks);
  if (raw.active) normalizeActive(list2, raw.active);
  else if (isObject(raw.focus)) {
    const f = raw.focus;
    const t = list2.tasks.find((x) => x.id === f.taskId);
    if (t) {
      const spent = Number(f.totalSec) - Number(f.remainingSec);
      if (Number.isFinite(spent) && spent > 0) t.spentSec = Math.floor(spent);
      list2.active = { taskId: t.id, startedAtMs: null };
      pinActiveFirst(list2);
    }
  }
  list2.alertedTaskId = typeof raw.alertedTaskId === "string" ? raw.alertedTaskId : null;
  return list2;
}
var routineItems = (arr) => normalizeTasks(arr, /* @__PURE__ */ new Set()).map(({ title, emoji, minutes }) => ({ title, emoji, minutes }));
function normalizeState(raw) {
  if (!isObject(raw)) return createState();
  const s = createState();
  const seenTasks = /* @__PURE__ */ new Set();
  const seenLists = /* @__PURE__ */ new Set();
  if (Array.isArray(raw.lists)) {
    s.lists = raw.lists.filter(isObject).map((l, i) => normalizeList(l, i, seenLists, seenTasks));
    if (!s.lists.length) s.lists = [newList(MAIN_LIST_ID, MAIN_LIST_NAME)];
  } else {
    s.lists = [legacySingleList(raw, seenTasks)];
  }
  const firstList = s.lists[0];
  s.currentListId = s.lists.some((l) => l.id === raw.currentListId) ? raw.currentListId : firstList.id;
  s.later = normalizeTasks(raw.later ?? raw.notNow, seenTasks);
  s.done = normalizeTasks(raw.done, seenTasks, (t, r) => {
    t.completedAtMs = isFiniteNumber(r.completedAtMs) ? r.completedAtMs : 0;
    t.listId = typeof r.listId === "string" ? r.listId : firstList.id;
    t.listName = typeof r.listName === "string" && r.listName ? r.listName : firstList.name;
    if (isIsoDate(r.date)) t.date = r.date;
  });
  s.trash = normalizeTasks(raw.trash, null, (t, r) => {
    t.deletedAtMs = isFiniteNumber(r.deletedAtMs) ? r.deletedAtMs : 0;
    t.how = ["delete", "later", "list"].includes(r.how) ? r.how : "delete";
    if (typeof r.listId === "string") t.listId = r.listId;
    if (typeof r.listName === "string") t.listName = r.listName;
    if (isIsoDate(r.date)) t.date = r.date;
  });
  s.requests = (Array.isArray(raw.requests) ? raw.requests : []).filter((x) => x && typeof x.id === "string" && isFiniteNumber(x.atMs)).slice(0, REQUESTS_MAX).map((x) => ({ id: x.id.slice(0, 100), atMs: x.atMs, result: typeof x.result === "string" ? x.result.slice(0, 4e3) : "" }));
  const rawRoutines = raw.routines ?? raw.presets;
  s.routines = (Array.isArray(rawRoutines) ? rawRoutines : []).filter(isObject).map((r) => {
    const out = { id: typeof r.id === "string" && r.id ? r.id : newId(), name: String(r.name ?? "").trim() || "Routine", items: routineItems(r.items) };
    const timing = cleanTiming(r.timing);
    if (timing) out.timing = timing;
    return out;
  }).filter((r) => r.items.length > 0);
  s.settings = normalizeSettings(raw.settings);
  s.updatedAtMs = isFiniteNumber(raw.updatedAtMs) ? raw.updatedAtMs : 0;
  s.history = Array.isArray(raw.history) ? raw.history.filter((x) => typeof x === "string").slice(0, HISTORY_MAX) : [];
  s.writer = typeof raw.writer === "string" ? raw.writer : null;
  return s;
}
function importData(text) {
  let raw;
  try {
    raw = JSON.parse(String(text ?? ""));
  } catch {
    return null;
  }
  if (!isObject(raw) || Array.isArray(raw)) return null;
  if (!Array.isArray(raw.lists) && !Array.isArray(raw.tasks)) return null;
  return normalizeState(raw);
}

// src/domain/sync.ts
function nextStamp(prevMs, now) {
  return Math.max(Math.round(Number(now) || 0), (Number(prevMs) || 0) + 1);
}
var versionId = (v) => `${v.updatedAtMs}:${v.writer ?? ""}`;
var versionTime = (id) => Number(id.slice(0, id.indexOf(":"))) || 0;
var historyAfter = (prev) => prev && prev.updatedAtMs > 0 ? [versionId(prev), ...(prev.history || []).filter((id) => id !== versionId(prev))].slice(0, HISTORY_MAX) : prev?.history || [];
var descendsFrom = (state, ancestor) => !!ancestor && (sameVersion(state, ancestor) || ancestor.updatedAtMs > 0 && (state.history || []).includes(versionId(ancestor)));
function stamp(state, now, writer) {
  return { ...state, updatedAtMs: nextStamp(state.updatedAtMs, now), writer: writer ?? null, history: historyAfter(state) };
}
var listContent = (l) => JSON.stringify([l.name, l.date, l.schedule, l.finishByMs, l.tasks.map((t) => [t.id, t.title, t.minutes, t.emoji, t.notes, t.plannedStart, t.finishByMs])]);
function stampLists(prev, next, now) {
  if (!prev || !next || prev === next) return next;
  let changed = false;
  const lists = next.lists.map((l) => {
    const p = prev.lists.find((x) => x.id === l.id);
    if (p && listContent(p) === listContent(l)) return l;
    changed = true;
    return { ...l, updatedAtMs: now };
  });
  return changed ? { ...next, lists } : next;
}
function commitStamp(prev, next, now, writer) {
  const t = nextStamp(Math.max(Number(prev && prev.updatedAtMs) || 0, Number(next.updatedAtMs) || 0), now);
  return { ...stampLists(prev, next, t), updatedAtMs: t, writer: writer ?? null, history: historyAfter(prev ?? next) };
}
var sameVersion = (a, b) => !!a && !!b && a.updatedAtMs === b.updatedAtMs && (a.writer || null) === (b.writer || null);
var ignore = () => {
};
function mergeFields(local, remote, base, clash, skip = []) {
  const out = {};
  const l = local, r = remote, b = base;
  for (const k of /* @__PURE__ */ new Set([...Object.keys(r), ...Object.keys(l)])) {
    const lv = l[k], rv = r[k], bv = b ? b[k] : void 0;
    let v;
    if (skip.includes(k) || sameData(lv, bv)) v = rv;
    else if (sameData(rv, bv)) v = lv;
    else {
      v = rv;
      if (!sameData(lv, rv)) clash();
    }
    if (v !== void 0) out[k] = v;
  }
  return out;
}
function mergeItems(lItems, rItems, bItems, known, clash) {
  const bI = new Map((bItems || []).map((x) => [x.id, x]));
  const lI = new Map(lItems.map((x) => [x.id, x]));
  const rI = new Map(rItems.map((x) => [x.id, x]));
  const kept = /* @__PURE__ */ new Map();
  for (const x of rItems) {
    const bx = bI.get(x.id), lx = lI.get(x.id);
    if (bx && !lx) continue;
    kept.set(x.id, lx ? mergeFields(lx, x, bx, clash) : x);
  }
  for (const x of lItems) {
    if (rI.has(x.id)) continue;
    if (bI.has(x.id) || known.has(x.id)) {
      if (bI.has(x.id) && !sameData(x, bI.get(x.id))) clash();
      continue;
    }
    kept.set(x.id, x);
  }
  const common = (arr) => arr.map((x) => x.id).filter((id) => bI.has(id) && lI.has(id) && rI.has(id));
  const lMoved = !sameData(common(lItems), common(bItems || []));
  const rMoved = !sameData(common(rItems), common(bItems || []));
  const [first, second] = lMoved && !rMoved ? [lItems, rItems] : [rItems, lItems];
  const seq = first.map((x) => x.id).filter((id) => kept.has(id));
  const ids = second.map((x) => x.id);
  ids.forEach((id, i) => {
    if (!kept.has(id) || seq.includes(id)) return;
    let at2 = -1;
    for (let j = i + 1; j < ids.length && at2 < 0; j++) {
      const k = seq.indexOf(ids[j]);
      if (k >= 0) at2 = k;
    }
    seq.splice(at2 < 0 ? seq.length : at2, 0, id);
  });
  return seq.map((id) => kept.get(id));
}
function unionBy(a, b, key, time, max) {
  const seen = /* @__PURE__ */ new Set(), out = [];
  for (const x of [...a, ...b]) {
    const k = key(x);
    if (seen.has(k)) continue;
    seen.add(k);
    out.push(x);
  }
  out.sort((x, y) => (time(y) || 0) - (time(x) || 0));
  return max ? out.slice(0, max) : out;
}
function removedTasks(base, side) {
  const present = /* @__PURE__ */ new Set([...side.lists.flatMap((l) => l.tasks.map((t) => t.id)), ...side.later.map((t) => t.id)]);
  const sideLists = new Set(side.lists.map((l) => l.id));
  const out = [];
  if (base) {
    for (const l of base.lists) if (sideLists.has(l.id)) {
      for (const t of l.tasks) if (!present.has(t.id)) out.push(t.id);
    }
    for (const t of base.later) if (!present.has(t.id)) out.push(t.id);
  }
  const ended = (s) => new Set(s ? [...s.done.map((t) => t.id), ...s.trash.filter((t) => t.how === "delete").map((t) => t.id)] : []);
  const before = ended(base);
  for (const id of ended(side)) if (!before.has(id) && !present.has(id)) out.push(id);
  return out;
}
var withoutVersion = (s) => ({ ...s, updatedAtMs: 0, writer: null, history: [] });
function mergeStates(local, remote, base, now, writer) {
  const B = base || null;
  const bLists = new Map((B ? B.lists : []).map((l) => [l.id, l]));
  const lLists = new Map(local.lists.map((l) => [l.id, l]));
  const rIds = new Set(remote.lists.map((l) => l.id));
  const known = /* @__PURE__ */ new Set();
  for (const l of remote.lists) for (const t2 of l.tasks) known.add(t2.id);
  for (const t2 of [...remote.later, ...remote.done, ...remote.trash || []]) known.add(t2.id);
  if (B) for (const l of B.lists) for (const t2 of l.tasks) known.add(t2.id);
  if (B) for (const t2 of B.later) known.add(t2.id);
  const conflicts = [];
  const lists = [];
  for (const r of remote.lists) {
    const l = lLists.get(r.id), b = bLists.get(r.id);
    const rChanged = !b || !sameData(r, b);
    if (!l) {
      if (!b || rChanged) lists.push(r);
      continue;
    }
    const lChanged = !b || !sameData(l, b);
    if (!lChanged || sameData(l, r)) {
      lists.push(r);
      continue;
    }
    if (!rChanged) {
      lists.push(l);
      continue;
    }
    let clashed = false;
    const clash = b ? () => {
      clashed = true;
    } : ignore;
    const { tasks: lt, ...lf } = l, { tasks: rt, ...rf } = r, { tasks: bt, ...bf } = b || { tasks: [] };
    const merged2 = { ...mergeFields(lf, rf, b ? bf : void 0, clash, ["updatedAtMs"]), tasks: mergeItems(lt, rt, bt, known, clash) };
    if (merged2.active && !merged2.tasks.some((t2) => t2.id === merged2.active.taskId)) merged2.active = null;
    lists.push(merged2);
    if (clashed) conflicts.push(r.name);
  }
  local.lists.forEach((l, i) => {
    if (rIds.has(l.id)) return;
    const b = bLists.get(l.id);
    if (b && sameData(l, b)) return;
    const before = local.lists.slice(0, i).reverse().find((x) => lists.some((y) => y.id === x.id));
    const at2 = before ? lists.findIndex((y) => y.id === before.id) + 1 : 0;
    lists.splice(at2, 0, l);
  });
  if (!lists.length) lists.push(remote.lists[0] || local.lists[0]);
  const removed = /* @__PURE__ */ new Set([...removedTasks(B, local), ...removedTasks(B, remote)]);
  if (removed.size) {
    for (let i = 0; i < lists.length; i++) {
      const l = lists[i];
      if (!l.tasks.some((t2) => removed.has(t2.id))) continue;
      const tasks2 = l.tasks.filter((t2) => !removed.has(t2.id));
      lists[i] = { ...l, tasks: tasks2, active: l.active && tasks2.some((t2) => t2.id === l.active.taskId) ? l.active : null };
    }
  }
  const inLists = new Set(lists.flatMap((l) => l.tasks.map((t2) => t2.id)));
  const done = unionBy(remote.done, local.done, (t2) => t2.id, (t2) => t2.completedAtMs).filter((t2) => !inLists.has(t2.id));
  const doneIds = new Set(done.map((t2) => t2.id));
  const later = mergeItems(local.later, remote.later, B ? B.later : null, known, ignore).filter((t2) => !inLists.has(t2.id) && !doneIds.has(t2.id) && !removed.has(t2.id));
  const routineIds = new Set([...remote.routines, ...B ? B.routines : []].map((x) => x.id));
  const routines = mergeItems(local.routines, remote.routines, B ? B.routines : null, routineIds, ignore);
  const settings = mergeFields(local.settings, remote.settings, B ? B.settings : void 0, ignore);
  const trash = unionBy(remote.trash || [], local.trash || [], (t2) => t2.id + "@" + t2.deletedAtMs, (t2) => t2.deletedAtMs, TRASH_MAX);
  const requests = unionBy(remote.requests || [], local.requests || [], (x) => x.id, (x) => x.atMs, REQUESTS_MAX);
  const merged = { ...remote, lists, later, done, trash, requests, routines, settings };
  const exists = (id) => lists.some((l) => l.id === id);
  const switchedHere = !B || local.currentListId !== B.currentListId;
  merged.currentListId = switchedHere && exists(local.currentListId) ? local.currentListId : exists(remote.currentListId) ? remote.currentListId : exists(local.currentListId) ? local.currentListId : lists[0].id;
  const compacted = compactHistory(merged, now);
  if (compacted !== merged) Object.assign(merged, { done: compacted.done, trash: compacted.trash });
  if (sameData(withoutVersion(normalizeState(merged)), withoutVersion(normalizeState(remote)))) return { state: remote, conflicts };
  const t = nextStamp(Math.max(Number(local.updatedAtMs) || 0, Number(remote.updatedAtMs) || 0), now);
  const ids = [...historyAfter(local), ...historyAfter(remote)];
  const history = [...new Set(ids)].sort((a, b) => versionTime(b) - versionTime(a)).slice(0, HISTORY_MAX);
  return { state: normalizeState(stampLists(remote, { ...merged, updatedAtMs: t, writer: writer ?? null, history }, t)), conflicts };
}
function carryLocalFlags(local, remote) {
  if (!local || !remote) return remote;
  let changed = false;
  const lists = remote.lists.map((rl) => {
    const ll = local.lists.find((x) => x.id === rl.id);
    if (ll && rl.active && ll.alertedTaskId === rl.active.taskId && rl.alertedTaskId !== ll.alertedTaskId) {
      changed = true;
      return { ...rl, alertedTaskId: ll.alertedTaskId };
    }
    return rl;
  });
  return changed ? { ...remote, lists } : remote;
}

// src/domain/palette.ts
var toLinear = (c) => c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
var toGamma = (c) => c <= 31308e-7 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055;
var linearRgb = (hex) => {
  const n = parseInt(String(hex).replace("#", ""), 16);
  return [n >> 16 & 255, n >> 8 & 255, n & 255].map((x) => toLinear(x / 255));
};
function hexToOklch(hex) {
  const [r, g, b] = linearRgb(hex);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const L2 = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  return { L: L2, C: Math.hypot(A, B), H: (Math.atan2(B, A) * 180 / Math.PI + 360) % 360 };
}
function oklchToLinear(L2, C, H) {
  const h = H * Math.PI / 180, A = C * Math.cos(h), B = C * Math.sin(h);
  const l = (L2 + 0.3963377774 * A + 0.2158037573 * B) ** 3;
  const m = (L2 - 0.1055613458 * A - 0.0638541728 * B) ** 3;
  const s = (L2 - 0.0894841775 * A - 1.291485548 * B) ** 3;
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s
  ];
}
var inGamut = (rgb) => rgb.every((c) => c >= -1e-4 && c <= 1 + 1e-4);
function oklchToHex(L2, C, H) {
  let rgb = oklchToLinear(L2, C, H);
  if (!inGamut(rgb)) {
    let lo = 0, hi = C;
    for (let i = 0; i < 22; i++) {
      const mid = (lo + hi) / 2;
      if (inGamut(oklchToLinear(L2, mid, H))) lo = mid;
      else hi = mid;
    }
    rgb = oklchToLinear(L2, lo, H);
  }
  return "#" + rgb.map((c) => Math.round(Math.min(1, Math.max(0, toGamma(Math.min(1, Math.max(0, c))))) * 255).toString(16).padStart(2, "0")).join("");
}
function luminance(hex) {
  const [r, g, b] = linearRgb(hex);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
var contrastRatio = (a, b) => {
  const x = luminance(a), y = luminance(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
};
var REF_LIGHT = 0.72;
var REF_DARK = 0.065;
var AA = 4.6;
var REF_LIGHT_VIVID = 0.5;
function readable(L2, C, H, dark, refLight = REF_LIGHT) {
  for (let i = 0; i < 60; i++) {
    const hex = oklchToHex(L2, C, H), y = luminance(hex);
    if (dark ? (y + 0.05) / (REF_DARK + 0.05) >= AA : (refLight + 0.05) / (y + 0.05) >= AA) return hex;
    L2 = Math.min(0.99, Math.max(0.05, L2 + (dark ? 0.01 : -0.01)));
  }
  return oklchToHex(L2, C, H);
}
function hslHue(hex) {
  const n = parseInt(hex.slice(1), 16), r = (n >> 16 & 255) / 255, g = (n >> 8 & 255) / 255, b = (n & 255) / 255;
  const mx = Math.max(r, g, b), d = mx - Math.min(r, g, b);
  if (!d) return 0;
  const h = mx === r ? (g - b) / d % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return Math.round((h * 60 + 360) % 360);
}
function retroColors(base, dark, vivid = false) {
  const H = base.H;
  if (vivid) {
    const c2 = base.C < 0.04 ? 0.012 : base.C * (dark ? 0.5 : 0.45);
    const t2 = (L2, k = 1) => oklchToHex(L2, c2 * k, H);
    return dark ? { rPaper: t2(0.29), rPrimary: t2(0.23), rActive: t2(0.17), rDesk: t2(0.17), rFrame: t2(0.4), rOutline: t2(0.62), rShadow: t2(0.08), rRule: t2(0.36), rInk: t2(0.96, 0.3), rMuted: t2(0.84, 0.5) } : { rPaper: t2(0.965), rPrimary: t2(0.8), rActive: t2(0.72), rDesk: t2(0.7), rFrame: t2(0.7), rOutline: t2(0.24), rShadow: t2(0.38), rRule: t2(0.74), rInk: t2(0.2, 0.6), rMuted: t2(0.32, 0.7) };
  }
  const c = base.C < 0.04 ? 0.01 : base.C * (dark ? 0.22 : 0.32);
  const t = (L2, k = 1) => oklchToHex(L2, c * k, H);
  return dark ? { rPaper: t(0.2), rPrimary: t(0.16), rActive: t(0.12), rDesk: t(0.12), rFrame: t(0.34), rOutline: t(0.58), rShadow: t(0.08), rRule: t(0.3), rInk: t(0.95, 0.3), rMuted: t(0.8, 0.5) } : { rPaper: t(0.985), rPrimary: t(0.93), rActive: t(0.86), rDesk: t(0.8), rFrame: t(0.8), rOutline: t(0.24), rShadow: t(0.4), rRule: t(0.86), rInk: t(0.22, 0.5), rMuted: t(0.34, 0.6) };
}
var ROTATIONS = { analogous: [330, 30], split: [150, 210], triadic: [120, 240] };
function palette(accent, harmony = "single", dark = false, tint = "soft") {
  const hex = ACCENT_HEX[accent] || ACCENT_HEX[ACCENT_ALIASES[accent]] || ACCENT_HEX.green;
  const base = hexToOklch(hex);
  const H = base.H, gray = base.C < 0.04, vivid = tint === "vivid";
  const C0 = gray ? 0.012 : 0.135, Cs = gray ? 8e-3 : 0.05, Cp = gray ? 0.02 : dark ? 0.13 : 0.17, Ct = gray ? 4e-3 : 0.028;
  const kind = String(harmony || "single").replace("-flip", ""), flip = /-flip$/.test(harmony || "");
  let extra = [[0, 1, 0], [0, 1, 0]];
  if (ROTATIONS[kind]) extra = [[ROTATIONS[kind][0], 1, 0], [ROTATIONS[kind][1], 1, 0]];
  if (kind === "mono") extra = [[0, 0.75, dark ? 0.08 : -0.1], [0, 0.4, dark ? -0.03 : 0.02]];
  if (flip) extra = [extra[1], extra[0]];
  const tone = ([dh, kc, dl]) => {
    const h = (H + dh) % 360;
    const yellowish = h > 75 && h < 135;
    return {
      fg: readable((dark ? 0.8 : 0.52) + dl, C0 * kc, h, dark, vivid ? REF_LIGHT_VIVID : REF_LIGHT),
      soft: oklchToHex(dark ? 0.31 : 0.925, Cs * Math.max(kc, 0.6), h),
      pop: oklchToHex((dark ? 0.66 : 0.76) + (yellowish ? dark ? 0.08 : 0.1 : 0), Cp * kc, h)
    };
  };
  const a1 = tone([0, 1, 0]), a2 = tone(extra[0]), a3 = tone(extra[1]);
  const t = (L2, k = 1) => oklchToHex(L2, Ct * k, H);
  return {
    accent: a1.fg,
    soft: a1.soft,
    pop: a1.pop,
    ink: dark ? "#101114" : "#ffffff",
    accent2: a2.fg,
    soft2: a2.soft,
    pop2: a2.pop,
    accent3: a3.fg,
    soft3: a3.soft,
    pop3: a3.pop,
    // teintes neutres (papier, faces, traits) penchées vers l'accent
    paper: dark ? t(0.17) : t(0.945, 1.1),
    paper2: dark ? t(0.14) : t(0.9, 1.3),
    face: dark ? t(0.225) : t(0.99, 0.4),
    face2: dark ? t(0.27) : t(0.94, 0.9),
    face3: dark ? t(0.33) : t(0.875, 1.2),
    line: dark ? t(0.07, 0.6) : t(0.27, 0.9),
    rule: dark ? t(0.38) : t(0.8, 1.1),
    inkT: dark ? t(0.94, 0.4) : t(0.22, 0.8),
    mutedT: dark ? t(0.8, 0.5) : t(0.38, 0.8),
    hue: hslHue(a1.fg),
    ...retroColors(base, dark, vivid)
  };
}

// tests/domain/helpers.ts
var T0 = Date.UTC(2026, 10, 17, 8, 0, 0);
var sec = (s) => s * 1e3;
var min = (m) => m * 6e4;
var L = (s) => s.currentListId;
var list = (s, id) => s.lists.find((l) => l.id === (id ?? s.currentListId));
var tasks = (s, id) => list(s, id).tasks;
var titles = (arr) => arr.map((t) => t.title);
var tid = (s, i, id) => tasks(s, id)[i].id;
function withTasks(...defs) {
  let s = createState();
  for (const d of defs) s = addTask(s, L(s), typeof d === "string" ? { title: d } : d);
  return s;
}
function twoLists() {
  let s = withTasks({ title: "A", minutes: 10 }, { title: "B", minutes: 10 });
  const l1 = L(s);
  s = createList(s, "Cuisine");
  const l2 = L(s);
  s = addTask(s, l2, { title: "Cuire", minutes: 5 });
  return { s, l1, l2 };
}
var at = (h, m) => new Date(2026, 10, 19, h, m, 0).getTime();
var NOW = at(14, 0);
var mins = (p) => p.tasks.map((x) => Math.round(x.adjustedSec / 60));
var rdvState = (rdvAfterMin, durations = [30, 30, 20]) => {
  const s = withTasks(...durations.map((m, i) => ({ title: "T" + (i + 1), minutes: m })));
  return {
    ...s,
    lists: s.lists.map((l, k) => k === 0 ? { ...l, tasks: l.tasks.map((t, i) => i === 2 ? { ...t, plannedStart: "10:00", plannedStartMs: T0 + min(rdvAfterMin) } : t) } : l)
  };
};
var titlesIn = (s, name) => (s.lists.find((l) => l.name === name) || { tasks: [] }).tasks.map((t) => t.title);
var byName = (s, name) => s.lists.find((l) => l.name === name);
function synced() {
  let s = withTasks({ title: "A", minutes: 10 }, { title: "B", minutes: 10 });
  s = createList(s, "Cuisine");
  s = addTask(s, s.currentListId, { title: "Cuire", minutes: 20 });
  s = setCurrentList(s, s.lists[0].id);
  return commitStamp(createState(), s, T0, "pc");
}
var edit = (prev, next, t, who) => commitStamp(prev, next, t, who);

// tests/domain/lists.test.ts
spec("L1", "\xE9tat neuf : une liste \xAB Ma liste \xBB courante", () => {
  const s = createState();
  expect(s.lists).toHaveLength(1);
  expect(s.lists[0].name).toBe("Ma liste");
  expect(s.currentListId).toBe(s.lists[0].id);
});
spec("L1", "cr\xE9er une liste l'ajoute et l'ouvre ; nom par d\xE9faut num\xE9rot\xE9", () => {
  let s = createList(createState(), "  Boulot ");
  expect(s.lists.map((l) => l.name)).toEqual(["Ma liste", "Boulot"]);
  expect(L(s)).toBe(s.lists[1].id);
  s = createList(s, "");
  expect(s.lists[2].name).toBe("Liste 3");
});
spec("L1", "renommer (nom vide refus\xE9)", () => {
  let s = createState();
  s = renameList(s, L(s), "Perso");
  expect(list(s).name).toBe("Perso");
  expect(renameList(s, L(s), "  ")).toBe(s);
});
spec("L1", "supprimer une liste ; jamais la derni\xE8re ; la courante passe \xE0 une voisine", () => {
  let { s, l1, l2 } = twoLists();
  expect(L(s)).toBe(l2);
  s = deleteList(s, l2, T0);
  expect(s.lists.map((l) => l.id)).toEqual([l1]);
  expect(L(s)).toBe(l1);
  expect(deleteList(s, l1, T0)).toBe(s);
});
spec("L2", "setCurrentList change la liste ouverte (id inconnu ignor\xE9)", () => {
  let { s, l1 } = twoLists();
  s = setCurrentList(s, l1);
  expect(L(s)).toBe(l1);
  expect(setCurrentList(s, "nope")).toBe(s);
});
spec("L3", "deux listes tournent en m\xEAme temps, ind\xE9pendamment", () => {
  let { s, l1, l2 } = twoLists();
  s = startTask(s, l1, null, T0);
  s = startTask(s, l2, null, T0 + min(1));
  expect(isRunning(s, l1)).toBe(true);
  expect(isRunning(s, l2)).toBe(true);
  expect(remainingSec(s, tid(s, 0, l1), T0 + min(3))).toBe(7 * 60);
  expect(remainingSec(s, tid(s, 0, l2), T0 + min(3))).toBe(3 * 60);
  s = pauseTask(s, l1, T0 + min(3));
  expect(isRunning(s, l1)).toBe(false);
  expect(isRunning(s, l2)).toBe(true);
});
spec("L4", "activeLists renvoie les listes ayant une t\xE2che en cours (m\xEAme en pause)", () => {
  let { s, l1, l2 } = twoLists();
  expect(activeLists(s)).toEqual([]);
  s = startTask(s, l2, null, T0);
  s = startTask(s, l1, null, T0);
  s = pauseTask(s, l1, T0 + 5);
  expect(activeLists(s).map((l) => l.id)).toEqual([l1, l2]);
});
spec("L5", "d\xE9placer une t\xE2che vers une autre liste (pause + temps conserv\xE9)", () => {
  let { s, l1, l2 } = twoLists();
  const a = tid(s, 0, l1);
  s = startTask(s, l1, a, T0);
  s = moveTaskToList(s, a, l2, T0 + sec(30));
  expect(titles(tasks(s, l1))).toEqual(["B"]);
  expect(titles(tasks(s, l2))).toEqual(["Cuire", "A"]);
  expect(tasks(s, l2)[1].spentSec).toBe(30);
  expect(list(s, l1).active).toBeNull();
  expect(moveTaskToList(s, tid(s, 0, l2), l2, T0)).toBe(s);
});

// tests/domain/tasks.test.ts
spec("A1", "ajoute en fin de liste, ids uniques, refuse un titre blanc", () => {
  let s = withTasks("Un", "Deux");
  expect(titles(tasks(s))).toEqual(["Un", "Deux"]);
  expect(tid(s, 0)).not.toBe(tid(s, 1));
  expect(addTask(s, L(s), { title: "   " })).toBe(s);
});
spec("A1", "n'ajoute que dans la liste vis\xE9e ; immutabilit\xE9", () => {
  const { s, l1, l2 } = twoLists();
  const s2 = addTask(s, l1, { title: "X" });
  expect(titles(tasks(s2, l1))).toEqual(["A", "B", "X"]);
  expect(titles(tasks(s2, l2))).toEqual(["Cuire"]);
  expect(titles(tasks(s, l1))).toEqual(["A", "B"]);
  expect(addTask(s, "nope", { title: "X" })).toBe(s);
});
spec("A2", "parseDuration reconna\xEEt les formats usuels", () => {
  expect(parseDuration("15")).toBe(15);
  expect(parseDuration("15m")).toBe(15);
  expect(parseDuration("15 min")).toBe(15);
  expect(parseDuration("1h")).toBe(60);
  expect(parseDuration("1h30")).toBe(90);
  expect(parseDuration("1h 30m")).toBe(90);
  expect(parseDuration("1,5h")).toBe(90);
  expect(parseDuration("90'")).toBe(90);
  expect(parseDuration("abc")).toBeNull();
});
spec("A2", "parseQuickAdd extrait la dur\xE9e finale", () => {
  expect(parseQuickAdd("Emails 15m")).toEqual({ title: "Emails", minutes: 15 });
  expect(parseQuickAdd("Rapport 1h 30m")).toEqual({ title: "Rapport", minutes: 90 });
  expect(parseQuickAdd("Lire 3 articles")).toEqual({ title: "Lire 3 articles", minutes: null });
  expect(parseQuickAdd("2026")).toEqual({ title: "2026", minutes: null });
});
spec("A2", "dur\xE9e de saisie, sinon dur\xE9e par d\xE9faut ; explicite prioritaire", () => {
  let s = addTask(createState(), "main", { title: "Emails 15m" });
  s = updateSettings(s, { defaultMinutes: 40 });
  s = addTask(s, "main", { title: "Autre" });
  s = addTask(s, "main", { title: "X", minutes: 10 });
  expect(tasks(s).map((t) => [t.title, t.minutes])).toEqual([["Emails", 15], ["Autre", 40], ["X", 10]]);
});
spec("A3", "dur\xE9e born\xE9e entre 1 et 600", () => {
  let s = withTasks({ title: "A", minutes: 0 }, { title: "B", minutes: 9999 }, { title: "C", minutes: "abc" });
  expect(tasks(s).map((t) => t.minutes)).toEqual([1, 600, 25]);
});
spec("A4", "suggestion d'emoji", () => {
  expect(suggestEmoji("R\xE9pondre aux emails")).toBe("\u{1F4E7}");
  expect(suggestEmoji("Appeler le m\xE9decin")).toBe("\u{1FA7A}");
  expect(suggestEmoji("Faire les courses")).toBe("\u{1F6D2}");
  expect(suggestEmoji("Faire le suivi")).toBe("\u{1F4CC}");
  expect(suggestEmoji("Revue UI")).toBe("\u{1F3A8}");
  expect(suggestEmoji("S\xE9ance de piano")).toBe("\u{1F3B9}");
});
spec("A4", "les emojis choisis dans les routines reviennent sur les t\xE2ches ajout\xE9es au m\xEAme titre", () => {
  let s = createRoutine(createState(), "Matin", [{ title: "Douche", emoji: "\u{1FAE7}", minutes: 10 }, { title: "Nettoyer la cage d'Alvin", emoji: "\u{1F430}", minutes: 20 }, { title: "Courses", minutes: 30 }]);
  expect(emojiFor(s, "  douche ")).toBe("\u{1FAE7}");
  expect(emojiFor(s, "Nettoyer la cage d\u2019Alvin (hebdo)")).toBe("\u{1F430}");
  expect(emojiFor(s, "R\xE9pondre aux emails")).toBe("\u{1F4E7}");
  s = addTask(s, "main", { title: "Douche 10m" });
  s = addTask(s, "main", { title: "Nettoyer la cage d'Alvin (hebdo)" });
  s = addTask(s, "main", { title: "Douche", emoji: "\u{1F6BF}" });
  expect(tasks(s).map((t) => t.emoji)).toEqual(["\u{1FAE7}", "\u{1F430}", "\u{1F6BF}"]);
  expect(DEFAULT_EMOJI).toBe("\u{1F4CC}");
});
spec("A5", "updateTask par id de t\xE2che, quelle que soit la liste", () => {
  let { s, l2 } = twoLists();
  s = updateTask(s, tid(s, 0, l2), { title: " Mijoter ", minutes: "12", emoji: "\u{1F372}" });
  expect(tasks(s, l2)[0]).toEqual({ ...tasks(s, l2)[0], title: "Mijoter", minutes: 12, emoji: "\u{1F372}" });
  s = updateTask(s, tid(s, 0, l2), { title: "", minutes: "x", emoji: " " });
  expect(tasks(s, l2)[0].title).toBe("Mijoter");
  expect(tasks(s, l2)[0].minutes).toBe(12);
  expect(tasks(s, l2)[0].emoji).toBe("\u{1F4CC}");
});
spec("A6", "moveTask et reorderTasks sans perte", () => {
  let s = withTasks("A", "B", "C");
  s = moveTask(s, tid(s, 2), -1);
  expect(titles(tasks(s))).toEqual(["A", "C", "B"]);
  s = moveTask(s, tid(s, 0), -1);
  expect(titles(tasks(s))).toEqual(["A", "C", "B"]);
  const [a, c, b] = tasks(s).map((t) => t.id);
  s = reorderTasks(s, L(s), [b, "inconnu", a]);
  expect(titles(tasks(s))).toEqual(["B", "A", "C"]);
  expect(tasks(s).map((t) => t.id)).toEqual([b, a, c]);
});
spec("A6", "la t\xE2che en cours reste \xE9pingl\xE9e en t\xEAte", () => {
  let s = withTasks("A", "B", "C");
  s = startTask(s, L(s), null, T0);
  const [a, b, c] = tasks(s).map((t) => t.id);
  expect(moveTask(s, b, -1)).toBe(s);
  s = reorderTasks(s, L(s), [c, b, a]);
  expect(titles(tasks(s))).toEqual(["A", "C", "B"]);
});
spec("A7", "dupliquer sous l'original, temps remis \xE0 z\xE9ro", () => {
  let s = withTasks("A", "B");
  s = startTask(s, L(s), null, T0);
  s = pauseTask(s, L(s), T0 + sec(90));
  s = duplicateTask(s, tid(s, 0));
  expect(titles(tasks(s))).toEqual(["A", "A", "B"]);
  expect(tasks(s).map((t) => t.spentSec)).toEqual([90, 0, 0]);
});
spec("A8", "supprimer une t\xE2che de la file ne touche pas au minuteur", () => {
  let s = withTasks("A", "B", "C");
  s = startTask(s, L(s), null, T0);
  s = deleteTask(s, tid(s, 1), T0 + sec(5));
  expect(titles(tasks(s))).toEqual(["A", "C"]);
  expect(list(s).active).toEqual({ taskId: tid(s, 0), startedAtMs: T0 });
});
spec("A10", "promouvoir sans t\xE2che en cours : passe en t\xEAte (\xAB Prochaine \xBB)", () => {
  let s = withTasks("A", "B", "C");
  s = promoteTask(s, L(s), tid(s, 2), T0);
  expect(titles(tasks(s))).toEqual(["C", "A", "B"]);
  expect(list(s).active).toBeNull();
  expect(promoteTask(s, L(s), tid(s, 0), T0)).toBe(s);
  expect(promoteTask(s, L(s), "nope", T0)).toBe(s);
});
spec("A10", "promouvoir quand la liste tourne : la t\xE2che d\xE9marre, l'ancienne garde son temps", () => {
  let s = withTasks("A", "B", "C");
  s = startTask(s, L(s), null, T0);
  const c = tid(s, 2);
  s = promoteTask(s, L(s), c, T0 + sec(40));
  expect(titles(tasks(s))).toEqual(["C", "A", "B"]);
  expect(list(s).active).toEqual({ taskId: c, startedAtMs: T0 + sec(40) });
  expect(tasks(s)[1].spentSec).toBe(40);
});
spec("A10", "promouvoir quand la liste est en pause : la t\xE2che devient courante, en pause", () => {
  let s = withTasks("A", "B");
  s = startTask(s, L(s), null, T0);
  s = pauseTask(s, L(s), T0 + sec(20));
  const b = tid(s, 1);
  s = promoteTask(s, L(s), b, T0 + sec(60));
  expect(titles(tasks(s))).toEqual(["B", "A"]);
  expect(list(s).active).toEqual({ taskId: b, startedAtMs: null });
  expect(tasks(s)[1].spentSec).toBe(20);
});
spec("A11", "tout en haut / tout en bas (sans t\xE2che en cours)", () => {
  let s = withTasks("A", "B", "C", "D");
  s = moveTaskToEdge(s, tid(s, 2), "top");
  expect(titles(tasks(s))).toEqual(["C", "A", "B", "D"]);
  s = moveTaskToEdge(s, tid(s, 0), "bottom");
  expect(titles(tasks(s))).toEqual(["A", "B", "D", "C"]);
  expect(moveTaskToEdge(s, tid(s, 3), "bottom")).toBe(s);
  expect(moveTaskToEdge(s, tid(s, 0), "top")).toBe(s);
});
spec("A11", "tout en haut s'arr\xEAte juste apr\xE8s la t\xE2che en cours, qui ne bouge pas", () => {
  let s = withTasks("A", "B", "C", "D");
  s = startTask(s, L(s), null, T0);
  s = moveTaskToEdge(s, tid(s, 3), "top");
  expect(titles(tasks(s))).toEqual(["A", "D", "B", "C"]);
  expect(moveTaskToEdge(s, tid(s, 0), "bottom")).toBe(s);
  expect(moveTaskToEdge(s, tid(s, 1), "top")).toBe(s);
});
spec("A12", "ajouter en haut : prochaine si rien ne tourne, sinon juste apr\xE8s la t\xE2che en cours", () => {
  let s = withTasks("A", "B");
  s = addTask(s, L(s), { title: "Urgent" }, { position: "top" });
  expect(titles(tasks(s))).toEqual(["Urgent", "A", "B"]);
  s = startTask(s, L(s), null, T0);
  s = addTask(s, L(s), { title: "Encore plus urgent 5m" }, { position: "top" });
  expect(titles(tasks(s))).toEqual(["Urgent", "Encore plus urgent", "A", "B"]);
  expect(tasks(s)[1].minutes).toBe(5);
  expect(list(s).active.taskId).toBe(tid(s, 0));
});
spec("A5", "recherche d'emoji : mots fran\xE7ais, sans accents, libell\xE9s et mots-cl\xE9s", () => {
  const data = [["\u2615", "boisson chaude", "boisson caf\xE9 caf\xE9ine matin th\xE9", 4], ["\u{1F3AF}", "dans le mille", "cible fl\xE9chettes jeu", 6], ["\u{1F408}", "chat", "animal chat", 3]];
  expect(searchEmoji(data, "cafe").map((x) => x[0])).toEqual(["\u2615"]);
  expect(searchEmoji(data, "CIBLE").map((x) => x[0])).toEqual(["\u{1F3AF}"]);
  expect(searchEmoji(data, "cha").map((x) => x[0])).toEqual(["\u{1F408}", "\u2615"]);
  expect(searchEmoji(data, "").length).toBe(3);
});
spec("A4", "mots entiers pour les mots-cl\xE9s courts ; guitare \u2192 \u{1F3B8}", () => {
  expect(suggestEmoji("Repas du soir")).toBe("\u{1F373}");
  expect(suggestEmoji("Repasser les chemises")).not.toBe("\u{1F373}");
  expect(suggestEmoji("Guitare")).toBe("\u{1F3B8}");
  expect(suggestEmoji("Appeler maman")).toBe("\u260E\uFE0F");
});
spec("A4", "base compl\xE8te : noms et mots-cl\xE9s fran\xE7ais", async () => {
  const fs = await import("node:fs").catch(() => null);
  const data = fs ? JSON.parse(fs.readFileSync("docs/vendor/emoji-fr.json", "utf8")) : await (await fetch("vendor/emoji-fr.json")).json();
  registerEmojiData(data);
  try {
    expect(suggestEmoji("Girafe")).toBe("\u{1F992}");
    expect(suggestEmoji("Repasser les chemises")).toBe("\u{1F454}");
    expect(suggestEmoji("Brosser les dents")).toBe("\u{1F9B7}");
    expect(suggestEmoji("Tondre xyzzy")).toBe("\u{1F4CC}");
    expect(suggestEmoji("Muscler son cerveau")).toBe("\u{1F9E0}");
    const old = normalizeState({ lists: [{ id: "l", name: "L", tasks: [{ id: "a", title: "Faire le suivi", emoji: "\u{1F9E0}", minutes: 5 }, { id: "b", title: "Muscler son cerveau", emoji: "\u{1F9E0}", minutes: 5 }, { id: "c", title: "Courses", emoji: "\u{1F9E0}", minutes: 5 }] }], routines: [{ id: "r", name: "R", items: [{ title: "Bilan", emoji: "\u{1F9E0}", minutes: 5 }] }], later: [{ id: "d", title: "Suivi", emoji: "\u{1F9E0}", minutes: 5 }] });
    expect(old.lists[0].tasks.map((t) => t.emoji)).toEqual(["\u{1F4CC}", "\u{1F9E0}", "\u{1F6D2}"]);
    expect([old.routines[0].items[0].emoji, old.later[0].emoji]).toEqual([suggestEmoji("Bilan"), suggestEmoji("Suivi")]);
    expect(normalizeState(old)).toEqual(old);
  } finally {
    registerEmojiData(null);
  }
});
spec("A4", "renommer : l'emoji automatique suit, un emoji choisi reste", () => {
  let s = withTasks({ title: "Emails" });
  expect(tasks(s)[0].emoji).toBe("\u{1F4E7}");
  s = updateTask(s, tid(s, 0), { title: "Courses" });
  expect(tasks(s)[0].emoji).toBe("\u{1F6D2}");
  s = updateTask(s, tid(s, 0), { emoji: "\u{1F984}" });
  s = updateTask(s, tid(s, 0), { title: "Emails" });
  expect(tasks(s)[0].emoji).toBe("\u{1F984}");
});
spec("A3", "dur\xE9e pr\xE9vue au format minuteur : saisie et lecture", () => {
  expect(parseDurationInput("25")).toBe(1500);
  expect(parseDurationInput("25:00")).toBe(1500);
  expect(parseDurationInput("1:30:00")).toBe(5400);
  expect(parseDurationInput("01:30:00")).toBe(5400);
  expect(parseDurationInput("90")).toBe(5400);
  expect(parseDurationInput("1h30")).toBe(5400);
  expect(parseDurationInput("19:42")).toBe(1182);
  expect(parseDurationInput("abc")).toBe(null);
  expect(parseDurationInput("")).toBe(null);
  let s = withTasks({ title: "A", minutes: 10 });
  s = updateTask(s, tid(s, 0), { durationSec: 5400 });
  expect(tasks(s)[0].minutes).toBe(90);
  s = updateTask(s, tid(s, 0), { durationSec: 1182 });
  expect(remainingSec(s, tid(s, 0), T0)).toBe(1182);
  expect(updateTask(s, tid(s, 0), { durationSec: 0 })).toEqual(s);
  s = updateTask(s, tid(s, 0), { durationSec: 999999 });
  expect(tasks(s)[0].minutes).toBe(600);
});
spec("A13", "ins\xE9rer une t\xE2che apr\xE8s une autre", () => {
  let s = withTasks("A", "B", "C");
  s = addTask(s, L(s), { title: "X" }, { afterId: tid(s, 0) });
  expect(tasks(s).map((t) => t.title)).toEqual(["A", "X", "B", "C"]);
  s = addTask(s, L(s), { title: "Y" }, { afterId: tid(s, 3) });
  expect(tasks(s).map((t) => t.title)).toEqual(["A", "X", "B", "C", "Y"]);
  s = addTask(s, L(s), { title: "Z" }, { afterId: "inconnu" });
  expect(tasks(s).map((t) => t.title).at(-1)).toBe("Z");
});
spec("A8", "supprimer la t\xE2che en cours : la suivante prend sa place", () => {
  let s = withTasks({ title: "A", minutes: 10 }, { title: "B", minutes: 10 }, "C");
  s = startTask(s, L(s), null, T0);
  let d = deleteTask(s, tid(s, 0), T0 + min(1));
  expect(tasks(d).map((t) => t.title)).toEqual(["B", "C"]);
  expect(list(d).active.taskId).toBe(tid(d, 0));
  expect(isRunning(d, L(d))).toBe(true);
  d = deleteTask(updateSettings(s, { autoStartNext: false }), tid(s, 0), T0 + min(1));
  expect(isRunning(d, L(d))).toBe(false);
  expect(list(d).active.taskId).toBe(tid(d, 0));
  const p = pauseTask(s, L(s), T0 + sec(30));
  const e = deleteTask(p, tid(p, 0), T0 + min(1));
  expect(list(e).active.taskId).toBe(tid(e, 0));
  expect(isRunning(e, L(e))).toBe(false);
  const one = startTask(withTasks("Seule"), "main", null, T0);
  expect(list(deleteTask(one, tid(one, 0), T0)).active).toBe(null);
});
spec("A14", "notes, heure pr\xE9vue, source et auteur conserv\xE9s (normalisation, termin\xE9es, plus tard)", () => {
  let s = withTasks("A", "B");
  const raw = JSON.parse(JSON.stringify(s));
  Object.assign(raw.lists[0].tasks[0], { notes: "Lien : https://x.fr  mdp : 1234", plannedStart: "9:05", source: { kind: "clickup", ref: "86bz" }, createdBy: "claude" });
  Object.assign(raw.lists[0].tasks[1], { notes: 42, plannedStart: "25:00", source: { kind: "nimporte", ref: "x" }, createdBy: "pirate" });
  Object.assign(raw.lists[0], { date: "2026-12-05", schedule: { mode: "end_at", time: "21:30" }, writtenBy: "claude", updatedAtMs: 123 });
  s = normalizeState(raw);
  const [a, b] = tasks(s);
  expect([a.notes, a.plannedStart, a.source, a.createdBy]).toEqual(["Lien : https://x.fr  mdp : 1234", "09:05", { kind: "clickup", ref: "86bz" }, "claude"]);
  expect([b.notes, b.plannedStart, b.source, b.createdBy]).toEqual([void 0, void 0, void 0, void 0]);
  expect([list(s).date, list(s).schedule, list(s).writtenBy, list(s).updatedAtMs]).toEqual(["2026-12-05", { mode: "end_at", time: "21:30" }, "claude", 123]);
  expect(normalizeState({ ...raw, lists: [{ ...raw.lists[0], date: "05/12/2026" }] }).lists[0].date).toBe(void 0);
  const long = normalizeState({ ...raw, lists: [{ ...raw.lists[0], tasks: [{ title: "L", notes: "x".repeat(1500) }] }] });
  expect(long.lists[0].tasks[0].notes.length).toBe(1e3);
  s = updateTask(s, a.id, { notes: "  nouvelle note  " });
  expect(tasks(s)[0].notes).toBe("nouvelle note");
  s = updateTask(s, a.id, { notes: "" });
  expect(tasks(s)[0].notes).toBe(void 0);
  s = updateTask(s, a.id, { notes: "ok" });
  const d = completeTask(s, L(s), T0, a.id);
  expect([d.done[0].notes, d.done[0].source, d.done[0].date, d.done[0].createdBy]).toEqual(["ok", { kind: "clickup", ref: "86bz" }, "2026-12-05", "claude"]);
  const back = reopenDone(d, a.id, L(d));
  expect(tasks(back).find((t) => t.id === a.id).source).toEqual({ kind: "clickup", ref: "86bz" });
  expect(tasks(back).find((t) => t.id === a.id).date).toBe(void 0);
});
spec("A15", "heure pr\xE9vue : les t\xE2ches d'avant sont raccourcies pour que le rendez-vous commence \xE0 l'heure", () => {
  const s = rdvState(45);
  const p = plan(s, L(s), T0);
  expect(p.tasks.map((x) => Math.round(x.factor * 100))).toEqual([75, 75, 100]);
  expect(p.tasks[2].startAtMs).toBe(T0 + min(45));
  expect(p.tasks[1].endAtMs).toBe(T0 + min(45));
  expect(p.segments).toEqual([{ endIndex: 1, deadlineAtMs: T0 + min(45), plannedSec: 3600, availableSec: 2700, factor: 0.75, late: false, rdv: true }]);
  expect(effectiveRemainingSec(s, tid(s, 0), T0)).toBe(1350);
});
spec("A15", "heure pr\xE9vue : avec de la marge, rien n'est allong\xE9 et le rendez-vous reste \xE0 son heure", () => {
  const s = rdvState(90, [10, 10, 20, 15]);
  const p = plan(s, L(s), T0);
  expect(p.tasks.map((x) => x.factor)).toEqual([1, 1, 1, 1]);
  expect([p.tasks[2].startAtMs, p.tasks[3].startAtMs]).toEqual([T0 + min(90), T0 + min(110)]);
  expect(p.segments[0].late).toBe(false);
});
spec("A15", "heure pr\xE9vue : la contrainte suit la t\xE2che quand on la d\xE9place ; d\xE9pass\xE9e = signal\xE9e", () => {
  let s = rdvState(45);
  s = moveTask(s, tid(s, 2), -1);
  const p = plan(s, L(s), T0);
  expect(p.tasks.map((x) => x.factor)).toEqual([1, 1, 1]);
  expect(p.tasks[1].startAtMs).toBe(T0 + min(45));
  const late = plan(rdvState(45), L(s), T0 + min(50));
  expect(late.segments[0].late).toBe(true);
  let h = withTasks({ title: "Rdv", minutes: 30 }, { title: "Apr\xE8s", minutes: 10 });
  h = { ...h, lists: h.lists.map((l) => ({ ...l, tasks: l.tasks.map((t, i) => i === 0 ? { ...t, plannedStart: "09:30", plannedStartMs: T0 + min(30) } : t) })) };
  expect(plan(h, L(h), T0).tasks.map((x) => x.startAtMs)).toEqual([T0 + min(30), T0 + min(60)]);
});
spec("A15", "heure pr\xE9vue ancr\xE9e au jour de la liste dat\xE9e (ou au jour o\xF9 on la pose) ; effac\xE9e avec l'heure", () => {
  let s = withTasks("A", "B");
  s = updateTask(s, tid(s, 1), { plannedStart: "14:30" });
  expect(tasks(s)[1].plannedStartMs).toBe(void 0);
  const toMs2 = (date, hhmm) => date ? Date.parse(`${date}T${hhmm}:00Z`) : Date.parse(`2026-12-07T${hhmm}:00Z`);
  const a = anchorPlanned(s, toMs2);
  expect(tasks(a)[1].plannedStartMs).toBe(Date.parse("2026-12-07T14:30:00Z"));
  expect(anchorPlanned(a, toMs2)).toBe(a);
  const dated = { ...a, lists: a.lists.map((l) => ({ ...l, date: "2026-12-09" })) };
  expect(tasks(anchorPlanned(dated, toMs2))[1].plannedStartMs).toBe(Date.parse("2026-12-09T14:30:00Z"));
  const cleared = updateTask(a, tid(a, 1), { plannedStart: "" });
  expect([tasks(cleared)[1].plannedStart, tasks(cleared)[1].plannedStartMs]).toEqual([void 0, void 0]);
  expect(normalizeState(JSON.parse(JSON.stringify(a))).lists[0].tasks[1].plannedStartMs).toBe(Date.parse("2026-12-07T14:30:00Z"));
});

// tests/domain/totals.test.ts
spec("B1", "totaux par liste : nombre et restant (pass\xE9 d\xE9duit, jamais n\xE9gatif)", () => {
  let { s, l1, l2 } = twoLists();
  expect(totals(s, l1, T0).count).toBe(2);
  expect(totals(s, l1, T0).remainingSec).toBe(1200);
  expect(totals(s, l2, T0).remainingSec).toBe(300);
  s = startTask(s, l1, null, T0);
  expect(totals(s, l1, T0 + min(4)).remainingSec).toBe(16 * 60);
  expect(totals(s, l1, T0 + min(30)).remainingSec).toBe(10 * 60);
});
spec("B2", "heure de fin, format 24 h, null si vide", () => {
  let s = withTasks({ title: "A", minutes: 90 });
  const d = new Date(2026, 10, 17, 22, 45).getTime();
  expect(fmtClock(totals(s, L(s), d).finishAtMs)).toBe("00:15");
  expect(totals(createState(), "main", T0).finishAtMs).toBeNull();
});
spec("U3", "progression = temps pass\xE9 / temps pr\xE9vu (termin\xE9es de la liste incluses)", () => {
  let s = withTasks({ title: "A", minutes: 10 }, { title: "B", minutes: 10 });
  expect(totals(s, L(s), T0).progress).toBe(0);
  s = startTask(s, L(s), null, T0);
  expect(totals(s, L(s), T0 + min(5)).progress).toBe(0.25);
  s = completeTask(s, L(s), T0 + min(10));
  expect(totals(s, L(s), T0 + min(10)).progress).toBe(0.5);
  expect(totals(s, L(s), T0 + min(60)).progress).toBe(1);
});
spec("U4", "cr\xE9neaux estim\xE9s : encha\xEEn\xE9s depuis maintenant, temps pass\xE9 d\xE9duit", () => {
  let s = withTasks({ title: "A", minutes: 10 }, { title: "B", minutes: 30 }, { title: "C", minutes: 5 });
  s = startTask(s, L(s), null, T0);
  const sch = plan(s, L(s), T0 + min(4)).tasks;
  expect(sch.map((x) => x.taskId)).toEqual(tasks(s).map((t) => t.id));
  expect(sch.map((x) => [(x.startAtMs - T0) / 6e4, (x.endAtMs - T0) / 6e4])).toEqual([[4, 10], [10, 40], [40, 45]]);
});
spec("U4", "une t\xE2che en d\xE9passement ne d\xE9cale pas les suivantes vers le pass\xE9", () => {
  let s = withTasks({ title: "A", minutes: 1 }, { title: "B", minutes: 5 });
  s = startTask(s, L(s), null, T0);
  const sch = plan(s, L(s), T0 + min(3)).tasks;
  expect(sch.map((x) => [(x.startAtMs - T0) / 6e4, (x.endAtMs - T0) / 6e4])).toEqual([[3, 3], [3, 8]]);
  expect(plan(s, "nope", T0).tasks).toEqual([]);
});

// src/ui/dial.ts
function piePath(fraction, cx, cy, r) {
  const f = clamp(Number(fraction) || 0, 0, 1);
  const n = (v) => String(Math.round(v * 100) / 100);
  if (f <= 0) return "";
  if (f >= 1) return `M${n(cx)} ${n(cy - r)} A${n(r)} ${n(r)} 0 1 1 ${n(cx - 0.01)} ${n(cy - r)} Z`;
  const a = f * 2 * Math.PI;
  const x = cx + r * Math.sin(a), y = cy - r * Math.cos(a);
  return `M${n(cx)} ${n(cy)} L${n(cx)} ${n(cy - r)} A${n(r)} ${n(r)} 0 ${f > 0.5 ? 1 : 0} 1 ${n(x)} ${n(y)} Z`;
}
var dialFraction = (remainingSec2) => clamp((Number(remainingSec2) || 0) / 3600, 0, 1);

// tests/domain/timer.test.ts
spec("C1", "d\xE9marrer une t\xE2che la place en t\xEAte et la lance", () => {
  let s = withTasks("A", "B", "C");
  const c = tid(s, 2);
  s = startTask(s, L(s), c, T0);
  expect(titles(tasks(s))).toEqual(["C", "A", "B"]);
  expect(list(s).active).toEqual({ taskId: c, startedAtMs: T0 });
});
spec("C1", "sans id : reprend la t\xE2che en cours, sinon la premi\xE8re ; liste vide : rien", () => {
  let s = withTasks("A", "B");
  s = startTask(s, L(s), null, T0);
  expect(list(s).active.taskId).toBe(tid(s, 0));
  s = pauseTask(s, L(s), T0 + 5);
  s = startTask(s, L(s), null, T0 + 10);
  expect(isRunning(s, L(s))).toBe(true);
  const e = createState();
  expect(startTask(e, L(e), null, T0)).toBe(e);
});
spec("C1", "changer de t\xE2che dans une liste conserve le temps de la pr\xE9c\xE9dente", () => {
  let s = withTasks("A", "B");
  const [a, b] = tasks(s).map((t) => t.id);
  s = startTask(s, L(s), a, T0);
  s = startTask(s, L(s), b, T0 + sec(70));
  expect(titles(tasks(s))).toEqual(["B", "A"]);
  expect(tasks(s)[1].spentSec).toBe(70);
  expect(list(s).active).toEqual({ taskId: b, startedAtMs: T0 + sec(70) });
});
spec("C2", "temps par horodatage ; pause ; reprise ; survit \xE0 JSON", () => {
  let s = withTasks({ title: "A", minutes: 10 });
  const id = tid(s, 0);
  s = startTask(s, L(s), id, T0);
  expect(remainingSec(s, id, T0 + sec(61))).toBe(539);
  s = pauseTask(s, L(s), T0 + sec(61));
  expect(remainingSec(s, id, T0 + min(60))).toBe(539);
  s = toggleTimer(s, L(s), T0 + min(60));
  const re = normalizeState(JSON.parse(JSON.stringify(s)));
  expect(remainingSec(re, id, T0 + min(60) + sec(9))).toBe(530);
});
spec("C3", "ajuster le temps, minimum 1 min ; sans t\xE2che en cours : la prochaine", () => {
  let s = withTasks({ title: "A", minutes: 10 });
  expect(tasks(adjustTime(s, L(s), 5))[0].minutes).toBe(15);
  expect(adjustTime(createState(), "main", 5).lists[0].tasks).toHaveLength(0);
  s = startTask(s, L(s), null, T0);
  s = adjustTime(s, L(s), 5);
  expect(tasks(s)[0].minutes).toBe(15);
  for (let i = 0; i < 4; i++) s = adjustTime(s, L(s), -5);
  expect(tasks(s)[0].minutes).toBe(1);
});
spec("C4", "signal unique par t\xE2che, d\xE9passement, r\xE9armement, rien en pause", () => {
  let s = withTasks({ title: "A", minutes: 1 });
  s = startTask(s, L(s), null, T0);
  let r = checkTimeUp(s, T0 + sec(59));
  expect(r.fired).toEqual([]);
  r = checkTimeUp(r.state, T0 + sec(60));
  expect(r.fired).toEqual([{ listId: L(s), taskId: tid(s, 0) }]);
  r = checkTimeUp(r.state, T0 + sec(75));
  expect(r.fired).toEqual([]);
  expect(remainingSec(r.state, tid(s, 0), T0 + sec(75))).toBe(-15);
  s = adjustTime(r.state, L(s), 1);
  expect(checkTimeUp(s, T0 + sec(100)).fired).toEqual([]);
  expect(checkTimeUp(s, T0 + sec(121)).fired).toHaveLength(1);
  s = pauseTask(s, L(s), T0 + sec(100));
  expect(checkTimeUp(s, T0 + min(10)).fired).toEqual([]);
});
spec("C4", "signaux de plusieurs listes dans le m\xEAme passage", () => {
  let { s, l1, l2 } = twoLists();
  s = startTask(s, l1, null, T0);
  s = startTask(s, l2, null, T0 + min(5));
  const r = checkTimeUp(s, T0 + min(10));
  expect(r.fired.map((f) => f.listId)).toEqual([l1, l2]);
});
spec("C5", "terminer : archive (avec liste d'origine) et encha\xEEne", () => {
  let s = withTasks({ title: "A", minutes: 10 }, "B", "C");
  const [a, b] = tasks(s).map((t) => t.id);
  s = startTask(s, L(s), a, T0);
  s = completeTask(s, L(s), T0 + min(12));
  expect(titles(tasks(s))).toEqual(["B", "C"]);
  expect(s.done[0]).toEqual({ id: a, title: "A", emoji: s.done[0].emoji, minutes: 10, spentSec: 720, completedAtMs: T0 + min(12), listId: L(s), listName: "Ma liste" });
  expect(list(s).active).toEqual({ taskId: b, startedAtMs: T0 + min(12) });
});
spec("C5", "sans encha\xEEnement ou si en pause : la suivante attend", () => {
  let s = updateSettings(withTasks("A", "B"), { autoStartNext: false });
  s = startTask(s, L(s), null, T0);
  s = completeTask(s, L(s), T0 + 5);
  expect(list(s).active).toEqual({ taskId: tid(s, 0), startedAtMs: null });
  let p = withTasks("A", "B");
  p = startTask(p, L(p), null, T0);
  p = pauseTask(p, L(p), T0 + 5);
  p = completeTask(p, L(p), T0 + 10);
  expect(list(p).active.startedAtMs).toBeNull();
});
spec("C5", "terminer la seule t\xE2che vide l'actif ; terminer une autre par id n'y touche pas", () => {
  let s = withTasks("A");
  s = startTask(s, L(s), null, T0);
  s = completeTask(s, L(s), T0 + 5);
  expect(list(s).active).toBeNull();
  let t = withTasks("A", "B");
  t = startTask(t, L(t), null, T0);
  t = completeTask(t, L(t), T0 + 5, tid(t, 1));
  expect(titles(tasks(t))).toEqual(["A"]);
  expect(list(t).active.startedAtMs).toBe(T0);
});
spec("C5", "terminer dans une liste n'affecte pas l'autre", () => {
  let { s, l1, l2 } = twoLists();
  s = startTask(s, l1, null, T0);
  s = startTask(s, l2, null, T0);
  s = completeTask(s, l2, T0 + min(1));
  expect(list(s, l2).active).toBeNull();
  expect(list(s, l1).active.startedAtMs).toBe(T0);
});
spec("C6", "passer : en fin de liste, la suivante prend la t\xEAte", () => {
  let s = withTasks("A", "B", "C");
  s = startTask(s, L(s), null, T0);
  const b = tid(s, 1);
  s = skipTask(s, L(s), T0 + sec(30));
  expect(titles(tasks(s))).toEqual(["B", "C", "A"]);
  expect(tasks(s)[2].spentSec).toBe(30);
  expect(list(s).active).toEqual({ taskId: b, startedAtMs: T0 + sec(30) });
  const one = startTask(withTasks("A"), "main", null, T0);
  expect(skipTask(one, "main", T0 + 5)).toBe(one);
});
spec("C7", "nextTask = la t\xE2che apr\xE8s celle en cours", () => {
  let s = withTasks("A", "B");
  expect(nextTask(s, L(s))).toBeNull();
  s = startTask(s, L(s), tid(s, 1), T0);
  expect(nextTask(s, L(s)).title).toBe("A");
});
spec("C8", "titre d'onglet : le minuteur le plus proche de z\xE9ro, +N", () => {
  let { s, l1, l2 } = twoLists();
  expect(tabTitle(s, T0)).toBe("Sablier");
  s = startTask(s, l1, null, T0);
  expect(tabTitle(s, T0 + sec(30))).toBe("09:30 \xB7 A");
  s = startTask(s, l2, null, T0);
  expect(tabTitle(s, T0 + sec(30))).toBe("04:30 \xB7 Cuire (+1)");
  s = pauseTask(s, l2, T0 + sec(30));
  s = pauseTask(s, l1, T0 + sec(30));
  expect(tabTitle(s, T0 + sec(30))).toBe("\u23F8 Sablier");
});
spec("C9", "formats", () => {
  expect(fmtTimer(0)).toBe("00:00");
  expect(fmtTimer(65)).toBe("01:05");
  expect(fmtTimer(3725)).toBe("01:02:05");
  expect(fmtTimer(3600)).toBe("01:00:00");
  expect(fmtTimer(3599)).toBe("59:59");
  expect(fmtTimer(-75)).toBe("+01:15");
  expect(fmtDuration(25)).toBe("25 min");
  expect(fmtDuration(60)).toBe("1 h");
  expect(fmtDuration(65)).toBe("1 h 05");
});
spec("C3", "taper le temps restant : t\xE2che pas encore lanc\xE9e", () => {
  let s = withTasks({ title: "A", minutes: 20 }, "B");
  s = setRemaining(s, L(s), 35, T0);
  expect(remainingSec(s, tid(s, 0), T0)).toBe(35 * 60);
  expect(tasks(s)[0].minutes).toBe(35);
});
spec("C3", "taper le temps restant en cours de route : repart exactement, temps pass\xE9 conserv\xE9", () => {
  let s = withTasks({ title: "A", minutes: 20 });
  s = startTask(s, L(s), null, T0);
  s = setRemaining(s, L(s), 10, T0 + sec(90));
  expect(remainingSec(s, tid(s, 0), T0 + sec(90))).toBe(600);
  expect(isRunning(s, L(s))).toBe(true);
  expect(remainingSec(s, tid(s, 0), T0 + sec(150))).toBe(540);
  expect(elapsedSec(s, tid(s, 0), T0 + sec(150))).toBe(150);
  const re = normalizeState(JSON.parse(JSON.stringify(s)));
  expect(remainingSec(re, tid(s, 0), T0 + sec(150))).toBe(540);
});
spec("C3", "taper le temps restant : minimum 1 min, signal r\xE9arm\xE9, valeur invalide ignor\xE9e", () => {
  let s = withTasks({ title: "A", minutes: 1 });
  s = startTask(s, L(s), null, T0);
  s = checkTimeUp(s, T0 + sec(70)).state;
  s = setRemaining(s, L(s), 0, T0 + sec(70));
  expect(remainingSec(s, tid(s, 0), T0 + sec(70))).toBe(60);
  expect(checkTimeUp(s, T0 + sec(131)).fired).toHaveLength(1);
  expect(setRemaining(s, L(s), "abc", T0)).toBe(s);
  expect(setRemaining(createState(), "main", 5, T0).lists[0].tasks).toHaveLength(0);
});
spec("C11", "passage automatique : termin\xE9e \xE0 l'instant exact, la suivante d\xE9marre \xE0 ce moment", () => {
  let s = updateSettings(withTasks({ title: "A", minutes: 1 }, { title: "B", minutes: 5 }), { autoAdvance: true });
  s = startTask(s, L(s), null, T0);
  const r = advanceTimeUp(s, T0 + sec(70));
  expect(r.completed).toEqual([{ listId: L(s), taskId: tid(s, 0) }]);
  expect(r.state.done[0].spentSec).toBe(60);
  expect(r.state.done[0].completedAtMs).toBe(T0 + sec(60));
  expect(list(r.state).active).toEqual({ taskId: tid(r.state, 0), startedAtMs: T0 + sec(60) });
  expect(remainingSec(r.state, tid(r.state, 0), T0 + sec(70))).toBe(290);
});
spec("C11", "passage automatique en cha\xEEne apr\xE8s une longue veille", () => {
  let s = updateSettings(withTasks({ title: "A", minutes: 1 }, { title: "B", minutes: 1 }, { title: "C", minutes: 5 }), { autoAdvance: true });
  s = startTask(s, L(s), null, T0);
  const r = advanceTimeUp(s, T0 + sec(150));
  expect(titles(r.state.done)).toEqual(["B", "A"]);
  expect(list(r.state).active.startedAtMs).toBe(T0 + sec(120));
  expect(titles(tasks(r.state))).toEqual(["C"]);
});
spec("C11", "d\xE9sactiv\xE9, en pause ou temps restant : rien ne change ; derni\xE8re t\xE2che : liste vid\xE9e", () => {
  let s = withTasks({ title: "A", minutes: 1 });
  s = startTask(s, L(s), null, T0);
  expect(advanceTimeUp(s, T0 + min(5)).state).toBe(s);
  s = updateSettings(s, { autoAdvance: true });
  expect(advanceTimeUp(s, T0 + sec(30)).state).toBe(s);
  const paused = pauseTask(s, L(s), T0 + sec(30));
  expect(advanceTimeUp(paused, T0 + min(5)).state).toBe(paused);
  const r = advanceTimeUp(s, T0 + min(5));
  expect(tasks(r.state)).toHaveLength(0);
  expect(list(r.state).active).toBeNull();
});
spec("C10", "g\xE9om\xE9trie du camembert : part restante depuis midi, sens horaire", () => {
  expect(piePath(0, 50, 50, 40)).toBe("");
  expect(piePath(1, 50, 50, 40)).toBe("M50 10 A40 40 0 1 1 49.99 10 Z");
  expect(piePath(0.25, 50, 50, 40)).toBe("M50 50 L50 10 A40 40 0 0 1 90 50 Z");
  expect(piePath(0.75, 50, 50, 40)).toBe("M50 50 L50 10 A40 40 0 1 1 10 50 Z");
});
spec("C10", "cadran minuteur : part = minutes restantes sur 60, born\xE9e", () => {
  expect(dialFraction(15 * 60)).toBe(0.25);
  expect(dialFraction(90 * 60)).toBe(1);
  expect(dialFraction(0)).toBe(0);
  expect(dialFraction(-30)).toBe(0);
});
spec("C3", "parseClock : minutes seules ou minutes:secondes", () => {
  expect(parseClock("19:42")).toBe(1182);
  expect(parseClock("19")).toBe(1140);
  expect(parseClock("19.42")).toBe(1182);
  expect(parseClock("19,42")).toBe(1182);
  expect(parseClock(" 19 42 ")).toBe(1182);
  expect(parseClock("1:02:03")).toBe(3723);
  expect(parseClock("0:45")).toBe(45);
  expect(parseClock("19:75")).toBeNull();
  expect(parseClock("abc")).toBeNull();
  expect(parseClock("")).toBeNull();
  expect(parseClock("0")).toBeNull();
});
spec("C3", "fixer le temps restant \xE0 la seconde pr\xE8s, temps pass\xE9 conserv\xE9", () => {
  let s = withTasks({ title: "A", minutes: 20 });
  s = startTask(s, L(s), null, T0);
  s = setRemainingSec(s, L(s), 1182, T0 + sec(18));
  expect(remainingSec(s, tid(s, 0), T0 + sec(18))).toBe(1182);
  expect(elapsedSec(s, tid(s, 0), T0 + sec(18))).toBe(18);
  s = setRemainingSec(s, L(s), 30, T0 + sec(18));
  expect(remainingSec(s, tid(s, 0), T0 + sec(18))).toBe(30);
  const re = normalizeState(JSON.parse(JSON.stringify(s)));
  expect(remainingSec(re, tid(s, 0), T0 + sec(28))).toBe(20);
  expect(setRemainingSec(s, L(s), 0, T0)).toBe(s);
  expect(setRemainingSec(s, L(s), null, T0)).toBe(s);
});
spec("C12", "remettre le temps \xE0 z\xE9ro : t\xE2che en cours qui tourne", () => {
  let s = withTasks({ title: "A", minutes: 20 }, "B");
  s = startTask(s, L(s), null, T0);
  s = checkTimeUp(s, T0 + min(25)).state;
  s = resetTime(s, tid(s, 0), T0 + min(25));
  expect(remainingSec(s, tid(s, 0), T0 + min(25))).toBe(1200);
  expect(isRunning(s, L(s))).toBe(true);
  expect(remainingSec(s, tid(s, 0), T0 + min(26))).toBe(1140);
  expect(checkTimeUp(s, T0 + min(46)).fired).toHaveLength(1);
});
spec("C12", "remettre \xE0 z\xE9ro : en pause, dur\xE9e non enti\xE8re arrondie, t\xE2che de la file", () => {
  let s = withTasks({ title: "A", minutes: 20 }, { title: "B", minutes: 10 });
  s = startTask(s, L(s), null, T0);
  s = setRemainingSec(s, L(s), 1182, T0 + sec(18));
  s = pauseTask(s, L(s), T0 + min(2));
  s = resetTime(s, tid(s, 0), T0 + min(3));
  expect(isRunning(s, L(s))).toBe(false);
  expect(tasks(s)[0].minutes).toBe(20);
  expect(remainingSec(s, tid(s, 0), T0 + min(9))).toBe(1200);
  s = startTask(s, L(s), tid(s, 1), T0 + min(10));
  s = resetTime(s, tid(s, 1), T0 + min(12));
  s = resetTime(s, tid(s, 1), T0 + min(12));
  const a = tasks(s).find((t) => t.title === "A");
  expect(a.spentSec).toBe(0);
  expect(resetTime(s, "nope", T0)).toBe(s);
});
spec("C13", "avertissement avant la fin : zone, une fois par dur\xE9e, r\xE9glage", () => {
  let s = withTasks({ title: "A", minutes: 10 }, { title: "B", minutes: 10 });
  expect(s.settings.warnPercent).toBe(0);
  expect(updateSettings(s, { warnPercent: 37 }).settings.warnPercent).toBe(0);
  s = updateSettings(s, { warnPercent: 20 });
  s = startTask(s, L(s), null, T0);
  expect(warnDue(s, T0 + min(7))).toEqual([]);
  const due = warnDue(s, T0 + min(8));
  expect(due.map((d) => d.taskId)).toEqual([tid(s, 0)]);
  expect(inWarnZone(s, tid(s, 0), T0 + min(8) + sec(1))).toBe(true);
  expect(inWarnZone(s, tid(s, 0), T0 + min(5))).toBe(false);
  expect(warnDue(s, T0 + min(11))).toEqual([]);
  const s2 = adjustTime(s, L(s), 5);
  expect(warnDue(s2, T0 + min(8))).toEqual([]);
  expect(warnDue(s2, T0 + min(12)).map((d) => d.key)[0] !== due[0].key).toBe(true);
  const al = upcomingAlarms(s, T0 + min(1));
  expect(al.map((a) => [a.kind, (a.atMs - T0) / 6e4])).toEqual([["warn", 8], ["end", 10]]);
  expect(al[0].id !== al[1].id).toBe(true);
});

// tests/domain/deadlines.test.ts
spec("T1", "sans heure limite : temps ajust\xE9 = temps pr\xE9vu", () => {
  const s = withTasks({ title: "A", minutes: 30 }, { title: "B", minutes: 30 });
  const p = plan(s, L(s), NOW);
  expect(mins(p)).toEqual([30, 30]);
  expect(p.tasks.map((x) => fmtClock(x.endAtMs))).toEqual(["14:30", "15:00"]);
  expect(p.segments).toEqual([]);
});
spec("T1", "heure de fin de liste plus courte : raccourci proportionnel", () => {
  let s = withTasks({ title: "A", minutes: 30 }, { title: "B", minutes: 60 });
  s = setListFinishBy(s, L(s), at(15, 0));
  const p = plan(s, L(s), NOW);
  expect(mins(p)).toEqual([20, 40]);
  expect(p.tasks.map((x) => Math.round(x.plannedSec / 60))).toEqual([30, 60]);
  expect(fmtClock(p.tasks[1].endAtMs)).toBe("15:00");
  expect(p.segments[0]).toEqual({ endIndex: 1, deadlineAtMs: at(15, 0), plannedSec: 5400, availableSec: 3600, factor: 2 / 3, late: false });
  expect(tasks(s)[0].minutes).toBe(30);
});
spec("T1", "jamais allong\xE9 ; retirer l'heure remet comme avant ; heure d\xE9pass\xE9e", () => {
  let s = withTasks({ title: "A", minutes: 30 });
  s = setListFinishBy(s, L(s), at(18, 0));
  expect(mins(plan(s, L(s), NOW))).toEqual([30]);
  expect(plan(s, L(s), NOW).segments[0].factor).toBe(1);
  s = setListFinishBy(s, L(s), null);
  expect(list(s).finishByMs).toBe(void 0);
  s = setListFinishBy(s, L(s), at(13, 0));
  const p = plan(s, L(s), NOW);
  expect(mins(p)).toEqual([30]);
  expect(p.segments[0].late).toBe(true);
});
spec("T2", "limite au milieu de la liste : seules les t\xE2ches jusqu'\xE0 elle sont raccourcies", () => {
  let s = withTasks({ title: "A", minutes: 60 }, { title: "B", minutes: 60 }, { title: "C", minutes: 30 }, { title: "D", minutes: 30 });
  s = setTaskFinishBy(s, tid(s, 1), at(15, 0));
  const p = plan(s, L(s), NOW);
  expect(mins(p)).toEqual([30, 30, 30, 30]);
  expect(p.tasks.map((x) => fmtClock(x.endAtMs))).toEqual(["14:30", "15:00", "15:30", "16:00"]);
  s = setListFinishBy(s, L(s), at(15, 30));
  expect(mins(plan(s, L(s), NOW))).toEqual([30, 30, 15, 15]);
  expect(plan(s, L(s), NOW).segments.map((g) => g.endIndex)).toEqual([1, 3]);
  s = setTaskFinishBy(s, tid(s, 1), null);
  expect(tasks(s)[1].finishByMs).toBe(void 0);
});
spec("T2", "t\xE2che en cours : seul le temps restant compte ; la limite suit la t\xE2che quand on r\xE9ordonne", () => {
  let s = withTasks({ title: "A", minutes: 40 }, { title: "B", minutes: 20 });
  s = startTask(s, L(s), null, NOW);
  s = setTaskFinishBy(s, tid(s, 1), at(14, 50));
  const p = plan(s, L(s), NOW + min(10));
  expect(mins(p)).toEqual([23, 17]);
  expect(Math.round(p.tasks[0].budgetSec / 60)).toBe(33);
  s = moveTaskToEdge(s, tid(s, 1), "top");
  expect(tasks(s)[1].finishByMs).toBe(at(14, 50));
  const re = normalizeState(JSON.parse(JSON.stringify(s)));
  expect(tasks(re)[1].finishByMs).toBe(at(14, 50));
});
spec("T2", "t\xE2che en cours qui d\xE9passe : elle ne retient plus de temps, les suivantes sont raccourcies pour tenir l'heure limite", () => {
  let s = withTasks({ title: "A", minutes: 10 }, { title: "B", minutes: 30 });
  s = startTask(s, L(s), null, NOW);
  s = setTaskFinishBy(s, tid(s, 1), at(14, 45));
  let p = plan(s, L(s), NOW + min(15));
  expect(fmtClock(p.tasks[1].endAtMs)).toBe("14:45");
  p = plan(s, L(s), NOW + min(25));
  expect(Math.round(p.tasks[1].adjustedSec / 60)).toBe(20);
  expect(fmtClock(p.tasks[1].startAtMs)).toBe("14:25");
  expect(fmtClock(p.tasks[1].endAtMs)).toBe("14:45");
  expect(p.tasks[0].adjustedSec < 0).toBe(true);
  let r = withTasks({ title: "A", minutes: 10 }, { title: "B", minutes: 30 }, { title: "C", minutes: 10 });
  r = startTask(r, L(r), null, NOW);
  r = updateTask(r, tid(r, 2), { plannedStart: "14:45" });
  r = anchorPlanned(r, (_date, hhmm) => timeOfDayToMs(NOW, hhmm));
  p = plan(r, L(r), NOW + min(25));
  expect([Math.round(p.tasks[1].adjustedSec / 60), fmtClock(p.tasks[2].startAtMs)]).toEqual([20, "14:45"]);
});
spec("T1", "heure du jour \u2192 horodatage", () => {
  expect(timeOfDayToMs(NOW, "15:30")).toBe(at(15, 30));
  expect(timeOfDayToMs(NOW, "7:05")).toBe(at(7, 5));
  expect(timeOfDayToMs(NOW, "25:00")).toBeNull();
  expect(timeOfDayToMs(NOW, "")).toBeNull();
  expect(fmtClock(at(9, 5))).toBe("09:05");
});
spec("T4", "le minuteur ajust\xE9 d\xE9compte \xE0 vitesse normale et sonne \xE0 la fin ajust\xE9e", () => {
  let s = withTasks({ title: "A", minutes: 30 }, { title: "B", minutes: 30 });
  s = setTaskFinishBy(s, tid(s, 1), at(14, 40));
  s = startTask(s, L(s), null, NOW);
  expect(effectiveRemainingSec(s, tid(s, 0), NOW)).toBe(1200);
  expect(effectiveRemainingSec(s, tid(s, 0), NOW + min(5))).toBe(900);
  expect(remainingSec(s, tid(s, 0), NOW + min(5))).toBe(1500);
  expect(checkTimeUp(s, NOW + min(19)).fired).toEqual([]);
  expect(checkTimeUp(s, NOW + min(20)).fired.length).toBe(1);
  const al = upcomingAlarms(s, NOW + sec(30));
  expect(al.map((a) => fmtClock(a.atMs))).toEqual(["14:20"]);
  expect(tabTitle(s, NOW + min(5))).toBe("15:00 \xB7 A");
  s = updateSettings(s, { autoAdvance: true });
  expect(upcomingAlarms(s, NOW).map((a) => fmtClock(a.atMs))).toEqual(["14:20", "14:40"]);
  const r = advanceTimeUp(s, NOW + min(21));
  expect(r.completed.length).toBe(1);
  expect(effectiveRemainingSec(r.state, tid(r.state, 0), NOW + min(21))).toBe(1140);
});
spec("T4", "changer la dur\xE9e pr\xE9vue d'une t\xE2che du tron\xE7on redistribue le temps", () => {
  let s = withTasks({ title: "A", minutes: 30 }, { title: "B", minutes: 30 }, { title: "C", minutes: 20 });
  s = setTaskFinishBy(s, tid(s, 1), at(14, 40));
  expect(mins(plan(s, L(s), NOW))).toEqual([20, 20, 20]);
  s = updateTask(s, tid(s, 0), { minutes: 50 });
  expect(mins(plan(s, L(s), NOW))).toEqual([25, 15, 20]);
  expect(fmtClock(plan(s, L(s), NOW).tasks[1].endAtMs)).toBe("14:40");
});
spec("T4", "r\xE9gler le temps affich\xE9 de la t\xE2che en cours : les autres absorbent", () => {
  let s = withTasks({ title: "A", minutes: 30 }, { title: "B", minutes: 30 }, { title: "C", minutes: 20 });
  s = setTaskFinishBy(s, tid(s, 1), at(14, 40));
  s = startTask(s, L(s), null, NOW);
  const r = setShownRemaining(s, L(s), 30 * 60, NOW + min(5));
  expect(r.capped).toBe(false);
  const p = plan(r.state, L(r.state), NOW + min(5));
  expect(shownSec(p.tasks[0].adjustedSec)).toBe(1800);
  expect(Math.round(p.tasks[1].adjustedSec / 60)).toBe(5);
  expect(fmtClock(p.tasks[1].endAtMs)).toBe("14:40");
  expect(isRunning(r.state, L(r.state))).toBe(true);
  expect(effectiveRemainingSec(r.state, tid(r.state, 0), NOW + min(6))).toBe(1740);
  const c = setShownRemaining(s, L(s), 60 * 60, NOW + min(5));
  expect(c.capped).toBe(true);
  expect(effectiveRemainingSec(c.state, tid(c.state, 0), NOW + min(5)) <= 35 * 60).toBe(true);
  const plain = withTasks({ title: "A", minutes: 30 });
  expect(tasks(setShownRemaining(plain, L(plain), 600, NOW).state)[0].minutes).toBe(10);
});
spec("T4", "r\xE9gler le temps sous une heure limite : budget fig\xE9, la dur\xE9e pr\xE9vue ne change pas (plus de 9:59:36)", () => {
  let s = withTasks({ title: "A", minutes: 30 }, { title: "B", minutes: 30 }, { title: "C", minutes: 20 });
  s = setTaskFinishBy(s, tid(s, 1), at(14, 40));
  s = startTask(s, L(s), null, NOW);
  let r = setShownRemaining(s, L(s), 105 * 60, NOW);
  expect(r.capped).toBe(true);
  expect(effectiveRemainingSec(r.state, tid(r.state, 0), NOW)).toBe(40 * 60);
  expect(tasks(r.state)[0].minutes).toBe(30);
  expect(tasks(r.state)[0].lockedBudgetSec).toBe(40 * 60);
  r = setShownRemaining(r.state, L(r.state), 10 * 60, NOW + min(1));
  expect(r.capped).toBe(false);
  expect(effectiveRemainingSec(r.state, tid(r.state, 0), NOW + min(1))).toBe(600);
  expect(tasks(r.state)[0].minutes).toBe(30);
  expect(tasks(r.state)[0].lockedBudgetSec).toBe(11 * 60);
  const p = plan(r.state, L(r.state), NOW + min(1));
  expect([Math.round(p.tasks[1].adjustedSec / 60), fmtClock(p.tasks[1].endAtMs)]).toEqual([29, "14:40"]);
  for (const t of [NOW + min(5), at(14, 30), at(14, 45)]) expect(effectiveRemainingSec(r.state, tid(r.state, 0), t) <= 600).toBe(true);
  const u = updateTask(r.state, tid(r.state, 0), { minutes: 50 });
  expect(tasks(u)[0].lockedBudgetSec).toBe(void 0);
  let q = withTasks({ title: "A", minutes: 2 }, { title: "B", minutes: 30 }, { title: "C", minutes: 20 });
  q = startTask(q, L(q), null, NOW - min(255));
  q = updateTask(q, tid(q, 2), { plannedStart: "15:00" });
  q = anchorPlanned(q, (_date, hhmm) => timeOfDayToMs(NOW, hhmm));
  for (const [want, shown2] of [[105, 60], [100, 60], [30, 30], [5, 5]]) {
    q = setShownRemaining(q, L(q), want * 60, NOW).state;
    expect([want, effectiveRemainingSec(q, tid(q, 0), NOW)]).toEqual([want, shown2 * 60]);
    expect([want, tasks(q)[0].minutes, Math.round(tasks(q)[0].lockedBudgetSec / 60)]).toEqual([want, 2, 255 + shown2]);
  }
});
spec("T4", "heure d\xE9pass\xE9e : plus de raccourci (dur\xE9es pr\xE9vues), signal\xE9e en retard", () => {
  let s = withTasks({ title: "A", minutes: 30 }, { title: "B", minutes: 30 });
  s = setTaskFinishBy(s, tid(s, 1), at(13, 0));
  const p = plan(s, L(s), NOW);
  expect(mins(p)).toEqual([30, 30]);
  expect(p.segments[0].late).toBe(true);
});
spec("T3", "d\xE9placer un jalon d'une t\xE2che \xE0 une autre (ou depuis la fin de liste)", () => {
  let s = withTasks({ title: "A", minutes: 30 }, { title: "B", minutes: 30 }, { title: "C", minutes: 30 });
  s = setTaskFinishBy(s, tid(s, 2), at(15, 0));
  s = moveFinishBy(s, L(s), tid(s, 2), tid(s, 0));
  expect(tasks(s).map((t) => t.finishByMs ?? null)).toEqual([at(15, 0), null, null]);
  s = setListFinishBy(s, L(s), at(16, 0));
  s = moveFinishBy(s, L(s), null, tid(s, 1));
  expect(list(s).finishByMs).toBe(void 0);
  expect(tasks(s)[1].finishByMs).toBe(at(16, 0));
  expect(moveFinishBy(s, L(s), tid(s, 1), tid(s, 0))).toBe(s);
});
spec("T3", "un jalon reste \xE0 sa place quand on r\xE9ordonne", () => {
  const titles3 = (s2) => tasks(s2).map((t) => t.title + (Number.isFinite(t.finishByMs) ? "|" : ""));
  let s = withTasks("H", "A", "B", "C");
  s = setTaskFinishBy(s, tid(s, 2), NOW);
  expect(titles3(s)).toEqual(["H", "A", "B|", "C"]);
  s = moveTask(s, tid(s, 1), 1);
  expect(titles3(s)).toEqual(["H", "B", "A|", "C"]);
  s = moveTaskToEdge(s, tid(s, 3), "top");
  expect(titles3(s)).toEqual(["C", "H", "B|", "A"]);
  s = reorderTasks(s, L(s), [tid(s, 3), tid(s, 0), tid(s, 1), tid(s, 2)]);
  expect(titles3(s)).toEqual(["A", "C", "H|", "B"]);
  s = startTask(s, L(s), tid(s, 3), T0);
  expect(titles3(s)).toEqual(["B", "A", "C|", "H"]);
  s = skipTask(s, L(s), T0 + sec(5));
  expect(titles3(s)).toEqual(["A", "C", "H|", "B"]);
});
spec("T3", "supprimer ou mettre de c\xF4t\xE9 la t\xE2che du jalon : il passe \xE0 la pr\xE9c\xE9dente", () => {
  const titles3 = (s2) => tasks(s2).map((t) => t.title + (Number.isFinite(t.finishByMs) ? "|" : ""));
  let s = withTasks("A", "B", "C");
  s = setTaskFinishBy(s, tid(s, 1), NOW);
  expect(titles3(deleteTask(s, tid(s, 1), T0))).toEqual(["A|", "C"]);
  expect(titles3(moveToLater(s, tid(s, 1), T0))).toEqual(["A|", "C"]);
  s = setTaskFinishBy(setTaskFinishBy(s, tid(s, 1), null), tid(s, 0), NOW);
  expect(titles3(deleteTask(s, tid(s, 0), T0))).toEqual(["B", "C"]);
});

// tests/domain/later-and-done.test.ts
spec("D1", "d\xE9prioriser : vers Plus tard, minuteur coup\xE9", () => {
  let s = withTasks("A", "B");
  s = startTask(s, L(s), null, T0);
  s = moveToLater(s, tid(s, 0), T0 + sec(40));
  expect(titles(tasks(s))).toEqual(["B"]);
  expect(s.later[0].spentSec).toBe(40);
  expect(list(s).active).toBeNull();
});
spec("D2", "r\xE9activer dans la liste vis\xE9e, supprimer", () => {
  let { s, l1, l2 } = twoLists();
  s = moveToLater(s, tid(s, 0, l1), T0);
  s = reactivateLater(s, s.later[0].id, l2);
  expect(titles(tasks(s, l2))).toEqual(["Cuire", "A"]);
  s = moveToLater(s, tid(s, 0, l1), T0);
  s = deleteLater(s, s.later[0].id);
  expect(s.later).toHaveLength(0);
});
spec("E1", "historique : r\xE9cent en haut, stats", () => {
  let s = withTasks("A", "B");
  s = startTask(s, L(s), null, T0);
  s = completeTask(s, L(s), T0 + sec(60));
  s = completeTask(s, L(s), T0 + sec(90));
  expect(titles(s.done)).toEqual(["B", "A"]);
  expect(doneStats(s)).toEqual({ count: 2, spentSec: 90, estimatedSec: 3e3 });
});
spec("E2", "rouvrir dans la liste d'origine, ou la liste de repli si supprim\xE9e ; vider", () => {
  let { s, l1, l2 } = twoLists();
  s = completeTask(s, l2, T0, tid(s, 0, l2));
  s = completeTask(s, l1, T0, tid(s, 0, l1));
  s = reopenDone(s, s.done[1].id, l1);
  expect(titles(tasks(s, l2))).toEqual(["Cuire"]);
  expect(tasks(s, l2)[0].completedAtMs).toBe(void 0);
  s = completeTask(s, l2, T0, tid(s, 0, l2));
  s = deleteList(s, l2, T0);
  s = reopenDone(s, s.done[0].id, l1);
  expect(titles(tasks(s, l1))).toEqual(["B", "Cuire"]);
  s = clearDone(s);
  expect(s.done).toHaveLength(0);
});
spec("E3", "isListCleared : liste vid\xE9e par compl\xE9tion", () => {
  let { s, l2 } = twoLists();
  expect(isListCleared(s, l2)).toBe(false);
  s = completeTask(s, l2, T0, tid(s, 0, l2));
  expect(isListCleared(s, l2)).toBe(true);
  expect(isListCleared(createState(), "main")).toBe(false);
});
spec("E4", "termin\xE9es d'une liste, les plus r\xE9centes d'abord", () => {
  let { s, l1, l2 } = twoLists();
  s = completeTask(s, l1, T0, tid(s, 0, l1));
  s = completeTask(s, l2, T0 + 1, tid(s, 0, l2));
  s = completeTask(s, l1, T0 + 2, tid(s, 0, l1));
  expect(titles(doneForList(s, l1))).toEqual(["B", "A"]);
  expect(titles(doneForList(s, l2))).toEqual(["Cuire"]);
});
spec("E4", "r\xE9glage showDone : faux par d\xE9faut, m\xE9moris\xE9", () => {
  expect(createState().settings.showDone).toBe(false);
  const s = updateSettings(createState(), { showDone: true });
  expect(normalizeState(JSON.parse(JSON.stringify(s))).settings.showDone).toBe(true);
});
spec("G11", "historique : termin\xE9es de plus de 120 jours retir\xE9es, notes de plus de 14 jours retir\xE9es, rien \xE0 faire = m\xEAme \xE9tat", () => {
  const DAY2 = 864e5;
  let s = withTasks({ title: "A" });
  const entry = (id, ageDays) => ({ id, title: id, emoji: "\u2705", minutes: 5, spentSec: 60, notes: "mot de passe", completedAtMs: T0 - ageDays * DAY2, listId: L(s), listName: "Ma liste" });
  s = { ...s, done: [entry("recent", 1), entry("vieux", 30), entry("ancien", 200)] };
  const c = compactHistory(s, T0);
  expect(c.done.map((t) => [t.id, t.notes ?? null])).toEqual([["recent", "mot de passe"], ["vieux", null]]);
  expect(compactHistory(c, T0)).toBe(c);
});
spec("G11", "historique trop gros : les plus anciennes entr\xE9es partent jusqu'\xE0 repasser sous la limite", () => {
  let s = withTasks({ title: "A" });
  const notes = "n".repeat(1e3);
  const done = Array.from({ length: 1500 }, (_, i) => ({ id: "d" + i, title: "T" + i, emoji: "\u2705", minutes: 5, spentSec: 60, notes, completedAtMs: T0 - i * 1e3, listId: L(s), listName: "Ma liste" }));
  s = { ...s, done };
  const c = compactHistory(s, T0);
  expect(new TextEncoder().encode(JSON.stringify(c)).length <= DOC_BUDGET_BYTES).toBe(true);
  expect(c.done[0].id).toBe("d0");
  expect(c.done.length < done.length && c.done.length > 500).toBe(true);
  expect(c.lists).toBe(s.lists);
});

// tests/domain/routines.test.ts
spec("F1", "cr\xE9er une routine de z\xE9ro : \xE9tapes valid\xE9es, emojis auto", () => {
  let s = createRoutine(createState(), " Matin ", [
    { title: "Caf\xE9", minutes: 10 },
    { title: "Emails 20m" },
    { title: "  " },
    { title: "Bloc", minutes: 9999, emoji: "\u{1F3AF}" }
  ]);
  expect(s.routines).toHaveLength(1);
  expect(s.routines[0].name).toBe("Matin");
  expect(s.routines[0].items).toEqual([
    { title: "Caf\xE9", emoji: "\u2615", minutes: 10 },
    { title: "Emails", emoji: "\u{1F4E7}", minutes: 20 },
    { title: "Bloc", emoji: "\u{1F3AF}", minutes: 600 }
  ]);
});
spec("F1", "refuse sans nom ou sans \xE9tape valide", () => {
  const s = createState();
  expect(createRoutine(s, "", [{ title: "A" }])).toBe(s);
  expect(createRoutine(s, "R", [{ title: " " }])).toBe(s);
  expect(createRoutine(s, "R", [])).toBe(s);
});
spec("F2", "modifier une routine (nom, \xE9tapes) ; refus si invalide", () => {
  let s = createRoutine(createState(), "R", [{ title: "A" }, { title: "B" }]);
  const id = s.routines[0].id;
  s = updateRoutine(s, id, { name: "R2", items: [{ title: "B", minutes: 5 }, { title: "A", minutes: 7 }] });
  expect(s.routines[0].name).toBe("R2");
  expect(titles(s.routines[0].items)).toEqual(["B", "A"]);
  expect(s.routines[0].id).toBe(id);
  expect(updateRoutine(s, id, { name: "R3", items: [] })).toBe(s);
  expect(updateRoutine(s, "nope", { name: "X", items: [{ title: "A" }] })).toBe(s);
});
spec("F3", "lancer : nouvelle liste nomm\xE9e comme la routine, ouverte, premi\xE8re \xE9tape d\xE9marr\xE9e", () => {
  let s = withTasks("Existant");
  s = startTask(s, L(s), null, T0);
  s = createRoutine(s, "Cuisine", [{ title: "\xC9plucher", minutes: 5 }, { title: "Cuire", minutes: 20 }]);
  const first = L(s);
  s = launchRoutine(s, s.routines[0].id, T0 + min(1));
  expect(s.lists).toHaveLength(2);
  expect(list(s).name).toBe("Cuisine");
  expect(titles(tasks(s))).toEqual(["\xC9plucher", "Cuire"]);
  expect(list(s).active).toEqual({ taskId: tid(s, 0), startedAtMs: T0 + min(1) });
  expect(isRunning(s, first)).toBe(true);
});
spec("F3", "lancer sans d\xE9marrer ; routine inconnue : inchang\xE9", () => {
  let s = createRoutine(createState(), "R", [{ title: "A" }]);
  const t = launchRoutine(s, s.routines[0].id, T0, { start: false });
  expect(list(t).active).toBeNull();
  expect(launchRoutine(s, "nope", T0)).toBe(s);
});
spec("F4", "charger dans une liste : ajouter \xE0 la suite ou remplacer", () => {
  let s = withTasks("A");
  s = createRoutine(s, "R", [{ title: "X" }, { title: "Y" }]);
  const r = s.routines[0].id;
  s = loadRoutine(s, r, L(s), "append");
  expect(titles(tasks(s))).toEqual(["A", "X", "Y"]);
  s = startTask(s, L(s), null, T0);
  s = loadRoutine(s, r, L(s), "replace");
  expect(titles(tasks(s))).toEqual(["X", "Y"]);
  expect(list(s).active).toBeNull();
  expect(new Set(tasks(s).map((t) => t.id)).size).toBe(2);
});
spec("F5", "enregistrer une liste comme routine", () => {
  let s = withTasks({ title: "A", minutes: 5, emoji: "\u2615" }, "B");
  s = saveListAsRoutine(s, L(s), "Matin");
  expect(s.routines[0].items).toEqual([{ title: "A", emoji: "\u2615", minutes: 5 }, { title: "B", emoji: "\u{1F4CC}", minutes: 25 }]);
  const e = createState();
  expect(saveListAsRoutine(e, L(e), "X")).toBe(e);
});
spec("F6", "supprimer une routine", () => {
  let s = createRoutine(createState(), "R", [{ title: "A" }]);
  s = deleteRoutine(s, s.routines[0].id);
  expect(s.routines).toHaveLength(0);
});
spec("F4", "charger une routine en haut : apr\xE8s la t\xE2che en cours, sinon en t\xEAte", () => {
  let s = withTasks("A", "B");
  s = createRoutine(s, "R", [{ title: "X" }, { title: "Y" }]);
  const r = s.routines[0].id;
  let t = loadRoutine(s, r, L(s), "top");
  expect(titles(tasks(t))).toEqual(["X", "Y", "A", "B"]);
  s = startTask(s, L(s), null, T0);
  t = loadRoutine(s, r, L(s), "top");
  expect(titles(tasks(t))).toEqual(["A", "X", "Y", "B"]);
  expect(list(t).active.taskId).toBe(tid(t, 0));
});
spec("F7", "horaire de routine : d\xE9but \u2192 fin estim\xE9e, fin \u2192 d\xE9but au plus tard", () => {
  let s = createRoutine(createState(), "Matin", [{ title: "A", minutes: 45 }, { title: "B", minutes: 30 }], { mode: "start", time: "7:00" });
  expect(s.routines[0].timing).toEqual({ mode: "start", time: "07:00" });
  expect(routineWindow(s.routines[0])).toEqual({ start: "07:00", end: "08:15", totalMin: 75 });
  s = updateRoutine(s, s.routines[0].id, { name: "Matin", items: s.routines[0].items, timing: { mode: "end", time: "09:00" } });
  expect(routineWindow(s.routines[0])).toEqual({ start: "07:45", end: "09:00", totalMin: 75 });
  s = updateRoutine(s, s.routines[0].id, { name: "Matin", items: s.routines[0].items, timing: { mode: "end", time: "0:30" } });
  expect(routineWindow(s.routines[0]).start).toBe("23:15");
  s = updateRoutine(s, s.routines[0].id, { name: "Matin", items: s.routines[0].items, timing: null });
  expect(s.routines[0].timing).toBe(void 0);
  expect(routineWindow(s.routines[0])).toBeNull();
});
spec("F7", "lancer une routine \xAB finir \xE0 \xBB pose l'heure de fin voulue sur la liste", () => {
  let s = createRoutine(createState(), "R", [{ title: "A", minutes: 60 }], { mode: "end", time: "14:45" });
  s = launchRoutine(s, s.routines[0].id, NOW, { start: false });
  expect(list(s).finishByMs).toBe(at(14, 45));
  expect(mins(plan(s, L(s), NOW))).toEqual([45]);
  let t = createRoutine(createState(), "R", [{ title: "A" }], { mode: "end", time: "13:00" });
  t = launchRoutine(t, t.routines[0].id, NOW, { start: false });
  expect(list(t).finishByMs).toBe(void 0);
});
spec("F7", "au lancement : choisir une autre heure de fin, ou aucune", () => {
  let s = createRoutine(createState(), "R", [{ title: "A", minutes: 60 }], { mode: "end", time: "14:45" });
  const a = launchRoutine(s, s.routines[0].id, NOW, { finishByMs: at(14, 30) });
  expect(list(a).finishByMs).toBe(at(14, 30));
  const b = launchRoutine(s, s.routines[0].id, NOW, { finishByMs: null });
  expect(list(b).finishByMs).toBe(void 0);
  const c = launchRoutine(s, s.routines[0].id, NOW, { start: false, finishByMs: null });
  expect(list(c).active).toBe(null);
});

// tests/domain/persistence.test.ts
spec("G2", "un \xE9tat neuf a updatedAtMs = 0", () => {
  expect(createState().updatedAtMs).toBe(0);
});
spec("G3", "m\xEAme version = m\xEAme date et m\xEAme auteur (l'\xE9cho de sa propre \xE9criture est reconnu)", () => {
  const local = stamp(withTasks("A"), 1e3, "moi");
  expect(sameVersion(local, JSON.parse(JSON.stringify(local)))).toBe(true);
  expect(sameVersion(local, stamp(withTasks("B"), 2e3, "x"))).toBe(false);
  expect(sameVersion(local, { ...local, writer: "x" })).toBe(false);
  expect(sameVersion(local, null)).toBe(false);
});
spec("G4", "migre la v2 (liste unique) vers \xAB Ma liste \xBB", () => {
  const v2 = {
    version: 2,
    tasks: [{ id: "t1", emoji: "\u{1F4DD}", title: "Point", minutes: 20, spentSec: 30 }, { id: "t2", title: "Autre", minutes: 5 }],
    active: { taskId: "t2", startedAtMs: 1e3 },
    later: [{ id: "n1", title: "Plus tard", minutes: 5 }],
    done: [{ id: "d1", title: "Fait", minutes: 5, spentSec: 60, completedAtMs: 9 }],
    routines: [{ id: "r1", name: "Matin", items: [{ title: "Caf\xE9", emoji: "\u2615", minutes: 10 }] }],
    settings: { sound: false },
    updatedAtMs: 42
  };
  const s = normalizeState(v2);
  expect(s.version).toBe(3);
  expect(s.lists).toHaveLength(1);
  expect(s.lists[0].name).toBe("Ma liste");
  expect(titles(s.lists[0].tasks)).toEqual(["Autre", "Point"]);
  expect(s.lists[0].active).toEqual({ taskId: "t2", startedAtMs: 1e3 });
  expect(s.lists[0].tasks[1].spentSec).toBe(30);
  expect(titles(s.later)).toEqual(["Plus tard"]);
  expect(s.done[0].listName).toBe("Ma liste");
  expect(s.routines[0].items).toEqual([{ title: "Caf\xE9", emoji: "\u2615", minutes: 10 }]);
  expect(s.settings.sound).toBe(false);
  expect(s.updatedAtMs).toBe(42);
});
spec("G4", "migre la v1 (focus, notNow, presets)", () => {
  const s = normalizeState({
    focus: null,
    notNow: [{ id: "n1", emoji: "\u{1F4E6}", title: "Plus tard", minutes: 5 }],
    presets: [{ id: "p1", name: "Matin", items: [{ emoji: "\u2615", title: "Caf\xE9", minutes: 10 }] }],
    tasks: [{ id: "t1", emoji: "\u{1F4DD}", title: "Point", minutes: 20 }],
    updatedAtMs: 7
  });
  expect(s.lists[0].tasks).toEqual([{ id: "t1", emoji: "\u{1F4DD}", title: "Point", minutes: 20, spentSec: 0 }]);
  expect(titles(s.later)).toEqual(["Plus tard"]);
  expect(s.routines[0].name).toBe("Matin");
  expect(s.settings).toEqual(DEFAULT_SETTINGS);
});
spec("G4", "nettoie les donn\xE9es invalides (ids dupliqu\xE9s entre listes, liste courante inconnue)", () => {
  const s = normalizeState({
    version: 3,
    lists: [
      { id: "a", name: "", tasks: [null, { title: "" }, { id: "x", title: "Ok", minutes: -3 }], active: { taskId: "zz", startedAtMs: 5 } },
      { id: "a", name: "Doublon", tasks: [{ id: "x", title: "M\xEAme id" }] }
    ],
    currentListId: "inconnue",
    settings: { sound: "oui", defaultMinutes: 9999, theme: "fluo" }
  });
  expect(s.lists).toHaveLength(2);
  expect(s.lists[0].name).toBe("Liste 1");
  expect(s.lists[0].id).not.toBe(s.lists[1].id);
  expect(s.lists[0].tasks[0].minutes).toBe(1);
  expect(s.lists[0].tasks[0].id).not.toBe(s.lists[1].tasks[0].id);
  expect(s.lists[0].active).toBeNull();
  expect(s.currentListId).toBe(s.lists[0].id);
  expect(s.settings).toEqual({ ...DEFAULT_SETTINGS, defaultMinutes: 600 });
});
spec("G4", "normalizeState(null) / lists vide donnent un \xE9tat neuf", () => {
  expect(normalizeState(null)).toEqual(createState());
  expect(normalizeState({ version: 3, lists: [] }).lists).toHaveLength(1);
});
spec("G5", "import : texte valide \u2192 \xE9tat normalis\xE9 ; texte invalide \u2192 null", () => {
  const s = withTasks("A");
  const back = importData(JSON.stringify(s));
  expect(titles(back.lists[0].tasks)).toEqual(["A"]);
  expect(importData("pas du json")).toBeNull();
  expect(importData("[1,2]")).toBeNull();
  expect(importData("{}")).toBeNull();
});
spec("G3", "l'\xE9tat distant re\xE7u garde les signaux d\xE9j\xE0 donn\xE9s sur cet appareil", () => {
  let s = withTasks({ title: "A", minutes: 1 }, "B");
  s = startTask(s, L(s), null, T0);
  const fired = checkTimeUp(s, T0 + min(2)).state;
  const remote = stamp(renameList(s, L(s), "Renomm\xE9e"), T0 + min(3), "pc");
  const merged = carryLocalFlags(fired, remote);
  expect(checkTimeUp(merged, T0 + min(3)).fired).toEqual([]);
  expect(list(merged).name).toBe("Renomm\xE9e");
  expect(merged.updatedAtMs).toBe(remote.updatedAtMs);
});
spec("G6", "journal des suppressions : supprimer, plus tard, supprimer une liste", () => {
  let s = withTasks("A", "B", "C");
  const raw = JSON.parse(JSON.stringify(s));
  raw.lists[0].date = "2026-12-05";
  raw.lists[0].tasks[0].source = { kind: "cinepride", ref: "TIGER" };
  s = normalizeState(raw);
  expect(s.trash).toEqual([]);
  s = deleteTask(s, tid(s, 0), T0);
  expect(s.trash.map((x) => [x.title, x.how, x.date, x.deletedAtMs, x.source && x.source.ref])).toEqual([["A", "delete", "2026-12-05", T0, "TIGER"]]);
  s = moveToLater(s, tid(s, 0), T0 + sec(1));
  expect(s.trash[0].how).toBe("later");
  s = createList(s, "Autre");
  s = deleteList(s, "main", T0 + sec(2));
  expect(s.trash.map((x) => x.title)).toEqual(["C", "B", "A"]);
  expect(s.trash[0].how).toBe("list");
  const re = normalizeState(JSON.parse(JSON.stringify(s)));
  expect(re.trash.length).toBe(3);
  const z = withTasks("Z");
  const old = normalizeState({ ...JSON.parse(JSON.stringify(z)), trash: [{ id: "x", title: "Vieux", minutes: 5, deletedAtMs: T0 - 100 * 864e5 }] });
  expect(old.trash.length).toBe(1);
  expect(deleteTask(old, tid(old, 0), T0).trash.map((x) => x.title)).toEqual(["Z"]);
});
spec("G6", "heure de modification du contenu d'une liste (pas du minuteur)", () => {
  let s = withTasks("A", "B");
  let n = stampLists(s, startTask(s, L(s), null, T0), T0);
  expect(list(n).updatedAtMs).toBe(void 0);
  n = stampLists(n, updateTask(n, tid(n, 1), { title: "B2" }), T0 + 5);
  expect(list(n).updatedAtMs).toBe(T0 + 5);
  n = stampLists(n, completeTask(n, L(n), T0 + 9), T0 + 9);
  expect(list(n).updatedAtMs).toBe(T0 + 9);
  const other = createList(n, "X");
  expect(stampLists(n, other, T0 + 20).lists[0].updatedAtMs).toBe(T0 + 9);
});
spec("G9", "chaque modification est dat\xE9e apr\xE8s la version dont elle part (horloge en retard)", () => {
  const base = stamp(withTasks("A"), T0 + min(5), "pc");
  const next = commitStamp(base, deleteTask(base, tid(base, 0), T0), T0, "tel");
  expect(next.updatedAtMs > base.updatedAtMs).toBe(true);
  expect(nextStamp(1e3, 5e3)).toBe(5e3);
  expect(nextStamp(9e3, 5e3)).toBe(9001);
  const renamed = commitStamp(base, updateTask(base, tid(base, 0), { title: "A2" }), T0, "tel");
  expect(list(renamed).updatedAtMs).toBe(renamed.updatedAtMs);
});
spec("G7", "fusion : une liste modifi\xE9e d'un seul c\xF4t\xE9 garde la modification, de chaque c\xF4t\xE9", () => {
  const base = synced();
  const cuisine = byName(base, "Cuisine").id;
  const remote = edit(base, addTask(base, cuisine, { title: "Laver", minutes: 5 }), T0 + 100, "tel");
  const local = edit(base, updateTask(base, tid(base, 1), { title: "B modifi\xE9e" }), T0 + 50, "pc");
  const m = mergeStates(local, remote, base, T0 + 200, "pc");
  expect(titlesIn(m.state, "Ma liste")).toEqual(["A", "B modifi\xE9e"]);
  expect(titlesIn(m.state, "Cuisine")).toEqual(["Cuire", "Laver"]);
  expect(m.conflicts).toEqual([]);
  expect(m.state.updatedAtMs > remote.updatedAtMs).toBe(true);
});
spec("G7", "fusion : appareil r\xE9veill\xE9 p\xE9rim\xE9 \u2014 la journ\xE9e planifi\xE9e ailleurs n'est jamais perdue", () => {
  const base = synced();
  let tel = base;
  for (const id of tasks(tel).map((t) => t.id)) tel = deleteTask(tel, id, T0 + min(60));
  for (const t of ["Plan A", "Plan B", "Plan C"]) tel = addTask(tel, L(tel), { title: t, minutes: 30 });
  tel = edit(base, tel, T0 + min(61), "tel");
  const pc = edit(base, addTask(startTask(base, L(base), null, T0 + min(90)), L(base), { title: "Ajout PC", minutes: 5 }), T0 + min(90), "pc");
  const m = mergeStates(pc, tel, base, T0 + min(91), "pc");
  expect(titlesIn(m.state, "Ma liste")).toEqual(["Plan A", "Plan B", "Plan C", "Ajout PC"]);
  expect(list(m.state).active).toBe(null);
  const pc2 = edit(base, startTask(base, L(base), null, T0 + min(90)), T0 + min(90), "pc");
  const m2 = mergeStates(pc2, tel, base, T0 + min(91), "pc");
  expect(titlesIn(m2.state, "Ma liste")).toEqual(["Plan A", "Plan B", "Plan C"]);
  expect(m2.state.updatedAtMs).toBe(tel.updatedAtMs);
});
spec("G7", "fusion : listes cr\xE9\xE9es, supprim\xE9es d'un c\xF4t\xE9, modifi\xE9es de l'autre", () => {
  const base = synced();
  const cuisine = byName(base, "Cuisine").id;
  let remote = createList(base, "Courses");
  remote = deleteList(remote, cuisine, T0 + 10);
  remote = edit(base, remote, T0 + 10, "tel");
  const local = edit(base, createList(base, "Sport"), T0 + 5, "pc");
  let m = mergeStates(local, remote, base, T0 + 20, "pc");
  expect(m.state.lists.map((l) => l.name).sort()).toEqual(["Courses", "Ma liste", "Sport"]);
  const local2 = edit(base, addTask(base, cuisine, { title: "\xC9plucher" }), T0 + 5, "pc");
  m = mergeStates(local2, remote, base, T0 + 20, "pc");
  expect(titlesIn(m.state, "Cuisine")).toEqual(["Cuire", "\xC9plucher"]);
  const local3 = edit(base, deleteList(base, cuisine, T0 + 5), T0 + 5, "pc");
  const remote3 = edit(base, addTask(base, L(base), { title: "C" }), T0 + 10, "tel");
  expect(mergeStates(local3, remote3, base, T0 + 20, "pc").state.lists.some((l) => l.id === cuisine)).toBe(false);
  const remote4 = edit(base, addTask(base, cuisine, { title: "Servir" }), T0 + 10, "tel");
  expect(titlesIn(mergeStates(local3, remote4, base, T0 + 20, "pc").state, "Cuisine")).toEqual(["Cuire", "Servir"]);
});
spec("G7", "fusion : termin\xE9es, suppressions et requ\xEAtes r\xE9unies ; routines et r\xE9glages d'un seul c\xF4t\xE9 gard\xE9s", () => {
  const base = synced();
  let remote = completeTask(startTask(base, L(base), null, T0), L(base), T0 + 10);
  remote = { ...remote, requests: [{ id: "r1", atMs: T0 + 10, result: "{}" }] };
  remote = edit(base, remote, T0 + 10, "tel");
  const cuisine = byName(base, "Cuisine").id;
  let local = deleteTask(base, tasks(base, cuisine)[0].id, T0 + 5);
  local = createRoutine(local, "Soir", [{ title: "Lire", minutes: 10 }]);
  local = updateSettings(local, { theme: "dark" });
  local = edit(base, local, T0 + 5, "pc");
  const m = mergeStates(local, remote, base, T0 + 20, "pc").state;
  expect(m.done.map((t) => t.title)).toEqual(["A"]);
  expect(m.trash.map((t) => t.title)).toContain("Cuire");
  expect(m.requests.map((r) => r.id)).toEqual(["r1"]);
  expect(m.routines.map((r) => r.name)).toContain("Soir");
  expect(m.settings.theme).toBe("dark");
  expect(titlesIn(m, "Ma liste")).toEqual(["B"]);
  expect(titlesIn(m, "Cuisine")).toEqual([]);
});
spec("G7", "fusion sans version connue : le serveur l'emporte, les t\xE2ches cr\xE9\xE9es ici sont gard\xE9es", () => {
  const remote = commitStamp(createState(), withTasks("Serveur"), T0 + 10, "tel");
  const local = commitStamp(createState(), createList(withTasks("Ici"), "Perso"), T0, "pc");
  const m = mergeStates(local, remote, null, T0 + 20, "pc").state;
  expect(titlesIn(m, "Ma liste")).toEqual(["Serveur", "Ici"]);
  expect(m.lists.map((l) => l.name)).toContain("Perso");
});
spec("G7", "fusion t\xE2che par t\xE2che : chaque champ modifi\xE9 d'un seul c\xF4t\xE9 est gard\xE9 ; m\xEAme champ des deux c\xF4t\xE9s : le serveur", () => {
  const base = synced();
  const b = tid(base, 1);
  const tel = edit(base, updateTask(base, b, { title: "B renomm\xE9e" }), T0 + 10, "tel");
  const pc = edit(base, updateTask(base, b, { minutes: 45, notes: "lien" }), T0 + 20, "pc");
  let m = mergeStates(pc, tel, base, T0 + 30, "pc");
  const t = tasks(m.state)[1];
  expect([t.title, t.minutes, t.notes]).toEqual(["B renomm\xE9e", 45, "lien"]);
  expect(m.conflicts).toEqual([]);
  const pc2 = edit(base, updateTask(base, b, { title: "B du PC" }), T0 + 20, "pc");
  m = mergeStates(pc2, tel, base, T0 + 30, "pc");
  expect(tasks(m.state)[1].title).toBe("B renomm\xE9e");
  expect(m.conflicts).toEqual(["Ma liste"]);
});
spec("G7", "fusion : une t\xE2che supprim\xE9e d'un c\xF4t\xE9 le reste, m\xEAme modifi\xE9e de l'autre (y compris sans journal)", () => {
  const base = synced();
  const [a, b] = [tid(base, 0), tid(base, 1)];
  const tel = edit(base, { ...base, lists: base.lists.map((l, i) => i === 0 ? { ...l, tasks: l.tasks.filter((t) => t.id !== b) } : l) }, T0 + 10, "tel");
  let pc = startTask(base, L(base), b, T0 + 20);
  pc = edit(base, pauseTask(pc, L(pc), T0 + min(5)), T0 + min(5), "pc");
  const m = mergeStates(pc, tel, base, T0 + min(6), "pc");
  expect(titlesIn(m.state, "Ma liste")).toEqual(["A"]);
  expect(tasks(m.state)[0].id).toBe(a);
  const pc2 = edit(base, deleteTask(base, b, T0 + 5), T0 + 5, "pc");
  const tel2 = edit(base, updateTask(base, b, { title: "B2" }), T0 + 10, "tel");
  expect(titlesIn(mergeStates(pc2, tel2, base, T0 + 20, "pc").state, "Ma liste")).toEqual(["A"]);
});
spec("G7", "fusion : ordre du c\xF4t\xE9 qui a r\xE9ordonn\xE9, ajouts \xE0 leur place ; r\xE9glages champ par champ", () => {
  const base = synced();
  const [a, b] = [tid(base, 0), tid(base, 1)];
  const pc = edit(base, moveTask(base, b, -1), T0 + 10, "pc");
  let tel = addTask(base, L(base), { title: "C", minutes: 5 });
  tel = updateSettings(tel, { sound: false });
  tel = edit(base, tel, T0 + 20, "tel");
  const pcS = edit(pc, updateSettings(pc, { theme: "dark" }), T0 + 30, "pc");
  const m = mergeStates(pcS, tel, base, T0 + 40, "pc").state;
  expect(titlesIn(m, "Ma liste")).toEqual(["B", "A", "C"]);
  expect([m.settings.theme, m.settings.sound]).toEqual(["dark", false]);
  expect(tasks(m).map((t) => t.id).slice(0, 2)).toEqual([b, a]);
});

// src/infrastructure/firebase-config.ts
var KEYS = ["apiKey", "authDomain", "projectId", "storageBucket", "messagingSenderId", "appId", "measurementId", "databaseURL"];
function parseFirebaseConfig(text) {
  const str = String(text ?? "");
  let cfg = null;
  try {
    const j = JSON.parse(str);
    if (j && typeof j === "object" && !Array.isArray(j)) cfg = Object.fromEntries(KEYS.filter((k) => typeof j[k] === "string").map((k) => [k, j[k]]));
  } catch {
  }
  if (!cfg) {
    cfg = {};
    const re = /\b(apiKey|authDomain|projectId|storageBucket|messagingSenderId|appId|measurementId|databaseURL)\s*:\s*["'`]([^"'`]+)["'`]/g;
    let m;
    while (m = re.exec(str)) cfg[m[1]] = m[2];
  }
  return cfg.apiKey && cfg.projectId ? cfg : null;
}

// tests/domain/alarms.test.ts
spec("N1", "alarmes : fin de la t\xE2che en cours de chaque liste qui tourne", () => {
  let { s, l1, l2 } = twoLists();
  expect(upcomingAlarms(s, T0)).toEqual([]);
  s = startTask(s, l1, null, T0);
  s = startTask(s, l2, null, T0 + min(1));
  const al = upcomingAlarms(s, T0 + min(2));
  expect(al.map((a) => [a.listName, a.title, (a.atMs - T0) / 6e4])).toEqual([["Ma liste", "A", 10], ["Cuisine", "Cuire", 6]]);
  expect(al[0].id).toBe(upcomingAlarms(s, T0 + min(3))[0].id);
  expect(Number.isInteger(al[0].id) && al[0].id > 0).toBe(true);
});
spec("N1", "alarmes : rien pour une liste en pause ou une t\xE2che d\xE9j\xE0 d\xE9pass\xE9e", () => {
  let s = withTasks({ title: "A", minutes: 1 }, "B");
  s = startTask(s, L(s), null, T0);
  expect(upcomingAlarms(s, T0 + min(2))).toEqual([]);
  s = pauseTask(s, L(s), T0 + sec(10));
  expect(upcomingAlarms(s, T0 + sec(20))).toEqual([]);
});
spec("N1", "alarmes : avec le passage automatique, une alarme par t\xE2che \xE0 venir", () => {
  let s = updateSettings(withTasks({ title: "A", minutes: 10 }, { title: "B", minutes: 5 }, { title: "C", minutes: 5 }), { autoAdvance: true });
  s = startTask(s, L(s), null, T0);
  const al = upcomingAlarms(s, T0 + min(4));
  expect(al.map((a) => [a.title, (a.atMs - T0) / 6e4])).toEqual([["A", 10], ["B", 15], ["C", 20]]);
  expect(new Set(al.map((a) => a.id)).size).toBe(3);
});
spec("S1", "configuration Firebase coll\xE9e depuis la console", () => {
  const snippet = `// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
const firebaseConfig = {
  apiKey: "AIzaSyB-test_123",
  authDomain: "mon-sablier.firebaseapp.com",
  projectId: "mon-sablier",
  storageBucket: "mon-sablier.firebasestorage.app",
  messagingSenderId: "1234567890",
  appId: "1:1234567890:web:abcdef"
};
const app = initializeApp(firebaseConfig);`;
  expect(parseFirebaseConfig(snippet)).toEqual({
    apiKey: "AIzaSyB-test_123",
    authDomain: "mon-sablier.firebaseapp.com",
    projectId: "mon-sablier",
    storageBucket: "mon-sablier.firebasestorage.app",
    messagingSenderId: "1234567890",
    appId: "1:1234567890:web:abcdef"
  });
  expect(parseFirebaseConfig('{"apiKey":"k","projectId":"p","appId":"a"}')).toEqual({ apiKey: "k", projectId: "p", appId: "a" });
  expect(parseFirebaseConfig("apiKey: 'k', projectId: 'p'")).toEqual({ apiKey: "k", projectId: "p" });
  expect(parseFirebaseConfig("bonjour")).toBeNull();
  expect(parseFirebaseConfig('{ apiKey: "k" }')).toBeNull();
});
spec("N2", "alarmes seulement pour les t\xE2ches d\xE9marr\xE9es sur cet appareil", () => {
  let { s, l1, l2 } = twoLists();
  s = startTask(s, l1, null, T0);
  s = startTask(s, l2, null, T0);
  s = markStartedBy(s, l1, "tel");
  s = markStartedBy(s, l2, "pc");
  expect(upcomingAlarms(s, T0, { deviceId: "tel", onlyMine: true }).map((a) => a.listName)).toEqual(["Ma liste"]);
  expect(upcomingAlarms(s, T0).length).toBe(2);
  s = completeTask(s, l1, T0 + min(1));
  expect(getList(s, l1).active.startedBy).toBe("tel");
  const re = normalizeState(JSON.parse(JSON.stringify(s)));
  expect(getList(re, l1).active.startedBy).toBe("tel");
});
spec("N3", "notification \xAB minuteur en cours \xBB : t\xE2che qui finit le plus t\xF4t, fin exacte", () => {
  let { s, l1, l2 } = twoLists();
  expect(ongoingInfo(s, T0)).toBe(null);
  s = startTask(s, l1, null, T0);
  s = startTask(s, l2, null, T0 + min(1));
  const o = ongoingInfo(s, T0 + min(2));
  expect(o.listId).toBe(l2);
  expect(o.title.endsWith("Cuire")).toBe(true);
  expect(o.text).toBe("Cuisine \xB7 +1 autre liste");
  expect(o.endAtMs).toBe(T0 + min(6));
  expect(ongoingInfo(s, T0 + min(3)).endAtMs).toBe(o.endAtMs);
  s = pauseTask(s, l2, T0 + min(3));
  expect(ongoingInfo(s, T0 + min(3)).listId).toBe(l1);
  expect(ongoingInfo(s, T0 + min(3)).text).toBe("Ma liste");
  s = pauseTask(s, l1, T0 + min(3));
  expect(ongoingInfo(s, T0 + min(3))).toBe(null);
});

// src/ui/game-icons.ts
var GAME_ICONS = {
  mail: '<rect class="f-w" x="6" y="12" width="36" height="25" rx="5"/><path class="ln" d="M8 15l16 11 16-11"/><circle class="f-r" cx="24" cy="26" r="3.6"/><path class="hl" d="M10 16.5v-0"/>',
  calendar: '<rect class="f-w" x="7" y="10" width="34" height="31" rx="6"/><path class="f-r" d="M7 16a6 6 0 0 1 6-6h22a6 6 0 0 1 6 6v3H7z"/><path class="ln" d="M16 6v7M32 6v7"/><rect class="f-y" x="26" y="26" width="8" height="8" rx="2"/><path class="ln" d="M14 26h5M14 33h5"/><path class="hl" d="M11 15.5h4"/>',
  phone: '<rect class="f-b" x="13" y="4" width="22" height="40" rx="6"/><rect class="f-l" x="17" y="9" width="14" height="25" rx="2.5"/><circle class="f-w" cx="24" cy="39" r="2"/><path class="hl" d="M20 12.5v6"/>',
  video: '<rect class="f-p" x="5" y="14" width="27" height="21" rx="6"/><path class="f-p" d="M32 21l10-6v19l-10-6z"/><circle class="f-r" cx="13" cy="21" r="2.6"/><path class="hl" d="M10 29h6"/>',
  chart: '<rect class="f-w" x="6" y="7" width="36" height="27" rx="4"/><path class="ln" d="M16 34l-4 9M32 34l4 9"/><rect class="f-t" x="12" y="21" width="6" height="8" rx="1.5"/><rect class="f-y" x="21" y="15" width="6" height="14" rx="1.5"/><rect class="f-r" x="30" y="11" width="6" height="18" rx="1.5"/>',
  laptop: '<rect class="f-d" x="10" y="9" width="28" height="21" rx="3.5"/><path class="f-s" d="M5 33h38l-3 6H8z"/><path class="ln f-none" d="M15 16l-3 3 3 3M20 23h6" style="stroke:var(--gi-g)"/><path class="hl" d="M14 13h5"/>',
  palette: '<path class="f-c" d="M24 6C13 6 5 13.5 5 23.5S12.5 42 22 42c4 0 5-2.5 4-5s0-5 4-5h5c4.5 0 8-3 8-8C43 13 34.5 6 24 6z"/><circle class="f-r" cx="15" cy="20" r="3.4"/><circle class="f-y" cx="23" cy="14" r="3.4"/><circle class="f-b" cx="32" cy="17" r="3.4"/><circle class="f-g" cx="14" cy="30" r="3.4"/>',
  pencil: '<rect class="f-w" x="9" y="7" width="24" height="32" rx="4"/><path class="ln" d="M14 15h12M14 21h12M14 27h7"/><path class="f-y" d="M37 16l5 5-15 15-6.5 1.5L22 31z"/><path class="f-k" d="M37 16l2.5-2.5a2.5 2.5 0 0 1 3.5 0l1.5 1.5a2.5 2.5 0 0 1 0 3.5L42 21z"/>',
  book: '<path class="f-w" d="M24 12c-5-3-11-4-18-3v28c7-1 13 0 18 3 5-3 11-4 18-3V9c-7-1-13 0-18 3z"/><path class="ln" d="M24 12v28"/><path class="ln" d="M11 16c3.5-.3 6.5.2 9 1.3M11 22c3.5-.3 6.5.2 9 1.3M28 17.3c2.5-1.1 5.5-1.6 9-1.3"/><path class="f-b" d="M6 37c7-1 13 0 18 3 5-3 11-4 18-3v4c-7-1-13 0-18 3-5-3-11-4-18-3z"/>',
  folder: '<path class="f-o" d="M5 14a4 4 0 0 1 4-4h9l4 4h17a4 4 0 0 1 4 4v18a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4z"/><rect class="f-w" x="12" y="15" width="22" height="12" rx="2"/><path class="f-y" d="M5 21h38v15a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4z"/><path class="hl" d="M9 25h6"/>',
  money: '<rect class="f-g" x="5" y="11" width="30" height="19" rx="4"/><circle class="f-w ns" cx="20" cy="20.5" r="4.5"/><circle class="f-y" cx="32" cy="30" r="11"/><circle class="ln" cx="32" cy="30" r="6.5"/><path class="hl" d="M25.5 25a7.5 7.5 0 0 1 4-3.5"/>',
  cap: '<path class="f-d" d="M24 9L3 18l21 9 21-9z"/><path class="f-d" d="M12 22v9c0 3 5 6 12 6s12-3 12-6v-9l-12 5z"/><path class="ln" d="M24 18l13 5v11" style="stroke:var(--gi-y)"/><circle class="f-y" cx="37" cy="36" r="2.6"/>',
  broom: '<path class="ln" d="M36 5L24 24" style="stroke-width:5;stroke:var(--gi-line)"/><path class="ln" d="M36 5L24 24" style="stroke-width:2;stroke:var(--gi-n)"/><path class="f-y" d="M20 21l10 6-4 16c-6-1-14-6-17-12z"/><path class="f-r" d="M20 21l10 6-1.6 4.5-11-6.5z"/><path class="ln" d="M16 30l-3 4M21 33l-3 6M25.5 35l-2 7"/>',
  laundry: '<rect class="f-w" x="8" y="5" width="32" height="38" rx="6"/><path class="ln" d="M8 13h32"/><circle class="f-r" cx="14" cy="9" r="1.6"/><circle class="f-s" cx="24" cy="28" r="10.5"/><path class="f-b" d="M14 30c3-2 6 1.5 10 0s7-2.5 10 0c-.5 5.5-5 9-10 9s-9.5-3.5-10-9z"/><path class="hl" d="M18 23a7.5 7.5 0 0 1 5-3.5"/>',
  pan: '<path class="ln" d="M33 27h12" style="stroke-width:7"/><path class="ln" d="M33 27h12" style="stroke-width:3;stroke:var(--gi-n)"/><circle class="f-d" cx="19" cy="27" r="15"/><path class="f-w" d="M9 26c0-6 5-10 10-9.5 3.5.4 4 3 7.5 4.3s3.5 6 .5 8.5-5.5.8-8.5 3.6-7.5 2-9-1.6-.5-2.8-.5-5.3z"/><circle class="f-y" cx="18.5" cy="26.5" r="4.2"/><path class="hl" d="M8.5 19a12 12 0 0 1 5-4.5"/>',
  plate: '<circle class="f-w" cx="24" cy="25" r="14"/><circle class="ln" cx="24" cy="25" r="9"/><path class="f-g" d="M18.5 23.5c2-4 7-5 10-2-3 3-7 4-10 2z"/><circle class="f-r" cx="27" cy="28.5" r="3"/><path class="ln" d="M4 8v7a3 3 0 0 0 6 0V8M7 8v34"/><path class="f-s" d="M44 8c-3.5 2-4.5 8-4.5 13H44v21"/>',
  cart: '<path class="ln" d="M3 8h6l5 22h24"/><path class="f-b" d="M11 13h32l-4 13H14z"/><circle class="f-d" cx="17" cy="37" r="3.6"/><circle class="f-d" cx="35" cy="37" r="3.6"/><circle class="f-g" cx="21" cy="10" r="4.5"/><rect class="f-o" x="27" y="5" width="9" height="9" rx="2"/><path class="hl" d="M15 17h7"/>',
  plant: '<path class="ln" d="M24 30V16"/><path class="f-g" d="M24 22c-1-8-7-12-15-11 0 8 6 12 15 11z"/><path class="f-t" d="M24 18c1-7 6-11 14-10 0 7-5 11-14 10z"/><path class="f-o" d="M11 29h26l-3 14H14z"/><path class="f-o" d="M9 26h30v5H9z"/><path class="hl" d="M14 34l1 5"/>',
  wrench: '<path class="f-s" d="M30 5a9 9 0 0 0-8.5 12L6 32.5a3.5 3.5 0 0 0 5 5L26.5 22A9 9 0 0 0 38.5 13l-5.5 5-5-1-1-5 5-5.5A9 9 0 0 0 30 5z"/><path class="f-y" d="M33 29l9 9-4.5 4.5-9-9z"/><path class="f-s" d="M20 21l9 9-4 4-9-9z"/><circle class="f-w ns" cx="9" cy="35" r="1.4"/>',
  paw: '<path class="f-n" d="M24 24c6 0 11 6 11 11 0 4-3 6-6 5.5-2.5-.4-3-1.5-5-1.5s-2.5 1.1-5 1.5c-3 .5-6-1.5-6-5.5 0-5 5-11 11-11z"/><ellipse class="f-n" cx="11" cy="21" rx="4" ry="5"/><ellipse class="f-n" cx="19" cy="12" rx="4" ry="5.3"/><ellipse class="f-n" cx="29" cy="12" rx="4" ry="5.3"/><ellipse class="f-n" cx="37" cy="21" rx="4" ry="5"/><path class="hl" d="M18 30a6 6 0 0 1 3-3"/>',
  rabbit: '<path class="f-w" d="M15 22C11 14 11 5 15 4s7 8 7 16M33 22c4-8 4-17 0-18s-7 8-7 16"/><path class="f-k ns" d="M15.5 9c1-2.5 3-1 3.5 3l.5 6M32.5 9c-1-2.5-3-1-3.5 3l-.5 6"/><ellipse class="f-w" cx="24" cy="31" rx="15" ry="12.5"/><circle class="f-d ns" cx="18" cy="29" r="2"/><circle class="f-d ns" cx="30" cy="29" r="2"/><path class="f-k" d="M22 33.5h4l-2 2z"/><circle class="f-k ns" cx="13.5" cy="35" r="2.3" style="opacity:.6"/><circle class="f-k ns" cx="34.5" cy="35" r="2.3" style="opacity:.6"/>',
  people: '<circle class="f-c" cx="16" cy="16" r="6"/><path class="f-b" d="M5 41c0-8 5-14 11-14s11 6 11 14z"/><circle class="f-c" cx="32" cy="18" r="5.5"/><path class="f-k" d="M22 41c0-7 4.5-12.5 10-12.5S42 34 42 41z"/><path class="f-r" d="M24 10c-2-3-6-1-4 2l4 3.5 4-3.5c2-3-2-5-4-2z"/>',
  dumbbell: '<path class="f-s" d="M14 21h20v6H14z"/><rect class="f-r" x="6" y="12" width="8" height="24" rx="3"/><rect class="f-r" x="34" y="12" width="8" height="24" rx="3"/><rect class="f-d" x="2" y="17" width="4" height="14" rx="1.5"/><rect class="f-d" x="42" y="17" width="4" height="14" rx="1.5"/><path class="hl" d="M9 16v6"/>',
  lotus: '<path class="f-k" d="M24 8c5 5 6 13 0 22-6-9-5-17 0-22z"/><path class="f-k" d="M9 16c6 0 12 5 15 14-9 1-15-5-15-14zM39 16c-6 0-12 5-15 14 9 1 15-5 15-14z"/><path class="f-p" d="M4 27c6-1 13 1 20 3-7 4-15 4-20-3zM44 27c-6-1-13 1-20 3 7 4 15 4 20-3z"/><path class="ln" d="M8 39c5-2 10 2 16 0s11-2 16 0" style="stroke:var(--gi-b)"/>',
  health: '<path class="ln" d="M18 12V8a3 3 0 0 1 3-3h6a3 3 0 0 1 3 3v4"/><rect class="f-t" x="5" y="12" width="38" height="29" rx="6"/><path class="f-w" d="M20.5 18h7v6h6v7h-6v6h-7v-6h-6v-7h6z"/><path class="hl" d="M9 17v6"/>',
  pill: '<g transform="rotate(-40 24 24)"><path class="f-r" d="M24 13H16a11 11 0 0 0 0 22h8z"/><path class="f-w" d="M24 13h8a11 11 0 0 1 0 22h-8z"/><path class="hl" d="M12 19.5a6 6 0 0 1 5-2.5"/></g>',
  sleep: '<path class="f-n" d="M5 16v26M43 30v12"/><rect class="f-n" x="3" y="14" width="5" height="20" rx="2"/><path class="f-b" d="M8 28h35v8H8z"/><rect class="f-w" x="10" y="21" width="11" height="7" rx="3.5"/><path class="f-l" d="M21 24h18a4 4 0 0 1 4 4H21z"/><path class="ln" d="M28 6h7l-7 8h7M38 15h4l-4 4h4"/>',
  coffee: '<path class="f-w" d="M8 17h26v13a9 9 0 0 1-9 9h-8a9 9 0 0 1-9-9z"/><path class="ln" d="M34 21h3a5 5 0 0 1 0 10h-3"/><path class="f-n ns" d="M10.5 20h21v4h-21z"/><path class="ln" d="M16 5c-2 2.5 2 4 0 7M24 5c-2 2.5 2 4 0 7" style="stroke:var(--gi-s)"/><path class="ln" d="M6 43h30"/>',
  sneaker: '<path class="f-r" d="M4 31c0-6 2-14 6-17 3 3 8 4 11 3l4 7c5 1 15 3 18 8v3H4z"/><path class="f-w" d="M4 33h39v4a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3z"/><path class="ln" d="M14 19l3 3M17 16l3 3" style="stroke:var(--gi-w)"/><path class="hl" d="M30 27h6"/>',
  suitcase: '<path class="ln" d="M18 12V8a3 3 0 0 1 3-3h6a3 3 0 0 1 3 3v4"/><rect class="f-o" x="6" y="12" width="36" height="28" rx="6"/><path class="ln" d="M15 12v28M33 12v28"/><circle class="f-b ns" cx="24" cy="24" r="3.5"/><circle class="f-d" cx="12" cy="42" r="2"/><circle class="f-d" cx="36" cy="42" r="2"/>',
  car: '<path class="f-r" d="M4 31v-5c0-2 1.5-3.5 3.5-4l5-1 5-7c1-1.4 2.5-2 4-2h8c2 0 3.5.8 4.5 2.4L38 21l4 1.5c1.3.6 2 1.8 2 3.2V31a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3z"/><path class="f-l" d="M17 21l3.5-5c.5-.6 1-.9 1.8-.9H25V21zM28 21v-5.9h3c.8 0 1.4.3 1.8 1L36 21z"/><circle class="f-d" cx="14" cy="34" r="5"/><circle class="f-d" cx="34" cy="34" r="5"/><circle class="f-s ns" cx="14" cy="34" r="1.8"/><circle class="f-s ns" cx="34" cy="34" r="1.8"/>',
  fuel: '<rect class="f-r" x="7" y="7" width="22" height="35" rx="4"/><rect class="f-w" x="11" y="12" width="14" height="9" rx="2"/><path class="ln" d="M4 42h28"/><path class="ln" d="M29 16h4a4 4 0 0 1 4 4v14a3 3 0 0 0 6 0V18l-4-5"/><path class="hl" d="M11 27v8"/>',
  train: '<rect class="f-b" x="10" y="5" width="28" height="32" rx="8"/><rect class="f-l" x="14" y="10" width="20" height="11" rx="3"/><circle class="f-y" cx="17" cy="29" r="2.6"/><circle class="f-y" cx="31" cy="29" r="2.6"/><path class="ln" d="M15 37l-5 6M33 37l5 6M12 43h24"/>',
  gift: '<rect class="f-r" x="7" y="19" width="34" height="23" rx="3"/><rect class="f-r" x="5" y="13" width="38" height="8" rx="3"/><path class="f-y" d="M21 13h6v29h-6z"/><path class="f-y" d="M24 13c-3-6-10-8-11-4s5 4 11 4zM24 13c3-6 10-8 11-4s-5 4-11 4z"/>',
  balloon: '<path class="ln" d="M17 30c-1 4 2 6 0 13M32 33c1 3-2 6 0 10"/><ellipse class="f-k" cx="17" cy="17" rx="10" ry="12"/><ellipse class="f-y" cx="32" cy="21" rx="9" ry="11"/><path class="hl" d="M12 13a5 5 0 0 1 3-4M28 17a4 4 0 0 1 2.5-3.5"/>',
  piano: '<rect class="f-d" x="4" y="12" width="40" height="27" rx="4"/><rect class="f-w" x="7" y="21" width="34" height="15" rx="1.5"/><path class="ln" d="M13.8 21v15M20.6 21v15M27.4 21v15M34.2 21v15"/><path class="f-d ns" d="M12 21h3.6v8H12zM18.8 21h3.6v8h-3.6zM32.4 21H36v8h-3.6z"/><path class="hl" d="M9 16.5h8"/>',
  note: '<path class="f-p" d="M17 33a5 5 0 1 1-5-5h5zM39 29a5 5 0 1 1-5-5h5z"/><path class="ln" d="M17 33V12l22-5v22"/><path class="f-p" d="M17 12l22-5v6l-22 5z"/>',
  box: '<path class="f-o" d="M6 16l18-8 18 8v20l-18 8-18-8z"/><path class="ln" d="M6 16l18 8 18-8M24 24v20"/><path class="f-y" d="M15 12l18 8v6l-4 2v-6L11 14z"/>',
  bag: '<path class="ln" d="M17 18v-5a7 7 0 0 1 14 0v5"/><path class="f-k" d="M8 16h32l-2 25H10z"/><path class="ln" d="M17 18v3M31 18v3"/><path class="hl" d="M13 22l-.5 9"/>',
  pawn: '<circle class="f-d" cx="24" cy="12" r="6"/><path class="f-d" d="M18 21h12l-2 4c3 5 4 9 4 12H16c0-3 1-7 4-12z"/><rect class="f-d" x="11" y="36" width="26" height="6" rx="2.5"/><path class="hl" d="M21 10a3 3 0 0 1 2-2" style="stroke-opacity:.9"/>',
  lipstick: '<path class="f-r" d="M19 17V9c0-2 2-4 6-5 3 1 4 2 4 4v9z"/><rect class="f-y" x="17" y="17" width="14" height="6" rx="1.5"/><rect class="f-d" x="15" y="23" width="18" height="20" rx="3"/><path class="hl" d="M22 10v5"/>',
  clapper: '<rect class="f-d" x="5" y="20" width="38" height="22" rx="4"/><path class="f-w" d="M5 13l36-7 1.2 6.5-36 7z"/><path class="ln" d="M12 11.5l4 6.5M21 9.7l4 6.5M30 8l4 6.5" /><path class="ln" d="M5 25h38" style="stroke:var(--gi-w)"/><path class="hl" d="M10 31v6"/>',
  shower: '<path class="ln" d="M10 42V12a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v3"/><path class="f-s" d="M17 20a9 6 0 0 1 18 0z"/><path class="f-b" d="M19 26l-2 4M26 26v5M33 26l2 4M22 33l-1.5 4M30 33l1.5 4" style="stroke:var(--gi-b);stroke-width:3"/>',
  toothbrush: '<path class="f-b" d="M8 41l20-20 4 4-20 20a2.8 2.8 0 0 1-4-4z"/><path class="f-w" d="M27 18l6-6 7 7-6 6z"/><path class="ln" d="M31 14l7 7M33.5 11.5l7 7" style="stroke-width:1.6"/><path class="f-t" d="M35 5c3 0 5 2 5 4-2 0-4 0-5-1z"/>',
  trash: '<path class="f-g" d="M10 15h28l-3 27H13z"/><rect class="f-g" x="7" y="10" width="34" height="6" rx="2.5"/><path class="ln" d="M20 6h8v4"/><path class="ln" d="M19 21v15M24 21v15M29 21v15"/>',
  water: '<path class="f-w" d="M11 8h26l-3 33H14z"/><path class="f-l" d="M12.4 21c4-2 8 2 12 0s8-2 11.2 0L34 41H14z"/><path class="hl" d="M16 26l1 10"/>',
  gamepad: '<path class="f-p" d="M14 13h20c6 0 9 6 10 13s-1 12-5 12c-3 0-5-4-7-6H16c-2 2-4 6-7 6-4 0-6-5-5-12s4-13 10-13z"/><path class="ln" d="M15 20v8M11 24h8" style="stroke:var(--gi-w);stroke-width:3"/><circle class="f-y ns" cx="32" cy="21" r="2.4"/><circle class="f-r ns" cx="36.5" cy="25.5" r="2.4"/><circle class="f-g ns" cx="27.5" cy="25.5" r="2.4"/>',
  bulb: '<path class="f-y" d="M24 5a13 13 0 0 0-8 23c1.5 1.3 2.5 3 2.5 5h11c0-2 1-3.7 2.5-5A13 13 0 0 0 24 5z"/><rect class="f-s" x="18" y="33" width="12" height="5" rx="1.5"/><path class="ln" d="M20 42h8"/><path class="hl" d="M17 15a8 8 0 0 1 5-4"/>',
  clock: '<path class="f-r" d="M9 13a6 6 0 0 1 9-5zM39 13a6 6 0 0 0-9-5z"/><path class="ln" d="M14 40l-3 4M34 40l3 4"/><circle class="f-r" cx="24" cy="26" r="16"/><circle class="f-w" cx="24" cy="26" r="11.5"/><path class="ln" d="M24 19v7l5 3"/>',
  sun: '<path class="ln" d="M24 3v5M24 40v5M3 24h5M40 24h5M9 9l3.5 3.5M35.5 35.5L39 39M9 39l3.5-3.5M35.5 12.5L39 9" style="stroke:var(--gi-o);stroke-width:3.4"/><circle class="f-y" cx="24" cy="24" r="10.5"/><path class="hl" d="M18.5 21a6 6 0 0 1 3.5-3.5"/>',
  moon: '<path class="f-y" d="M30 6a17 17 0 1 0 12 25A14 14 0 0 1 30 6z"/><path class="f-w" d="M38 9l1 2.5 2.5 1-2.5 1-1 2.5-1-2.5-2.5-1 2.5-1zM42 19l.7 1.6 1.6.7-1.6.7-.7 1.6-.7-1.6-1.6-.7 1.6-.7z" style="stroke-width:1.2"/><path class="hl" d="M13 20a12 12 0 0 1 5-6"/>',
  heart: '<path class="f-r" d="M24 41C10 31 5 24 5 17a9.5 9.5 0 0 1 19-3 9.5 9.5 0 0 1 19 3c0 7-5 14-19 24z"/><path class="hl" d="M11 15.5a5 5 0 0 1 4-3"/>',
  bubble: '<path class="f-w" d="M8 9h32a4 4 0 0 1 4 4v18a4 4 0 0 1-4 4H22l-9 7v-7H8a4 4 0 0 1-4-4V13a4 4 0 0 1 4-4z"/><circle class="f-b ns" cx="15" cy="22" r="2.6"/><circle class="f-b ns" cx="24" cy="22" r="2.6"/><circle class="f-b ns" cx="33" cy="22" r="2.6"/>',
  house: '<path class="f-y" d="M9 22h30v19H9z"/><path class="f-r" d="M4 24L24 7l20 17-3.5 3L24 13 7.5 27z"/><rect class="f-b" x="20" y="29" width="8" height="12" rx="1.5"/><rect class="f-l" x="12" y="27" width="5" height="5" rx="1"/><rect class="f-l" x="31" y="27" width="5" height="5" rx="1"/>',
  star: '<path class="f-y" d="M24 4l5.8 12.6 13.7 1.5-10.2 9.3 2.9 13.5L24 34l-12.2 6.9 2.9-13.5L4.5 18.1l13.7-1.5z"/><path class="hl" d="M18.5 21.5l2-1"/>',
  pin: '<path class="ln" d="M24 30v14" style="stroke-width:3"/><path class="f-r" d="M15 5h18l-3 3v8c4 2 7 5 7 9H11c0-4 3-7 7-9V8z"/><path class="f-r" d="M11 25h26v5H11z"/><path class="hl" d="M20.5 10v5"/>',
  bike: '<circle class="ln" cx="11" cy="31" r="8"/><circle class="ln" cx="37" cy="31" r="8"/><path class="ln" d="M11 31l8-14h13l5 14M19 17l6 14h-14M25 31l8-14M17 13h5M30 12h5" style="stroke:var(--gi-t);stroke-width:3.4"/><path class="ln" d="M19 17l6 14 8-14" style="stroke-width:1.2;stroke:var(--gi-line)"/>',
  clipboard: '<rect class="f-n" x="8" y="7" width="32" height="37" rx="5"/><rect class="f-w" x="12" y="12" width="24" height="28" rx="2.5"/><rect class="f-s" x="17" y="4" width="14" height="7" rx="2.5"/><path class="ln" d="M17 26l4 4 9-9" style="stroke:var(--gi-g);stroke-width:3.4"/>'
};
var BY_EMOJI = {
  mail: "\u{1F4E7} \u2709\uFE0F \u{1F4E8} \u{1F4E9} \u{1F4EC} \u{1F4EE} \u{1F4EA} \u{1F4EB} \u{1F4ED} \u{1F48C}",
  calendar: "\u{1F5D3}\uFE0F \u{1F4C5} \u{1F4C6}",
  phone: "\u{1F4DE} \u260E\uFE0F \u{1F4F1} \u{1F4F2} \u{1F4DF}",
  video: "\u{1F4F9} \u{1F3A5} \u{1F4F7} \u{1F4F8} \u{1F4FC}",
  chart: "\u{1F4CA} \u{1F4C8} \u{1F4C9} \u{1F5D2}\uFE0F",
  laptop: "\u{1F4BB} \u{1F5A5}\uFE0F \u2328\uFE0F \u{1F5B1}\uFE0F \u{1F4BE} \u{1F4BF} \u{1F5A8}\uFE0F",
  palette: "\u{1F3A8} \u{1F58C}\uFE0F \u{1F58D}\uFE0F \u{1F5BC}\uFE0F \u{1F9F5} \u{1F9F6} \u{1FAA1}",
  pencil: "\u{1F4DD} \u270F\uFE0F \u270D\uFE0F \u{1F58A}\uFE0F \u{1F58B}\uFE0F \u{1F4C4} \u{1F4C3}",
  book: "\u{1F4D6} \u{1F4DA} \u{1F4D5} \u{1F4D7} \u{1F4D8} \u{1F4D9} \u{1F4D3} \u{1F4D4} \u{1F4D2} \u{1F4F0} \u{1F5DE}\uFE0F",
  folder: "\u{1F5C2}\uFE0F \u{1F4C1} \u{1F4C2} \u{1F5C3}\uFE0F \u{1F5C4}\uFE0F \u{1F4CB} \u{1F4C7}",
  money: "\u{1F9FE} \u{1F4B0} \u{1F4B6} \u{1F4B5} \u{1F4B7} \u{1F4B4} \u{1F4B3} \u{1F3E6} \u{1FA99} \u{1F4B8} \u{1F3E7}",
  cap: "\u{1F393} \u{1F3EB} \u{1F9D1}\u200D\u{1F393} \u{1F469}\u200D\u{1F393} \u{1F468}\u200D\u{1F393} \u{1F52C} \u{1F9EA} \u{1F9EE}",
  broom: "\u{1F9F9} \u{1F9FD} \u{1F9FC} \u{1FAE7} \u{1FAA3} \u{1F9F4}",
  laundry: "\u{1F9FA} \u{1F455} \u{1F45A} \u{1F454} \u{1F456} \u{1F9E6} \u{1F457}",
  pan: "\u{1F373} \u{1F958} \u{1F372} \u{1FAD5} \u{1F52A} \u{1F944}",
  plate: "\u{1F37D}\uFE0F \u{1F374} \u{1F957} \u{1F35D} \u{1F35C} \u{1F35B} \u{1F355} \u{1F96A} \u{1F32E} \u{1F371} \u{1F959} \u{1F354} \u{1F35E} \u{1F950} \u{1F9C0} \u{1F34E} \u{1F34F} \u{1F34C} \u{1F353} \u{1F955} \u{1F966} \u{1F345} \u{1F951} \u{1F370} \u{1F36A} \u{1F36B} \u{1F963}",
  cart: "\u{1F6D2}",
  plant: "\u{1F331} \u{1FAB4} \u{1F33F} \u{1F337} \u{1F33B} \u{1F333} \u{1F332} \u{1F340} \u{1F338} \u{1F33C} \u{1F339} \u{1F343} \u{1F33E} \u{1FABB}",
  wrench: "\u{1F527} \u{1F528} \u{1F6E0}\uFE0F \u{1FA9B} \u{1FA9A} \u2699\uFE0F \u{1F529} \u{1F9F0} \u{1FA9C}",
  paw: "\u{1F43E} \u{1F415} \u{1F436} \u{1F408} \u{1F431} \u{1F408}\u200D\u2B1B \u{1F9AE} \u{1F429} \u{1F439} \u{1F42D} \u{1F426} \u{1F41F} \u{1F420} \u{1F99C} \u{1F422}",
  rabbit: "\u{1F430} \u{1F407}",
  people: "\u{1F46A} \u{1F468}\u200D\u{1F469}\u200D\u{1F467} \u{1F468}\u200D\u{1F469}\u200D\u{1F467}\u200D\u{1F466} \u{1F468}\u200D\u{1F469}\u200D\u{1F466} \u{1F469}\u200D\u{1F467} \u{1F468}\u200D\u{1F467} \u{1F46B} \u{1F46C} \u{1F46D} \u{1F9D1}\u200D\u{1F91D}\u200D\u{1F9D1} \u{1F465} \u{1F464} \u{1FAC2} \u{1F476} \u{1F9D2}",
  dumbbell: "\u{1F3CB}\uFE0F \u{1F3CB}\uFE0F\u200D\u2640\uFE0F \u{1F3CB}\uFE0F\u200D\u2642\uFE0F \u{1F4AA} \u{1F938} \u{1F93E} \u26F9\uFE0F \u{1F3D0} \u26BD \u{1F3C0} \u{1F3BE} \u{1F3D3} \u{1F3F8} \u{1F94A} \u{1F9D7} \u{1F3CA} \u{1F93D}",
  lotus: "\u{1F9D8} \u{1F9D8}\u200D\u2640\uFE0F \u{1F9D8}\u200D\u2642\uFE0F \u{1FAB7} \u{1F56F}\uFE0F \u{1F6C0}",
  health: "\u{1FA7A} \u{1F3E5} \u{1F9B7} \u{1FA79} \u{1F489} \u{1FA7B} \u{1F9D1}\u200D\u2695\uFE0F \u{1F469}\u200D\u2695\uFE0F \u{1F468}\u200D\u2695\uFE0F \u{1FA7C}",
  pill: "\u{1F48A}",
  sleep: "\u{1F634} \u{1F6CF}\uFE0F \u{1F4A4} \u{1F6CC}",
  coffee: "\u2615 \u{1F375} \u{1FAD6} \u{1F9CB}",
  sneaker: "\u{1F6B6} \u{1F6B6}\u200D\u2640\uFE0F \u{1F6B6}\u200D\u2642\uFE0F \u{1F3C3} \u{1F3C3}\u200D\u2640\uFE0F \u{1F3C3}\u200D\u2642\uFE0F \u{1F45F} \u{1F97E}",
  suitcase: "\u2708\uFE0F \u{1F9F3} \u{1F3D6}\uFE0F \u{1F3DD}\uFE0F \u{1F5FA}\uFE0F \u{1F6EB} \u{1F6EC} \u26F1\uFE0F \u{1F3D5}\uFE0F",
  car: "\u{1F697} \u{1F699} \u{1F698} \u{1F695} \u{1F3CE}\uFE0F \u{1F690} \u{1F6FB} \u{1F50B} \u{1F17F}\uFE0F",
  fuel: "\u26FD",
  train: "\u{1F686} \u{1F684} \u{1F685} \u{1F687} \u{1F68C} \u{1F68B} \u{1F689} \u{1F68A} \u{1F68D} \u{1F68E} \u{1F688} \u{1F683}",
  gift: "\u{1F381} \u{1F382} \u{1F9C1}",
  balloon: "\u{1F388} \u{1F389} \u{1F973} \u{1F38A} \u{1FA85} \u{1F37E} \u{1F942}",
  piano: "\u{1F3B9} \u{1F3BC}",
  note: "\u{1F3B5} \u{1F3B6} \u{1F3B8} \u{1F3A7} \u{1F3A4} \u{1F3B7} \u{1F3BA} \u{1F941} \u{1F3BB} \u{1FA95} \u{1F4FB}",
  box: "\u{1F4E6} \u{1F3F7}\uFE0F",
  bag: "\u{1F6CD}\uFE0F \u{1F45C} \u{1F45B} \u{1F392}",
  pawn: "\u265F\uFE0F \u265E \u265C \u265B \u265A",
  lipstick: "\u{1F484} \u{1F485} \u{1F48B} \u{1F460} \u{1F451} \u{1FA9E} \u{1F483} \u{1F57A} \u{1F3AD}",
  clapper: "\u{1F3AC} \u{1F39E}\uFE0F \u{1F37F} \u{1F4FD}\uFE0F \u{1F3A6} \u{1F39F}\uFE0F \u{1F3AB} \u{1F4FA}",
  shower: "\u{1F6BF} \u{1F6C1}",
  toothbrush: "\u{1FAA5}",
  trash: "\u{1F5D1}\uFE0F \u267B\uFE0F",
  water: "\u{1F4A7} \u{1F6B0} \u{1F964} \u{1F9C3} \u{1F95B} \u{1F376} \u{1FAD7}",
  gamepad: "\u{1F3AE} \u{1F579}\uFE0F \u{1F3B2} \u{1F9E9} \u{1F0CF} \u{1F47E}",
  bulb: "\u{1F4A1} \u{1F9E0} \u{1F914} \u{1F9D0} \u{1F50D} \u{1F50E}",
  clock: "\u23F0 \u23F1\uFE0F \u23F2\uFE0F \u231B \u23F3 \u{1F550} \u{1F551} \u{1F552} \u{1F553} \u{1F554} \u{1F555} \u{1F556} \u{1F557} \u{1F558} \u{1F559} \u{1F55A} \u{1F55B}",
  sun: "\u2600\uFE0F \u{1F305} \u{1F304} \u{1F31E} \u{1F324}\uFE0F \u26C5",
  moon: "\u{1F319} \u{1F31C} \u{1F31B} \u{1F31A} \u{1F303}",
  heart: "\u2764\uFE0F \u{1F9E1} \u{1F49B} \u{1F49A} \u{1F499} \u{1F49C} \u{1FA77} \u{1F90D} \u{1F495} \u{1F496} \u{1F497} \u{1F493} \u{1F49E} \u{1F970} \u{1F60D} \u{1F618}",
  bubble: "\u{1F4AC} \u{1F5E8}\uFE0F \u{1F5E3}\uFE0F \u{1F4AD}",
  house: "\u{1F3E0} \u{1F3E1} \u{1F511} \u{1F5DD}\uFE0F \u{1F6AA} \u{1F6CB}\uFE0F \u{1F3E2} \u{1F3D8}\uFE0F",
  star: "\u2B50 \u{1F31F} \u2728 \u{1F3C6} \u{1F947} \u{1F3C5} \u{1F3AF} \u{1F680}",
  pin: "\u{1F4CC} \u{1F4CD}",
  bike: "\u{1F6B2} \u{1F6B4} \u{1F6B4}\u200D\u2640\uFE0F \u{1F6B4}\u200D\u2642\uFE0F \u{1F6F4}",
  clipboard: "\u2705 \u2611\uFE0F \u2714\uFE0F \u{1F4CB}"
};
var EMOJI_ICON = /* @__PURE__ */ new Map();
for (const [id, list2] of Object.entries(BY_EMOJI)) for (const e of list2.split(" ")) EMOJI_ICON.set(e.replace(/️/g, ""), id);
var BY_WORD = [
  ["mail", "email mail mails courriel courrier lettre"],
  ["calendar", "reunion meeting rdv rendez agenda daily standup"],
  ["phone", "telephone appel appeler tel rappeler"],
  ["video", "visio zoom teams video"],
  ["chart", "presentation slides deck pitch"],
  ["laptop", "code coder dev bug debug ordinateur pc ordi review deploy"],
  ["palette", "design dessin dessiner peinture peindre art maquette"],
  ["pencil", "ecrire redaction rediger rapport note notes compte rendu doc"],
  ["book", "lire lecture livre article veille roman bd"],
  ["folder", "dossier administratif admin papiers formulaire assurance syndic copro classer trier"],
  ["money", "facture impot impots banque budget compta virement payer argent"],
  ["cap", "formation cours apprendre etudier reviser certif certification examen"],
  ["broom", "menage nettoyer ranger rangement aspirateur poussiere serpillere"],
  ["laundry", "linge lessive machine etendre plier repassage"],
  ["pan", "cuisine cuisiner recette cuire preparer"],
  ["plate", "repas diner dejeuner manger gouter petit dej"],
  ["cart", "courses supermarche epicerie marche"],
  ["plant", "plante plantes jardin arroser arrosage"],
  ["wrench", "bricolage bricoler reparer reparation travaux monter"],
  ["rabbit", "lapin lapins alvin clapier cage"],
  ["paw", "chat chats chien chiens animal veterinaire litiere"],
  ["people", "famille parents enfants amis amie ami"],
  ["dumbbell", "sport gym muscu musculation salle entrainement"],
  ["lotus", "yoga meditation mediter respiration relaxation etirements"],
  ["health", "medecin docteur dentiste kine pharmacie ordonnance sante"],
  ["sleep", "dormir sieste dodo coucher sommeil"],
  ["coffee", "cafe the pause"],
  ["sneaker", "marche marcher promenade balade courir running"],
  ["suitcase", "voyage vacances valise avion billet"],
  ["fuel", "essence carburant plein"],
  ["car", "voiture conduire garage"],
  ["train", "train tram bus metro transport"],
  ["gift", "cadeau anniversaire"],
  ["balloon", "fete soiree apero"],
  ["piano", "piano solfege"],
  ["note", "musique chanson guitare chanter repetition"],
  ["box", "colis poste envoyer livraison"],
  ["bag", "achat acheter boutique shopping"],
  ["pawn", "echecs echec"],
  ["lipstick", "drag maquillage costume perruque show"],
  ["clapper", "film films cinema serie cinepride"],
  ["shower", "douche bain"],
  ["toothbrush", "dents brosser"],
  ["trash", "poubelle poubelles dechets recyclage"],
  ["water", "boire eau hydratation"],
  ["gamepad", "jeu jouer jeux console"],
  ["bulb", "idee reflechir reflexion brainstorm"],
  ["clock", "reveil heure minuteur"],
  ["sun", "matin lever"],
  ["moon", "soir nuit"],
  ["heart", "amour couple date"],
  ["bubble", "message messages sms discuter repondre"],
  ["house", "maison appart appartement demenagement"],
  ["bike", "velo"]
];
var fold = (s) => String(s ?? "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
var WORD_ICON = /* @__PURE__ */ new Map();
for (const [id, words2] of BY_WORD) for (const w of words2.split(" ")) if (!WORD_ICON.has(w)) WORD_ICON.set(w, id);
var words = (s) => fold(s).split(/[^a-z0-9]+/).filter(Boolean).flatMap((w) => w.length > 4 && /[sx]$/.test(w) ? [w, w.slice(0, -1)] : [w]);
var BY_GROUP = { 0: "heart", 1: "people", 3: "paw", 4: "plate", 5: "car", 6: "star", 7: "clipboard", 8: "star" };
var DEFAULT_GAME_ICON = "pin";
function gameIconFor(emoji, title, row) {
  const e = String(emoji ?? "").replace(/️/g, "");
  const byEmoji = EMOJI_ICON.get(e);
  if (byEmoji) return byEmoji;
  const hit = words(title).filter((w) => WORD_ICON.has(w)).pop();
  if (hit) return WORD_ICON.get(hit);
  if (row) {
    for (const w of words(row[1] + " " + row[2])) if (WORD_ICON.has(w)) return WORD_ICON.get(w);
    if (BY_GROUP[row[3]]) return BY_GROUP[row[3]];
  }
  return DEFAULT_GAME_ICON;
}
var gameIconSVG = (id) => `<svg viewBox="0 0 48 48" aria-hidden="true" focusable="false">${GAME_ICONS[id] || GAME_ICONS[DEFAULT_GAME_ICON]}</svg>`;
var GAME_ICON_EMOJIS = BY_EMOJI;

// tests/domain/settings.test.ts
spec("H1", "updateSettings valide chaque r\xE9glage", () => {
  let s = updateSettings(createState(), { sound: false, autoStartNext: false, defaultMinutes: "45", theme: "dark", showDone: true });
  expect(s.settings).toEqual({ ...DEFAULT_SETTINGS, sound: false, autoStartNext: false, defaultMinutes: 45, theme: "dark", showDone: true });
  s = updateSettings(s, { theme: "fluo", defaultMinutes: "x" });
  expect(s.settings.theme).toBe("dark");
  expect(s.settings.defaultMinutes).toBe(45);
});
spec("H1", "nouveaux r\xE9glages : valeurs par d\xE9faut et validation", () => {
  const d = createState().settings;
  expect([d.clockStyle, d.accent, d.autoAdvance, d.routineInsert]).toEqual(["ring", "green", false, "bottom"]);
  let s = updateSettings(createState(), { clockStyle: "pie", accent: "violet", autoAdvance: true, routineInsert: "top" });
  expect([s.settings.clockStyle, s.settings.accent, s.settings.autoAdvance, s.settings.routineInsert]).toEqual(["pie", "violet", true, "top"]);
  s = updateSettings(s, { clockStyle: "sablier", accent: "fluo", autoAdvance: "oui", routineInsert: "milieu" });
  expect([s.settings.clockStyle, s.settings.accent, s.settings.autoAdvance, s.settings.routineInsert]).toEqual(["pie", "violet", true, "top"]);
  const re = normalizeState({ settings: { clockStyle: "digital", accent: "nope" } }).settings;
  expect([re.clockStyle, re.accent]).toEqual(["digital", "green"]);
});
spec("H2", "liste des couleurs d'accentuation", () => {
  expect(ACCENTS).toEqual(["red", "vermillion", "orange", "amber", "yellow", "lime", "green", "teal", "cyan", "blue", "indigo", "purple", "violet", "magenta", "rose", "gray"]);
  expect(CLOCK_STYLES).toEqual(["ring", "pie", "digital"]);
});
spec("H3", "choix du son : d\xE9faut carillon, valeurs valid\xE9es", () => {
  expect(SOUNDS).toEqual(["chime", "bell", "bowl", "marimba", "harp"]);
  expect(createState().settings.soundType).toBe("chime");
  let s = updateSettings(createState(), { soundType: "bowl" });
  expect(s.settings.soundType).toBe("bowl");
  s = updateSettings(s, { soundType: "klaxon" });
  expect(s.settings.soundType).toBe("bowl");
  expect(normalizeState({ settings: { soundType: "klaxon" } }).settings.soundType).toBe("chime");
});
spec("H3", "anciens sons convertis : gong \u2192 bol chantant, bip \u2192 harpe", () => {
  expect(normalizeState({ settings: { soundType: "gong" } }).settings.soundType).toBe("bowl");
  expect(normalizeState({ settings: { soundType: "beep" } }).settings.soundType).toBe("harp");
});
spec("H4", "style visuel : moderne par d\xE9faut, r\xE9tro ou n\xE9obrutaliste, valeur inconnue ignor\xE9e", () => {
  let s = createState();
  expect(s.settings.style).toBe("modern");
  s = updateSettings(s, { style: "brutal" });
  expect(s.settings.style).toBe("brutal");
  expect(updateSettings(s, { style: "baroque" }).settings.style).toBe("brutal");
  expect(normalizeState({ settings: { style: "skeuo" } }).settings.style).toBe("skeuo");
  expect(normalizeState({ settings: { style: "x" } }).settings.style).toBe("modern");
});
spec("H5", "16 couleurs Retroma et 9 harmonies ; l'ancien \xAB rose \xBB devient \xAB magenta \xBB", () => {
  expect(ACCENTS).toHaveLength(16);
  expect(HARMONIES).toHaveLength(9);
  expect(normalizeState({ settings: { accent: "pink" } }).settings.accent).toBe("magenta");
  expect(normalizeState({ settings: { accent: "teal", harmony: "triadic-flip" } }).settings.harmony).toBe("triadic-flip");
  expect(normalizeState({ settings: { harmony: "x" } }).settings.harmony).toBe("single");
  let s = updateSettings(createState(), { accent: "vermillion", harmony: "split" });
  expect([s.settings.accent, s.settings.harmony]).toEqual(["vermillion", "split"]);
  expect(updateSettings(s, { harmony: "nope" }).settings.harmony).toBe("split");
});
spec("H5", "harmonies : teintes des couleurs d'appoint (analogue \xB130\xB0, divis\xE9e 150/210\xB0, triade 120/240\xB0, invers\xE9es)", () => {
  const hue = (hex) => hexToOklch(hex).H;
  const d = (a, b) => Math.round(((a - b) % 360 + 360) % 360);
  const near = (x, want) => Math.min(Math.abs(x - want), 360 - Math.abs(x - want)) <= 8;
  for (const [h, w2, w3] of [["analogous", 330, 30], ["analogous-flip", 30, 330], ["split", 150, 210], ["split-flip", 210, 150], ["triadic", 120, 240], ["triadic-flip", 240, 120]]) {
    const p = palette("blue", h);
    expect([h, near(d(hue(p.accent2), hue(p.accent)), w2), near(d(hue(p.accent3), hue(p.accent)), w3)]).toEqual([h, true, true]);
  }
  const one = palette("blue", "single");
  expect([one.accent2, one.accent3]).toEqual([one.accent, one.accent]);
  const mono = palette("blue", "mono");
  expect(near(d(hue(mono.accent2), hue(mono.accent)), 0)).toBe(true);
  expect(mono.accent2 !== mono.accent).toBe(true);
  expect([palette("blue", "mono-flip").accent2, palette("blue", "mono-flip").accent3]).toEqual([mono.accent3, mono.accent2]);
});
spec("H5", "contraste AA garanti pour chaque couleur, harmonie et mode", () => {
  const bad = [];
  for (const a of ACCENTS) for (const h of HARMONIES) for (const dark of [false, true]) {
    const p = palette(a, h, dark);
    for (const k of ["accent", "accent2", "accent3"]) {
      const fg = p[k];
      const checks = dark ? [[fg, p.paper], [fg, p.face3], [fg, p.soft], [p.ink, p.accent]] : [[fg, "#ffffff"], [fg, p.paper], [fg, p.soft], [fg, p.face2], [p.ink, p.accent]];
      for (const [x, y] of checks) if (contrastRatio(x, y) < 4.5) bad.push(`${a}/${h}/${dark ? "sombre" : "clair"}/${k} ${x} sur ${y}`);
    }
    for (const k of ["pop", "pop2", "pop3"]) if (contrastRatio(p[k], "#111111") < (dark ? 4.5 : 7)) bad.push(`${a}/${h}/${dark ? "sombre" : "clair"}/${k} ${p[k]}`);
    if (contrastRatio(p.inkT, p.paper) < 7 || contrastRatio(p.mutedT, p.face) < 4.5) bad.push(`${a}/${dark} encre`);
  }
  expect(bad.slice(0, 5)).toEqual([]);
});
spec("H6", "intensit\xE9 des couleurs : douces par d\xE9faut, vives au choix, m\xE9moris\xE9e", () => {
  expect(createState().settings.tint).toBe("soft");
  expect(TINTS).toEqual(["soft", "vivid"]);
  expect(normalizeState({ settings: { tint: "vivid" } }).settings.tint).toBe("vivid");
  expect(normalizeState({ settings: { tint: "fluo" } }).settings.tint).toBe("soft");
  const s = updateSettings(createState(), { tint: "vivid" });
  expect(s.settings.tint).toBe("vivid");
  expect(updateSettings(s, { tint: "x" }).settings.tint).toBe("vivid");
});
spec("H6", "vives : fond nettement plus color\xE9 (clart\xE9 des panneaux Retroma), textes toujours AA", () => {
  const ch = (hex) => hexToOklch(hex);
  const bad = [];
  for (const a of ACCENTS) for (const h of ["single", "triadic", "analogous-flip", "mono"]) for (const dark of [false, true]) {
    const soft = palette(a, h, dark), viv = palette(a, h, dark, "vivid");
    const tag = `${a}/${h}/${dark ? "sombre" : "clair"}`;
    if (a !== "gray") {
      if (!(ch(viv.rPrimary).C >= ch(soft.rPrimary).C * 1.3)) bad.push(`${tag} fond pas plus color\xE9 : ${soft.rPrimary} \u2192 ${viv.rPrimary}`);
      if (!dark && !(ch(viv.rPrimary).L <= 0.83)) bad.push(`${tag} fond trop p\xE2le : ${viv.rPrimary}`);
    }
    for (const k of ["accent", "accent2", "accent3"]) for (const bg of [viv.rPrimary, viv.rPaper]) if (contrastRatio(viv[k], bg) < 4.5) bad.push(`${tag} ${k} ${viv[k]} sur ${bg}`);
    for (const [fg, bg] of [[viv.rInk, viv.rPrimary], [viv.rMuted, viv.rPrimary], [viv.rInk, viv.rPaper], [viv.rMuted, viv.rPaper]]) if (contrastRatio(fg, bg) < 4.5) bad.push(`${tag} encre ${fg} sur ${bg}`);
  }
  expect(bad.slice(0, 6)).toEqual([]);
  expect(palette("blue", "triadic", false, "soft")).toEqual(palette("blue", "triadic", false));
});
spec("H7", "style Jeu : accept\xE9 et m\xE9moris\xE9", () => {
  expect(STYLES).toEqual(["modern", "skeuo", "brutal", "game"]);
  expect(updateSettings(createState(), { style: "game" }).settings.style).toBe("game");
  expect(normalizeState({ settings: { style: "game" } }).settings.style).toBe("game");
});
spec("H7", "ic\xF4nes du Jeu : une par emoji automatique, puis les mots du titre, puis la cat\xE9gorie, sinon la punaise", () => {
  const missing = DICTIONARY_EMOJIS.filter((e) => gameIconFor(e, "") === DEFAULT_GAME_ICON);
  expect(missing).toEqual([]);
  expect(DICTIONARY_EMOJIS.length).toBeGreaterThan(35);
  expect([gameIconFor("\u{1F4E7}", "x"), gameIconFor("\u{1F6D2}"), gameIconFor("\u{1F430}"), gameIconFor("\u26FD"), gameIconFor("\u{1F3AC}"), gameIconFor("\u{1F4CC}")]).toEqual(["mail", "cart", "rabbit", "fuel", "clapper", "pin"]);
  expect(gameIconFor("\u2709\uFE0F")).toBe(gameIconFor("\u2709"));
  expect(gameIconFor("\u{1F984}", "Nettoyer la cage d'Alvin")).toBe("rabbit");
  expect(gameIconFor("\u{1F984}", "S\xE9ance de Kin\xE9")).toBe("health");
  expect(gameIconFor("\u{1F992}", "Girafe", ["\u{1F992}", "girafe", "animal girafe", 3])).toBe("paw");
  expect(gameIconFor("\u{1F968}", "Bretzel", ["\u{1F968}", "bretzel", "nourriture", 4])).toBe("plate");
  expect(gameIconFor("\u{1F984}", "Truc")).toBe("pin");
  for (const id of Object.keys(GAME_ICON_EMOJIS)) expect([id, id in GAME_ICONS]).toEqual([id, true]);
  const okClass = /^(f-[a-z]|ln|hl|ns|f-none)$/;
  for (const [id, svg] of Object.entries(GAME_ICONS)) {
    const tags = [...svg.matchAll(/<\/?([a-z]+)/g)].map((m) => m[1]);
    expect([id, tags.every((t) => ["path", "rect", "circle", "ellipse", "g"].includes(t))]).toEqual([id, true]);
    const classes = [...svg.matchAll(/class="([^"]+)"/g)].flatMap((m) => m[1].split(" "));
    expect([id, classes.every((c) => okClass.test(c))]).toEqual([id, true]);
    expect([id, (svg.match(/<g\b/g) || []).length === (svg.match(/<\/g>/g) || []).length]).toEqual([id, true]);
  }
  expect(Object.keys(GAME_ICONS).length).toBeGreaterThan(55);
  expect(gameIconSVG("mail").startsWith('<svg viewBox="0 0 48 48" aria-hidden="true"')).toBe(true);
});

// tests/domain/timer-invariants.test.ts
function random(seed) {
  let a = seed >>> 0;
  return () => {
    a = a + 1831565813 >>> 0;
    let t = a;
    t = Math.imul(t ^ t >>> 15, t | 1);
    t ^= t + Math.imul(t ^ t >>> 7, t | 61);
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
var pick = (r, arr) => arr[Math.floor(r() * arr.length)];
var chance = (r, p) => r() < p;
var MIN = 6e4;
function randomState(r, now) {
  const n = 1 + Math.floor(r() * 6);
  const tasks2 = Array.from({ length: n }, (_, i) => {
    const minutes = pick(r, [1, 2, 5, 10, 15, 20, 25, 30, 45, 60, 90]);
    const t = { id: "t" + i, title: "T\xE2che " + i, emoji: "\u{1F4CC}", minutes, spentSec: chance(r, 0.3) ? Math.floor(r() * minutes * 72) : 0 };
    if (i > 0 && chance(r, 0.25)) {
      const at2 = now + Math.round((5 + r() * 180) * MIN);
      t.plannedStart = fmtClock(at2);
      t.plannedStartMs = at2;
    }
    if (chance(r, 0.2)) t.finishByMs = now + Math.round((5 + r() * 200) * MIN);
    return t;
  });
  const list2 = { id: "main", name: "Ma liste", tasks: tasks2 };
  if (chance(r, 0.5)) list2.finishByMs = now + Math.round((5 + r() * 300) * MIN);
  const s = normalizeState({ lists: [list2], settings: { autoAdvance: chance(r, 0.5) } });
  return chance(r, 0.7) ? startTask(s, "main", null, now) : s;
}
function snapshot(s, now) {
  const l = getList(s, "main");
  const p = plan(s, "main", now);
  const shown2 = {}, ends2 = {}, minutes = {};
  for (const x of p.tasks) {
    shown2[x.taskId] = shownSec(x.adjustedSec);
    ends2[x.taskId] = x.endAtMs;
  }
  for (const t of l.tasks) minutes[t.id] = t.minutes;
  return { shown: shown2, ends: ends2, plan: p, running: isRunning(s, "main"), activeId: l.active ? l.active.taskId : null, minutes };
}
var anyLate = (p) => p.segments.some((g) => g.late);
var headLate = (p) => p.segments.length > 0 && p.segments[0].late;
var squeezed = (p, id) => p.tasks.some((x) => x.taskId === id && x.factor < 1);
function checkPlan(s, now, fail) {
  const l = getList(s, "main");
  const p = plan(s, "main", now);
  if (l.active && l.tasks[0].id !== l.active.taskId) fail("I7 la t\xE2che en cours n'est pas en t\xEAte");
  p.tasks.forEach((x, i) => {
    if (x.taskId !== l.active?.taskId && x.adjustedSec < -1e-9) fail(`I7 temps n\xE9gatif dans la file (${x.taskId} : ${x.adjustedSec})`);
    if (x.endAtMs < x.startAtMs) fail(`I7 cr\xE9neau \xE0 l'envers (${x.taskId})`);
    if (i > 0 && x.startAtMs < p.tasks[i - 1].endAtMs - 1) fail(`I7 cr\xE9neaux qui se chevauchent (${x.taskId})`);
    if (!Number.isInteger(effectiveRemainingSec(s, x.taskId, now))) fail("I7 temps affich\xE9 non entier");
  });
  for (const g of p.segments) {
    const last = p.tasks[g.endIndex];
    if (g.late) continue;
    if (last.endAtMs > g.deadlineAtMs + 2) fail(`I5 tron\xE7on \xE0 l'heure qui finit apr\xE8s son \xE9ch\xE9ance (${last.endAtMs - g.deadlineAtMs} ms)`);
    if (g.factor < 1 && Math.abs(last.endAtMs - g.deadlineAtMs) > 2) fail(`I5 tron\xE7on raccourci qui ne finit pas \xE0 son \xE9ch\xE9ance (${last.endAtMs - g.deadlineAtMs} ms)`);
  }
}
var ACTIONS = ["wait", "wait", "wait", "wait", "toggle", "toggle", "adjust", "setShown", "complete", "skip", "add", "startOther", "editMinutes"];
function scenario(seed, steps, trace) {
  const r = random(seed);
  const failures = [];
  let now = T0 + Math.floor(r() * 1e3);
  let s = randomState(r, now);
  for (let step = 0; step < steps && failures.length < 3; step++) {
    const fail = (msg) => failures.push(`graine ${seed}, \xE9tape ${step} : ${msg}`);
    checkPlan(s, now, fail);
    const before = snapshot(s, now);
    const action = pick(r, ACTIONS);
    if (trace) trace(step, action, s, now);
    const l = getList(s, "main");
    if (action === "wait") {
      const dt = chance(r, 0.15) ? Math.floor(r() * 40 * MIN) : 1 + Math.floor(r() * 9e4);
      const later = now + dt;
      const after = snapshot(s, later);
      const id = before.activeId;
      if (id && before.running && !anyLate(before.plan) === !anyLate(after.plan)) {
        const drop = before.shown[id] - after.shown[id];
        if (Math.abs(drop - dt / 1e3) > 1) fail(`I3 en ${dt} ms le temps affich\xE9 a baiss\xE9 de ${drop} s`);
        if (after.shown[id] > 0 && !anyLate(after.plan)) {
          for (const x of after.plan.tasks) if (Math.abs(x.endAtMs - before.ends[x.taskId]) > 1) fail(`I4 l'heure de fin de ${x.taskId} a boug\xE9 de ${x.endAtMs - before.ends[x.taskId]} ms`);
        }
      }
      if (id && !before.running) {
        const drop = before.shown[id] - after.shown[id];
        const backToPlanned = headLate(after.plan) && squeezed(before.plan, id) && !squeezed(after.plan, id);
        if (!backToPlanned) {
          if (!squeezed(before.plan, id) && !squeezed(after.plan, id) && drop !== 0) {
            fail(`I2 en pause sans heure limite qui la raccourcit, le temps affich\xE9 est pass\xE9 de ${before.shown[id]} \xE0 ${after.shown[id]}`);
          }
          if (drop < 0 || drop > dt / 1e3 + 1) fail(`I2 en pause, en ${dt} ms le temps affich\xE9 est pass\xE9 de ${before.shown[id]} \xE0 ${after.shown[id]}`);
        }
      }
      now = later;
      if (s.settings.autoAdvance) {
        const ran = advanceTimeUp(s, now);
        let previous = -Infinity;
        for (const c of ran.completed) {
          const done = ran.state.done.find((d) => d.id === c.taskId);
          if (done.completedAtMs > now) fail("I8 t\xE2che termin\xE9e dans le futur");
          if (done.completedAtMs < previous) fail("I8 t\xE2ches termin\xE9es dans le d\xE9sordre");
          previous = done.completedAtMs;
        }
        const nl = getList(ran.state, "main");
        if (ran.completed.length && nl.active && nl.active.startedAtMs !== previous) fail("I8 la suivante ne d\xE9marre pas \xE0 la fin de la pr\xE9c\xE9dente");
        if (ran.completed.length) {
          const firstDone = ran.state.done.find((d) => d.id === ran.completed[0].taskId);
          const expected = before.ends[ran.completed[0].taskId];
          const wasCounting = before.running && before.activeId === ran.completed[0].taskId && before.shown[before.activeId] > 0;
          if (wasCounting && Math.abs(firstDone.completedAtMs - expected) > 1 && !anyLate(before.plan)) fail(`I8 termin\xE9e \xE0 ${firstDone.completedAtMs - expected} ms de son heure de fin`);
        }
        s = ran.state;
      }
      continue;
    }
    let next = s;
    if (action === "toggle") next = toggleTimer(s, "main", now);
    else if (action === "adjust") next = adjustTime(s, "main", pick(r, [-5, 5]));
    else if (action === "setShown") next = setShownRemaining(s, "main", 60 + Math.floor(r() * 3600), now).state;
    else if (action === "complete") next = completeTask(s, "main", now);
    else if (action === "skip") next = skipTask(s, "main", now);
    else if (action === "add") next = addTask(s, "main", { title: "Ajout", minutes: pick(r, [5, 10, 25]) });
    else if (action === "startOther" && l.tasks.length) next = startTask(s, "main", pick(r, l.tasks).id, now);
    else if (action === "editMinutes" && l.tasks.length) next = updateTask(s, pick(r, l.tasks).id, { minutes: pick(r, [5, 15, 30]) });
    if (action === "toggle" && before.activeId) {
      const after = snapshot(next, now);
      for (const x of after.plan.tasks) {
        if (after.shown[x.taskId] !== before.shown[x.taskId]) fail(`I1 ${before.running ? "pause" : "reprise"} : ${x.taskId} affichait ${before.shown[x.taskId]}, puis ${after.shown[x.taskId]}`);
        if (Math.abs(x.endAtMs - before.ends[x.taskId]) > 1) fail(`I1 ${before.running ? "pause" : "reprise"} : fin de ${x.taskId} d\xE9plac\xE9e de ${x.endAtMs - before.ends[x.taskId]} ms`);
        if (after.minutes[x.taskId] !== before.minutes[x.taskId]) fail(`I6 dur\xE9e pr\xE9vue de ${x.taskId} modifi\xE9e par ${before.running ? "la pause" : "la reprise"}`);
      }
    }
    s = next;
  }
  return failures;
}
var SCENARIOS = 400;
var STEPS = 40;
spec("C2", `pause / reprise / attente : propri\xE9t\xE9s I1\u2013I8 sur ${SCENARIOS} situations au hasard`, () => {
  const failures = [];
  for (let seed = 1; seed <= SCENARIOS && failures.length < 8; seed++) failures.push(...scenario(seed, STEPS));
  expect(failures).toEqual([]);
});

// tests/domain/pause-and-estimates.test.ts
function squeezed2(deadlineMin, phaseMs = 0) {
  let s = withTasks({ title: "A", minutes: 30 }, { title: "B", minutes: 30 }, { title: "C", minutes: 20 });
  s = setListFinishBy(s, L(s), T0 + min(deadlineMin));
  return startTask(s, L(s), null, T0 + phaseMs);
}
var shown = (s, i, now) => effectiveRemainingSec(s, tid(s, i), now);
var ends = (s, now) => plan(s, L(s), now).tasks.map((x) => x.endAtMs);
spec("C2", "en pause sous une heure limite, toutes les t\xE2ches perdent du temps au prorata, celle en pause comprise", () => {
  let s = squeezed2(60);
  const at2 = T0 + min(5);
  expect(shown(s, 0, at2)).toBe(22 * 60 + 30 - 5 * 60);
  s = pauseTask(s, L(s), at2);
  expect(shown(s, 0, at2)).toBe(17 * 60 + 30);
  const later = at2 + min(10);
  expect(plan(s, L(s), later).tasks.map((x) => x.adjustedSec)).toEqual([13 * 60 + 45, 18 * 60 + 45, 12 * 60 + 30]);
  expect(17 * 60 + 30 - shown(s, 0, later)).toBe(3 * 60 + 45);
  expect(plan(s, L(s), later).tasks[2].endAtMs).toBe(T0 + min(60));
  s = startTask(s, L(s), null, later);
  expect(shown(s, 0, later)).toBe(13 * 60 + 45);
  expect(shown(s, 0, later + min(1))).toBe(12 * 60 + 45);
  expect(tasks(s)[0].minutes).toBe(30);
  expect(tasks(s)[0].lockedBudgetSec).toBe(void 0);
});
spec("C2", "sans heure limite (ou avec assez de temps), une t\xE2che en pause garde son temps", () => {
  for (const s0 of [withTasks({ title: "A", minutes: 30 }, { title: "B", minutes: 30 }), squeezed2(120)]) {
    let s = startTask(s0, L(s0), null, T0);
    s = pauseTask(s, L(s), T0 + min(5));
    expect([shown(s, 0, T0 + min(5)), shown(s, 0, T0 + min(25))]).toEqual([25 * 60, 25 * 60]);
  }
});
spec("C2", "la t\xE2che qui prend la place d'une t\xE2che termin\xE9e, sans d\xE9marrer, se partage aussi le temps qui reste", () => {
  let s = squeezed2(60);
  s = updateSettings(s, { autoStartNext: false });
  s = completeTask(s, L(s), T0 + min(10));
  expect(isRunning(s, L(s))).toBe(false);
  expect(shown(s, 0, T0 + min(10))).toBe(30 * 60);
  expect(plan(s, L(s), T0 + min(25)).tasks.map((x) => x.adjustedSec)).toEqual([21 * 60, 14 * 60]);
});
spec("T4", "en pause apr\xE8s l'heure limite : en retard ; la t\xE2che en pause continue de perdre du temps", () => {
  let s = squeezed2(40);
  s = pauseTask(s, L(s), T0 + min(10));
  let p = plan(s, L(s), T0 + min(40));
  expect(p.segments[0].late).toBe(true);
  expect(shown(s, 0, T0 + min(40))).toBe(-(6 * 60 + 15));
  expect(p.tasks.slice(1).map((x) => x.adjustedSec)).toEqual([1800, 1200]);
  p = plan(s, L(s), T0 + min(51));
  expect(p.tasks.map((x) => x.adjustedSec)).toEqual([1200, 1800, 1200]);
  const r = startTask(s, L(s), null, T0 + min(51));
  expect(shown(r, 0, T0 + min(51))).toBe(1200);
});
spec("U4", "en marche, les heures de fin estim\xE9es ne tremblent pas d'une seconde \xE0 l'autre", () => {
  for (const s of [withTasks({ title: "A", minutes: 25 }, { title: "B", minutes: 10 }), squeezed2(60)]) {
    const started = startTask(s, L(s), null, T0 + 400);
    const first = ends(started, T0 + 400);
    for (const dt of [1, 999, 1e3, 1601, 59999, min(7) + 123]) expect(ends(started, T0 + 400 + dt)).toEqual(first);
  }
});
spec("T4", "d\xE9passement de la t\xE2che en cours sous une heure limite : d\xE9compte r\xE9gulier, les suivantes absorbent", () => {
  const s = squeezed2(60);
  const over = T0 + min(25);
  expect(shown(s, 0, over)).toBe(-150);
  expect(shown(s, 0, over + sec(10))).toBe(-160);
  const p = plan(s, L(s), over);
  expect(p.tasks[2].endAtMs).toBe(T0 + min(60));
  expect(p.segments[0].late).toBe(false);
});
spec("T4", "heure d\xE9pass\xE9e alors que des t\xE2ches ont d\xE9j\xE0 tourn\xE9 : signal\xE9e en retard, dur\xE9es pr\xE9vues", () => {
  let s = squeezed2(40);
  s = pauseTask(s, L(s), T0 + min(10));
  const p = plan(s, L(s), T0 + min(45));
  expect(p.segments[0].late).toBe(true);
  expect(p.tasks.slice(1).map((x) => x.adjustedSec)).toEqual([1800, 1200]);
});
spec("C11", "passage automatique vu en retard (appareil en veille) : la suivante d\xE9marre \xE0 la fin exacte", () => {
  let s = withTasks({ title: "A", minutes: 1 }, { title: "B", minutes: 1 }, { title: "C", minutes: 5 });
  s = updateSettings(s, { autoAdvance: true });
  s = startTask(s, L(s), null, T0 + 250);
  const r = advanceTimeUp(s, T0 + min(3));
  expect(r.completed.map((x) => x.taskId)).toEqual([tid(s, 0), tid(s, 1)]);
  expect(r.state.done.map((d) => d.completedAtMs)).toEqual([T0 + 250 + min(2), T0 + 250 + min(1)]);
  expect(getList(r.state, L(s)).active.startedAtMs).toBe(T0 + 250 + min(2));
});
spec("T1", "sans plus aucune heure limite, les budgets fig\xE9s disparaissent", () => {
  let s = squeezed2(60);
  s = setShownRemaining(s, L(s), 10 * 60, T0 + min(5)).state;
  expect(tasks(s)[0].lockedBudgetSec).toBe(15 * 60);
  s = setListFinishBy(s, L(s), null);
  expect(tasks(s)[0].lockedBudgetSec).toBe(void 0);
  expect(shown(s, 0, T0 + min(20))).toBe(10 * 60);
});
spec("G4", "migration : l'ancien \xAB temps r\xE9gl\xE9 \xE0 la main \xBB (fixed) devient un budget fig\xE9", () => {
  const s = normalizeState({ lists: [{ id: "l", name: "L", tasks: [{ id: "a", title: "A", minutes: 12.5, fixed: true }] }] });
  expect(s.lists[0].tasks[0].lockedBudgetSec).toBe(750);
  expect("fixed" in s.lists[0].tasks[0]).toBe(false);
});

// src/application/store.ts
function finalizeChange(prev, next, { now, writer, toLocalMs }) {
  return commitStamp(prev, compactHistory(anchorPlanned(next, toLocalMs), now), now, writer);
}
var Store = class {
  current;
  listeners = /* @__PURE__ */ new Set();
  sync = null;
  deps;
  constructor(initial, deps) {
    this.current = initial;
    this.deps = deps;
  }
  get state() {
    return this.current;
  }
  /** Branche la synchronisation (les modifications datées lui sont signalées). */
  attachSync(sync) {
    this.sync = sync;
  }
  subscribe(listener) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }
  /** Applique une modification ; renvoie false s'il n'y avait rien à changer. */
  commit(next, { auto = false } = {}) {
    if (!next || next === this.current) return false;
    const now = this.deps.now();
    if (!auto) next = markNewStarts(this.current, next, this.deps.deviceId);
    if (auto && !(this.sync && this.sync.isFresh)) {
      this.set(compactHistory(anchorPlanned(next, this.deps.toLocalMs), now), "local");
      return true;
    }
    this.set(finalizeChange(this.current, next, { now, writer: this.deps.writerId, toLocalMs: this.deps.toLocalMs }), "local");
    this.sync?.localChanged();
    return true;
  }
  /** Remplace l'état par une version venue du serveur (utilisé par la synchronisation). */
  replaceFromSync(next) {
    if (next !== this.current) this.set(next, "sync");
  }
  set(next, source) {
    this.current = next;
    this.deps.save(next);
    for (const l of this.listeners) l(next, source);
  }
};

// src/application/sync-engine.ts
var DEFAULT_TIMINGS = { debounceMs: 400, txTimeoutMs: 2e4, retryMs: 15e3, relistenMs: 5e3 };
var TIMEOUT = { code: "timeout" };
function errorDetail(e) {
  const x = e;
  if (x && x === TIMEOUT) return "d\xE9lai d\xE9pass\xE9";
  const code = x && typeof x.code === "string" ? x.code : "";
  const message = x && typeof x.message === "string" ? x.message : String(e ?? "");
  return (code ? code + (message ? " : " : "") : "") + message.slice(0, 200);
}
var SyncEngine = class {
  remote = null;
  key = "";
  base = null;
  /** Une première version du serveur (ou du cache) est arrivée : on peut envoyer. */
  ready = false;
  /** La dernière version reçue vient du serveur (pas du cache) depuis le dernier retour sur l'appli. */
  fresh = false;
  staleSinceMs;
  sending = false;
  sendAgain = false;
  /**
   * Versions envoyées dont on ne sait pas si elles ont été écrites (réponse perdue, délai dépassé,
   * appli fermée pendant l'envoi). Si le serveur montre l'une d'elles, c'est notre propre écriture :
   * un ancêtre de l'état local, pas une modification venue d'ailleurs (sinon, fausse « modification
   * simultanée », et le minuteur pouvait s'arrêter).
   */
  unconfirmed = [];
  /** Contenu de ces versions (gardé tant que l'appli tourne) : la bonne base si le serveur en descend. */
  unconfirmedStates = /* @__PURE__ */ new Map();
  /** Version du serveur reçue pendant un envoi : traitée juste après. */
  deferred = null;
  unlisten = null;
  timers = { send: null, retry: null, relisten: null };
  host;
  clock;
  timings;
  constructor(host, clock, timings = {}) {
    this.host = host;
    this.clock = clock;
    this.timings = { ...DEFAULT_TIMINGS, ...timings };
    this.staleSinceMs = clock.now();
  }
  // ------------------------------------------------------------------ état de la synchro
  get connected() {
    return this.remote !== null;
  }
  /** Les données sont-elles à jour (version reçue du serveur depuis le dernier retour sur l'appli) ? */
  get isFresh() {
    return this.connected && this.fresh;
  }
  /** Depuis quand l'appareil attend une version fraîche. */
  get staleSince() {
    return this.staleSinceMs;
  }
  /** L'état local a-t-il été modifié depuis la dernière version connue du serveur ? */
  get hasLocalChanges() {
    return this.connected && !sameVersion(this.host.getState(), this.base);
  }
  // ------------------------------------------------------------------ connexion
  /** Se connecte à un document ; `key` identifie le compte (la base enregistrée lui est propre). */
  connect(remote, key) {
    this.disconnect();
    this.remote = remote;
    this.key = key;
    const memory = this.host.loadMemory(key);
    this.unconfirmed = memory ? memory.unconfirmed : [];
    for (const content2 of memory ? memory.unconfirmedStates : []) {
      if (this.unconfirmed.some((v) => sameVersion(v, content2))) this.unconfirmedStates.set(versionId(content2), content2);
    }
    if (memory && memory.base) this.base = memory.base;
    else this.setBase(this.host.getState());
    this.ready = false;
    this.fresh = false;
    this.staleSinceMs = this.clock.now();
    this.host.showStatus("connexion\u2026");
    this.listen();
  }
  disconnect() {
    for (const t of Object.values(this.timers)) this.clock.clearTimeout(t);
    if (this.unlisten) {
      try {
        this.unlisten();
      } catch {
      }
    }
    this.unlisten = null;
    this.remote = null;
    this.ready = false;
    this.fresh = false;
    this.unconfirmed = [];
    this.unconfirmedStates.clear();
  }
  listen() {
    const remote = this.remote;
    if (!remote) return;
    this.unlisten = remote.listen(
      (raw, fromServer) => {
        if (remote === this.remote) this.receive(raw, fromServer);
      },
      (e) => {
        if (remote !== this.remote) return;
        this.fresh = false;
        this.host.showStatus("hors ligne", errorDetail(e));
        this.clock.clearTimeout(this.timers.relisten);
        this.timers.relisten = this.clock.setTimeout(() => {
          if (remote !== this.remote) return;
          try {
            this.unlisten?.();
          } catch {
          }
          this.listen();
          this.refresh();
        }, this.timings.relistenMs);
      }
    );
  }
  /** Plus à jour (retour sur l'appli, réveil, réseau revenu) : relit le serveur tout de suite. */
  refresh() {
    const remote = this.remote;
    if (!remote) return;
    this.fresh = false;
    this.staleSinceMs = this.clock.now();
    remote.fetch().then(
      (raw) => {
        if (remote === this.remote) this.receive(raw, true);
      },
      () => {
      }
    );
  }
  /** À appeler après chaque modification locale datée : elle sera envoyée (regroupée). */
  localChanged(delay = this.timings.debounceMs) {
    if (!this.remote || !this.ready) return;
    this.clock.clearTimeout(this.timers.send);
    this.timers.send = this.clock.setTimeout(() => void this.send(), delay);
  }
  /**
   * Le réseau est coupé : l'appareil n'est plus à jour. Ses changements automatiques ne seront pas
   * datés (un autre appareil, lui à jour, les fait aussi) ; ceux de Florine, si.
   */
  offline() {
    this.fresh = false;
    this.staleSinceMs = this.clock.now();
  }
  /** Le réseau est revenu. */
  online() {
    this.refresh();
    if (this.hasLocalChanges) this.localChanged(0);
  }
  // ------------------------------------------------------------------ réception
  /** Une version du serveur arrive (écoute ou relecture). `fromServer` : pas une copie du cache. */
  receive(raw, fromServer) {
    if (!this.remote) return;
    if (this.sending) {
      if (!this.deferred || versionTime2(raw) >= versionTime2(this.deferred.raw)) this.deferred = { raw, fromServer: fromServer || this.deferred?.fromServer === true };
      return;
    }
    this.ready = true;
    if (fromServer) {
      this.fresh = true;
      this.host.showStatus("synchronis\xE9");
    }
    if (!raw) {
      if (!fromServer) return;
      this.base = null;
      if (this.host.getState().updatedAtMs > 0) this.localChanged(0);
      return;
    }
    const server = normalizeState(raw);
    const local = this.host.getState();
    const ours = this.unconfirmed.findIndex((v) => sameVersion(v, server));
    if (ours >= 0) {
      this.forgetUnconfirmedUpTo(ours);
      this.setBase(server);
      if (this.hasLocalChanges) this.localChanged(0);
      return;
    }
    this.adoptLandedWrite(server);
    if (sameVersion(server, this.base)) {
      if (this.hasLocalChanges) this.localChanged(0);
      else if (fromServer && !sameData(withoutDeviceFields(local), withoutDeviceFields(server))) this.host.replaceState(carryLocalFlags(local, server));
      return;
    }
    if (this.base && server.updatedAtMs < this.base.updatedAtMs) {
      if (this.hasLocalChanges) this.localChanged(0);
      return;
    }
    if (!this.hasLocalChanges) this.host.replaceState(carryLocalFlags(local, server));
    else {
      const merged = mergeStates(local, server, this.base, this.clock.now(), this.host.writerId);
      this.host.replaceState(carryLocalFlags(local, merged.state));
      this.host.showConflicts(merged.conflicts);
    }
    this.setBase(server);
    if (this.hasLocalChanges) this.localChanged(0);
  }
  /**
   * Le serveur descend-il d'un de nos envois non confirmés ? Alors cet envoi a bien été écrit : il
   * devient la base (c'est l'ancêtre commun de l'état local et du serveur).
   */
  adoptLandedWrite(server) {
    const landed = this.landedWrite(server);
    if (!landed) return;
    this.forgetUnconfirmedUpTo(this.unconfirmed.findIndex((v) => sameVersion(v, landed)));
    this.setBase(landed);
  }
  /** Le plus récent de nos envois non confirmés dont le serveur descend (si on connaît son contenu). */
  landedWrite(server) {
    for (let i = this.unconfirmed.length - 1; i >= 0; i--) {
      const content2 = this.unconfirmedStates.get(versionId(this.unconfirmed[i]));
      if (content2 && descendsFrom(server, content2)) return content2;
    }
    return null;
  }
  forgetUnconfirmedUpTo(index) {
    for (const v of this.unconfirmed.slice(0, index + 1)) this.unconfirmedStates.delete(versionId(v));
    this.unconfirmed = this.unconfirmed.slice(index + 1);
  }
  setBase(state) {
    this.base = state;
    this.remember();
  }
  remember() {
    const contents = this.unconfirmed.map((v) => this.unconfirmedStates.get(versionId(v))).filter((x) => !!x);
    this.host.saveMemory(this.key, { base: this.base, unconfirmed: this.unconfirmed, unconfirmedStates: contents });
  }
  /** Oublie un envoi qui n'a pas pu être écrit (il n'a jamais atteint le serveur). */
  forgetUnsent(sent) {
    this.unconfirmed = this.unconfirmed.filter((v) => !sameVersion(v, sent));
    this.unconfirmedStates.delete(versionId(sent));
    this.remember();
  }
  // ------------------------------------------------------------------ envoi
  async send() {
    const remote = this.remote;
    if (!remote || !this.ready) return;
    if (this.sending) {
      this.sendAgain = true;
      return;
    }
    if (!this.hasLocalChanges) return;
    this.sending = true;
    this.clock.clearTimeout(this.timers.retry);
    const sent = this.host.getState();
    const known = this.base;
    const ancestors = [known, ...this.unconfirmed];
    const isNew = !this.unconfirmed.some((v) => sameVersion(v, sent));
    if (isNew) this.unconfirmed = [...this.unconfirmed, { updatedAtMs: sent.updatedAtMs, writer: sent.writer }].slice(-20);
    this.unconfirmedStates.set(versionId(sent), sent);
    this.remember();
    let conflicts = [];
    let result = null;
    let reached = false, abandoned = false;
    const startedAt = this.clock.now();
    let readAfterMs = 0;
    try {
      result = await this.withTimeout(
        remote.transact((raw) => {
          if (abandoned) return { state: sent, write: false };
          if (!reached) readAfterMs = this.clock.now() - startedAt;
          reached = true;
          conflicts = [];
          const server = raw ? normalizeState(raw) : null;
          if (!server || ancestors.some((v) => sameVersion(server, v))) return { state: sent, write: true };
          const merged = mergeStates(sent, server, this.landedWrite(server) ?? known, this.clock.now(), this.host.writerId);
          conflicts = merged.conflicts;
          return { state: merged.state, write: !sameVersion(merged.state, server) };
        })
      );
    } catch (e) {
      abandoned = true;
      if (!reached && isNew) this.forgetUnsent(sent);
      if (remote === this.remote) {
        this.fresh = false;
        const code = e?.code;
        const detail = e === TIMEOUT ? reached ? `d\xE9lai d\xE9pass\xE9 : serveur lu en ${Math.round(readAfterMs / 1e3)} s, l'\xE9criture n'a pas r\xE9pondu` : "d\xE9lai d\xE9pass\xE9 : le serveur n'a jamais r\xE9pondu \xE0 la lecture" : errorDetail(e);
        this.host.showStatus(code === "invalid_argument" ? "lecture seule" : "non synchronis\xE9", detail);
        this.timers.retry = this.clock.setTimeout(() => {
          if (this.hasLocalChanges) this.localChanged(0);
        }, this.timings.retryMs);
      }
    }
    this.sending = false;
    if (result && remote === this.remote) {
      this.host.showStatus("synchronis\xE9");
      const written = result.state;
      this.unconfirmed = [];
      this.unconfirmedStates.clear();
      this.setBase(written);
      if (written !== sent) {
        const now = this.host.getState();
        const next = now === sent ? written : mergeStates(now, written, sent, this.clock.now(), this.host.writerId).state;
        this.host.replaceState(carryLocalFlags(now, next));
      }
      this.host.showConflicts(conflicts);
    }
    const deferred = this.deferred;
    this.deferred = null;
    if (deferred) this.receive(deferred.raw, deferred.fromServer);
    if (this.sendAgain) {
      this.sendAgain = false;
      if (result) this.localChanged(0);
    } else if (result && this.hasLocalChanges) this.localChanged(0);
  }
  withTimeout(p) {
    return new Promise((resolve, reject) => {
      const t = this.clock.setTimeout(() => reject(TIMEOUT), this.timings.txTimeoutMs);
      p.then(
        (v) => {
          this.clock.clearTimeout(t);
          resolve(v);
        },
        (e) => {
          this.clock.clearTimeout(t);
          reject(e);
        }
      );
    });
  }
};
var versionTime2 = (raw) => Number(raw?.updatedAtMs) || 0;
var withoutDeviceFields = (s) => ({ ...s, lists: s.lists.map((l) => ({ ...l, alertedTaskId: null })) });

// tests/application/sync-sim.ts
function random2(seed) {
  let a = seed >>> 0;
  return () => {
    a = a + 1831565813 >>> 0;
    let t = a;
    t = Math.imul(t ^ t >>> 15, t | 1);
    t ^= t + Math.imul(t ^ t >>> 7, t | 61);
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
var pick2 = (r, arr) => arr[Math.floor(r() * arr.length)];
var Simulation = class {
  time = Date.UTC(2026, 10, 17, 8, 0, 0);
  queue = [];
  seq = 0;
  schedule(delay, fn) {
    const ev = { at: this.time + Math.max(0, delay), seq: this.seq++, fn, cancelled: false };
    this.queue.push(ev);
    return ev;
  }
  /**
   * Avance jusqu'à `until`, en exécutant les événements dans l'ordre. Après chaque événement, les
   * promesses résolues sont traitées (comme le navigateur le fait entre deux tâches).
   */
  async runUntil(until) {
    for (; ; ) {
      this.queue = this.queue.filter((e) => !e.cancelled);
      if (!this.queue.length) break;
      let next = this.queue[0];
      for (const e of this.queue) if (e.at < next.at || e.at === next.at && e.seq < next.seq) next = e;
      if (next.at > until) break;
      this.queue.splice(this.queue.indexOf(next), 1);
      this.time = next.at;
      next.fn();
      await drainMicrotasks();
    }
    this.time = Math.max(this.time, until);
  }
  /** Exécute tout ce qui reste (minuteries comprises) ; false si ça ne s'arrête pas avant `limitMs`. */
  async runUntilIdle(limitMs) {
    await this.runUntil(this.time + limitMs);
    return this.queue.every((e) => e.cancelled);
  }
};
async function drainMicrotasks() {
  for (let i = 0; i < 40; i++) await Promise.resolve();
}
var Server = class {
  raw = null;
  writes = 0;
  subs = /* @__PURE__ */ new Set();
  get state() {
    return this.raw ? normalizeState(JSON.parse(this.raw)) : null;
  }
  write(state) {
    this.raw = JSON.stringify(state);
    this.writes++;
    for (const sub of this.subs) sub.device.deliver(sub, this.raw);
  }
};
var Device = class {
  online = true;
  foreground = true;
  store;
  sync;
  conflicts = 0;
  /** Dernière version reçue (le cache local de Firestore). */
  cache = null;
  memory = /* @__PURE__ */ new Map();
  tickEvent = null;
  name;
  skewMs;
  sim;
  server;
  r;
  /** Réseau de l'appareil (modifiable en cours de test). */
  net;
  constructor(name, sim, server, r, skewMs, net, initial) {
    this.name = name;
    this.sim = sim;
    this.server = server;
    this.r = r;
    this.skewMs = skewMs;
    this.net = net;
    const clock = {
      now: () => this.sim.time + this.skewMs,
      setTimeout: (fn, ms) => this.sim.schedule(ms, fn),
      clearTimeout: (h) => {
        if (h) h.cancelled = true;
      }
    };
    this.store = new Store(initial, { now: clock.now, deviceId: name, writerId: name + "-session", toLocalMs: () => null, save: () => {
    } });
    const host = {
      writerId: name + "-session",
      getState: () => this.store.state,
      replaceState: (s) => this.store.replaceFromSync(s),
      showStatus: () => {
      },
      showConflicts: (names) => {
        this.conflicts += names.length;
      },
      loadMemory: (key) => this.memory.get(key) ?? null,
      saveMemory: (key, memory) => {
        this.memory.set(key, JSON.parse(JSON.stringify(memory)));
      }
    };
    this.sync = new SyncEngine(host, clock);
    this.store.attachSync(this.sync);
  }
  get now() {
    return this.sim.time + this.skewMs;
  }
  delay() {
    return this.net.latency + Math.floor(this.r() * this.net.jitter);
  }
  connect() {
    this.sync.connect(this.remote(), "compte");
  }
  /** Un document distant vu depuis cet appareil. */
  remote() {
    return {
      listen: (onData, onError) => {
        const sub = { device: this, onData, onError, active: true, lastDeliveryAt: 0 };
        this.server.subs.add(sub);
        if (this.cache) {
          const cached = this.cache;
          this.sim.schedule(0, () => sub.active && onData(JSON.parse(cached), false));
        }
        if (this.online) this.deliver(sub, this.server.raw);
        else sub.lastDeliveryAt = -1;
        return () => {
          sub.active = false;
          this.server.subs.delete(sub);
        };
      },
      fetch: () => new Promise((resolve, reject) => {
        if (!this.online) {
          this.sim.schedule(this.delay(), () => reject(new Error("hors ligne")));
          return;
        }
        this.sim.schedule(this.delay(), () => {
          const raw = this.server.raw;
          this.sim.schedule(this.delay(), () => this.online ? resolve(raw ? JSON.parse(raw) : null) : reject(new Error("hors ligne")));
        });
      }),
      transact: (decide) => new Promise((resolve, reject) => {
        if (!this.online) {
          if (this.r() < 0.5) this.sim.schedule(this.delay(), () => reject(new Error("hors ligne")));
          return;
        }
        this.sim.schedule(this.delay(), () => {
          const decision = decide(this.server.raw ? JSON.parse(this.server.raw) : null);
          if (decision.write && new TextEncoder().encode(JSON.stringify(decision.state)).length > 1048576) {
            this.sim.schedule(this.delay(), () => reject(Object.assign(new Error("document trop gros"), { code: "invalid-argument" })));
            return;
          }
          if (decision.write) this.server.write(JSON.parse(JSON.stringify(decision.state)));
          if (this.r() < this.net.lostReply) return;
          this.sim.schedule(this.delay(), () => resolve(decision));
        });
      })
    };
  }
  /** Livraison d'une version du serveur à une écoute de cet appareil (dans l'ordre). */
  deliver(sub, raw) {
    if (!this.online) {
      sub.lastDeliveryAt = -1;
      return;
    }
    const at2 = Math.max(sub.lastDeliveryAt, this.sim.time + this.delay());
    sub.lastDeliveryAt = at2;
    this.sim.schedule(at2 - this.sim.time, () => {
      if (!sub.active) return;
      if (!this.online) {
        sub.lastDeliveryAt = -1;
        return;
      }
      if (this.r() < this.net.listenError) {
        sub.active = false;
        this.server.subs.delete(sub);
        sub.onError(new Error("\xE9coute coup\xE9e"));
        return;
      }
      this.cache = raw;
      sub.onData(raw ? JSON.parse(raw) : null, true);
    });
  }
  setOnline(on) {
    if (on === this.online) return;
    this.online = on;
    if (!on) this.sync.offline();
    else {
      for (const sub of this.server.subs) if (sub.device === this && sub.lastDeliveryAt === -1) this.deliver(sub, this.server.raw);
      this.sync.online();
    }
  }
  setForeground(on) {
    if (on === this.foreground) return;
    this.foreground = on;
    if (on) {
      this.sync.refresh();
      this.startTicking();
    } else this.stopTicking();
  }
  /** Comme l'appli au premier plan : chaque seconde, passage automatique et fin du temps. */
  startTicking() {
    this.stopTicking();
    const tick = () => {
      const s = this.store.state;
      const advanced = advanceTimeUp(s, this.now);
      if (advanced.completed.length) this.store.commit(advanced.state, { auto: true });
      else {
        const up = checkTimeUp(s, this.now);
        if (up.fired.length) this.store.commit(up.state, { auto: true });
      }
      this.tickEvent = this.sim.schedule(1e3, tick);
    };
    this.tickEvent = this.sim.schedule(1e3, tick);
  }
  stopTicking() {
    if (this.tickEvent) this.tickEvent.cancelled = true;
    this.tickEvent = null;
  }
};

// tests/application/sync-engine.test.ts
var FAST = { latency: 50, jitter: 0, lostReply: 0, listenError: 0 };
var titles2 = (s, list2 = 0) => s.lists[list2].tasks.map((t) => t.title);
async function setup() {
  const sim = new Simulation();
  const server = new Server();
  let s = createState();
  for (const title of ["A", "B", "C"]) s = addTask(s, s.currentListId, { title, minutes: 10 });
  s = startTask(s, s.currentListId, null, sim.time);
  s = commitStamp(createState(), s, sim.time, "init");
  server.write(s);
  const phone = new Device("t\xE9l\xE9phone", sim, server, random2(1), 0, { ...FAST }, s);
  const desktop = new Device("ordinateur", sim, server, random2(2), 0, { ...FAST }, s);
  phone.connect();
  desktop.connect();
  await sim.runUntil(sim.time + 1e3);
  const act = async (d, change) => {
    d.store.commit(change(d.store.state, d.now));
    await sim.runUntil(sim.time + 2e3);
  };
  return { sim, server, phone, desktop, act, listId: s.lists[0].id };
}
spec("G2", "une modification sur un appareil arrive sur l'autre", async () => {
  const { server, phone, desktop, act, listId } = await setup();
  await act(phone, (s) => addTask(s, listId, { title: "D" }));
  expect(titles2(desktop.store.state)).toEqual(["A", "B", "C", "D"]);
  expect(titles2(server.state)).toEqual(["A", "B", "C", "D"]);
});
spec("G7", "appli relanc\xE9e hors ligne avant le premier envoi : les modifications faites entre-temps sont envoy\xE9es", async () => {
  const { sim, server, phone, act, listId } = await setup();
  phone.setOnline(false);
  phone.store.commit(addTask(phone.store.state, listId, { title: "Hors ligne" }));
  phone.connect();
  await sim.runUntil(sim.time + 1e3);
  phone.setOnline(true);
  await act(phone, (s) => moveTask(s, s.lists[0].tasks[2].id, 1));
  await sim.runUntil(sim.time + 6e4);
  expect(titles2(server.state)).toContain("Hors ligne");
});
spec("G10", "r\xE9ponse d'envoi perdue : l'appareil reconna\xEEt sa propre \xE9criture (pas de faux conflit, le minuteur continue)", async () => {
  const { sim, server, phone, desktop, act, listId } = await setup();
  phone.net.lostReply = 1;
  await act(phone, (s) => completeTask(s, listId, s.lists[0].active.startedAtMs + 6e4));
  phone.net.lostReply = 0;
  await act(desktop, (s) => addTask(s, listId, { title: "D" }));
  await act(phone, (s) => pauseTask(s, listId, phone.now));
  await sim.runUntil(sim.time + 6e4);
  expect(phone.conflicts).toBe(0);
  const l = server.state.lists[0];
  expect(titles2(server.state)).toEqual(["B", "C", "D"]);
  expect(l.active.taskId).toBe(l.tasks[0].id);
  expect(sameData(phone.store.state.lists, server.state.lists)).toBe(true);
});
spec("G10", "r\xE9ponse perdue, puis hors ligne, appli relanc\xE9e : l'appareil reconna\xEEt encore sa propre \xE9criture", async () => {
  const { sim, server, phone, act, desktop, listId } = await setup();
  phone.net.lostReply = 1;
  phone.store.commit(completeTask(phone.store.state, listId, phone.now));
  await sim.runUntil(sim.time + 470);
  expect(titles2(server.state)).toEqual(["B", "C"]);
  phone.setOnline(false);
  phone.net.lostReply = 0;
  phone.store.commit(pauseTask(phone.store.state, listId, phone.now));
  await sim.runUntil(sim.time + 6e4);
  phone.connect();
  await act(desktop, (s) => addTask(s, listId, { title: "D" }));
  phone.setOnline(true);
  await sim.runUntil(sim.time + 6e4);
  expect(phone.conflicts).toBe(0);
  const l = server.state.lists[0];
  expect(titles2(server.state)).toEqual(["B", "C", "D"]);
  expect([l.active.taskId, l.active.startedAtMs]).toEqual([l.tasks[0].id, null]);
  expect(sameData(phone.store.state.lists, server.state.lists)).toBe(true);
});
spec("G10", "versions re\xE7ues pendant un envoi lent : toutes prises en compte, rien n'est perdu", async () => {
  const { sim, server, phone, desktop, act, listId } = await setup();
  phone.net.latency = 3e3;
  phone.store.commit(addTask(phone.store.state, listId, { title: "P" }));
  phone.sync.refresh();
  await sim.runUntil(sim.time + 500);
  await act(desktop, (s) => addTask(s, listId, { title: "D" }));
  await sim.runUntil(sim.time + 6e4);
  expect(sameData(phone.store.state.lists, server.state.lists)).toBe(true);
  expect(titles2(server.state).sort()).toEqual(["A", "B", "C", "D", "P"]);
});
spec("G3", "termin\xE9e sur un appareil, mise \xAB plus tard \xBB sur l'autre en m\xEAme temps : elle reste termin\xE9e", async () => {
  const { sim, server, phone, desktop, listId } = await setup();
  phone.setOnline(false);
  desktop.setOnline(false);
  const b = phone.store.state.lists[0].tasks[1].id;
  phone.store.commit(completeTask(phone.store.state, listId, phone.now, b));
  desktop.store.commit(moveToLater(desktop.store.state, b, desktop.now));
  desktop.setOnline(true);
  await sim.runUntil(sim.time + 1e4);
  phone.setOnline(true);
  await sim.runUntil(sim.time + 6e4);
  const s = server.state;
  expect(s.done.some((t) => t.id === b)).toBe(true);
  expect(s.later.some((t) => t.id === b)).toBe(false);
});
spec("G3", "supprim\xE9e sur un appareil, d\xE9plac\xE9e dans une autre liste sur l'autre en m\xEAme temps : elle ne revient pas", async () => {
  const { sim, server, phone, desktop, act, listId } = await setup();
  await act(desktop, (s2) => createList(s2, "Maison"));
  phone.setOnline(false);
  desktop.setOnline(false);
  const c = phone.store.state.lists[0].tasks[2].id;
  phone.store.commit(deleteTask(phone.store.state, c, phone.now));
  const maison = desktop.store.state.lists[1].id;
  desktop.store.commit(moveTaskToList(desktop.store.state, c, maison, desktop.now));
  desktop.setOnline(true);
  await sim.runUntil(sim.time + 1e4);
  phone.setOnline(true);
  await sim.runUntil(sim.time + 6e4);
  const s = server.state;
  expect(s.lists.some((l) => l.tasks.some((t) => t.id === c))).toBe(false);
  expect(listId).toBe(s.lists[0].id);
});
spec("G6", "journal des suppressions : relu, il garde les m\xEAmes identifiants (sinon chaque appareil en inventait)", () => {
  let s = createState();
  s = addTask(s, s.currentListId, { title: "A" });
  const id = s.lists[0].tasks[0].id;
  s = moveToLater(s, id, 1e3);
  s = reactivateLater(s, id, s.currentListId);
  s = deleteTask(s, id, 2e3);
  const once = normalizeState(JSON.parse(JSON.stringify(s)));
  const twice = normalizeState(JSON.parse(JSON.stringify(once)));
  expect(once.trash.map((t) => t.id)).toEqual([id, id]);
  expect(twice.trash).toEqual(once.trash);
});
spec("G8", "changements automatiques faits sans \xEAtre \xE0 jour : remplac\xE9s par le serveur, puis refaits dat\xE9s", async () => {
  const { sim, server, phone, listId } = await setup();
  let s = updateSettings(phone.store.state, { autoAdvance: true });
  phone.store.commit(s);
  await sim.runUntil(sim.time + 2e3);
  phone.setOnline(false);
  phone.startTicking();
  await sim.runUntil(sim.time + 11 * 6e4);
  expect(titles2(phone.store.state)).toEqual(["B", "C"]);
  expect(phone.sync.hasLocalChanges).toBe(false);
  phone.setOnline(true);
  await sim.runUntil(sim.time + 5e3);
  s = server.state;
  expect(titles2(s)).toEqual(["B", "C"]);
  expect(s.lists[0].active.taskId).toBe(s.lists[0].tasks[0].id);
  expect(listId).toBe(s.lists[0].id);
});
spec("G2", "la liste ouverte est la m\xEAme sur tous les appareils : celle choisie en dernier", async () => {
  const { phone, desktop, act } = await setup();
  await act(phone, (s) => createList(s, "Maison"));
  expect(desktop.store.state.lists.map((l) => l.name)).toEqual(["Ma liste", "Maison"]);
  expect(desktop.store.state.currentListId).toBe(desktop.store.state.lists[1].id);
  await act(desktop, (s) => setCurrentList(s, s.lists[0].id));
  expect(phone.store.state.currentListId).toBe(phone.store.state.lists[0].id);
});
spec("G2", "liste ouverte chang\xE9e sur un appareil pendant une modification sur l'autre : le changement de liste gagne", () => {
  const base = createList(createState(), "Maison");
  const first = base.lists[0].id, home = base.lists[1].id;
  const local = setCurrentList(base, first);
  const remote = addTask(base, home, { title: "Linge" });
  expect(mergeStates(local, remote, base, 1e6, "ici").state.currentListId).toBe(first);
  expect(mergeStates(addTask(base, first, { title: "Mails" }), setCurrentList(base, first), base, 1e6, "ici").state.currentListId).toBe(first);
});
spec("G11", "document trop gros sur le serveur (historique) : la prochaine modification le ram\xE8ne sous la limite et passe", async () => {
  const { sim, server, phone, desktop, act, listId } = await setup();
  const big = normalizeState(JSON.parse(server.raw));
  const notes = "x".repeat(900);
  big.done = Array.from({ length: 1400 }, (_, i) => ({ id: "d" + i, title: "Fait " + i, emoji: "\u2705", minutes: 10, spentSec: 600, notes, completedAtMs: sim.time - i * 6e4, listId, listName: "Ma liste" }));
  server.write(commitStamp(null, big, sim.time, "ancien"));
  await sim.runUntil(sim.time + 2e3);
  expect(new TextEncoder().encode(server.raw).length > 1048576).toBe(true);
  await act(phone, (s) => addTask(s, listId, { title: "D" }));
  await sim.runUntil(sim.time + 6e4);
  expect(new TextEncoder().encode(server.raw).length <= 1048576).toBe(true);
  expect(titles2(server.state)).toContain("D");
  expect(server.state.done[0].id).toBe("d0");
  expect(sameData(desktop.store.state.lists, server.state.lists)).toBe(true);
});

// tests/application/sync-fuzz.test.ts
var SECOND = 1e3;
var MINUTE = 6e4;
function initialState(now) {
  let s = createState();
  s = updateSettings(s, { autoAdvance: true });
  for (const [title, minutes] of [["Mails", 2], ["Rapport", 3], ["Appel", 1]]) s = addTask(s, s.currentListId, { title, minutes });
  s = createList(s, "Maison");
  for (const [title, minutes] of [["Linge", 2], ["Courses", 4]]) s = addTask(s, s.currentListId, { title, minutes });
  s = setCurrentList(s, s.lists[0].id);
  s = startTask(s, s.lists[0].id, null, now);
  return commitStamp(createState(), s, now, "init");
}
var anyTask = (s, r) => {
  const all2 = s.lists.flatMap((l) => l.tasks.map((t) => ({ list: l, task: t })));
  return all2.length ? pick2(r, all2) : null;
};
var ACTIONS2 = {
  add: (s, _now, r, ledger) => {
    const list2 = pick2(r, s.lists);
    const next = addTask(s, list2.id, { title: "Nouvelle " + Math.floor(r() * 1e3), minutes: pick2(r, [1, 2, 5]) });
    const added = getList(next, list2.id).tasks.find((t) => !list2.tasks.some((x) => x.id === t.id));
    if (added) ledger.created.add(added.id);
    return next;
  },
  complete: (s, now, r, ledger) => {
    const list2 = pick2(r, s.lists);
    if (!list2.active) return s;
    ledger.removed.add(list2.active.taskId);
    return completeTask(s, list2.id, now);
  },
  toggle: (s, now, r) => toggleTimer(s, pick2(r, s.lists).id, now),
  remove: (s, now, r, ledger) => {
    const x = anyTask(s, r);
    if (!x) return s;
    ledger.removed.add(x.task.id);
    return deleteTask(s, x.task.id, now);
  },
  rename: (s, _now, r) => {
    const x = anyTask(s, r);
    return x ? updateTask(s, x.task.id, { title: x.task.title + "!" }) : s;
  },
  reorder: (s, _now, r) => {
    const x = anyTask(s, r);
    return x ? moveTask(s, x.task.id, pick2(r, [-1, 1])) : s;
  },
  later: (s, now, r) => {
    const x = anyTask(s, r);
    return x ? moveToLater(s, x.task.id, now) : s;
  },
  backFromLater: (s, _now, r) => s.later.length ? reactivateLater(s, pick2(r, s.later).id, pick2(r, s.lists).id) : s,
  skip: (s, now, r) => skipTask(s, pick2(r, s.lists).id, now),
  switchList: (s, _now, r) => setCurrentList(s, pick2(r, s.lists).id),
  minutes: (s, _now, r) => {
    const x = anyTask(s, r);
    return x ? updateTask(s, x.task.id, { minutes: pick2(r, [1, 3, 10]) }) : s;
  },
  openList: (s, _now, r) => setCurrentList(s, pick2(r, s.lists).id),
  newList: (s, _now, r) => s.lists.length < 4 ? createList(s, "Liste " + Math.floor(r() * 100)) : s,
  dropList: (s, now, r) => s.lists.length > 1 && r() < 0.3 ? deleteList(s, pick2(r, s.lists.slice(1)).id, now) : s,
  settings: (s, _now, r) => updateSettings(s, { accent: pick2(r, ["blue", "green", "red"]), sound: r() < 0.5 })
};
var ACTION_NAMES = Object.keys(ACTIONS2);
var content = (s) => ({
  ...s,
  updatedAtMs: 0,
  writer: null,
  lists: s.lists.map((l) => ({ ...l, alertedTaskId: null }))
});
async function syncScenario(seed, opts) {
  const r = random2(seed);
  const sim = new Simulation();
  const server = new Server();
  const start = initialState(sim.time);
  server.write(start);
  const ledger = { created: new Set(start.lists.flatMap((l) => l.tasks.map((t) => t.id))), removed: /* @__PURE__ */ new Set(), concurrentEdits: false };
  const net = () => ({ latency: 20 + Math.floor(r() * 200), jitter: Math.floor(r() * 800), lostReply: r() < 0.3 ? 0.15 : 0, listenError: r() < 0.3 ? 0.03 : 0 });
  const devices = Array.from({ length: opts.devices }, (_, i) => new Device(["t\xE9l\xE9phone", "ordinateur", "tablette"][i], sim, server, r, Math.round((r() - 0.5) * 2 * (r() < 0.5 ? 5 * SECOND : 3 * MINUTE)), net(), start));
  for (const d of devices) {
    d.connect();
    d.startTicking();
  }
  const trace = opts.trace ?? (() => {
  });
  let actor = devices[0];
  if (!opts.concurrent) for (const other of devices.slice(1)) other.setForeground(false);
  for (let step = 0; step < opts.steps; step++) {
    await sim.runUntil(sim.time + Math.floor(r() * (r() < 0.2 ? 90 * SECOND : 3 * SECOND)));
    const roll = r();
    const d = opts.concurrent ? pick2(r, devices) : actor;
    if (roll < 0.08) {
      d.setOnline(!d.online);
      trace(`${step} ${d.name} ${d.online ? "en ligne" : "hors ligne"}`);
    } else if (roll < 0.14) {
      d.setForeground(!d.foreground);
      trace(`${step} ${d.name} ${d.foreground ? "premier plan" : "en veille"}`);
    } else if (roll < 0.16) {
      d.connect();
      trace(`${step} ${d.name} relanc\xE9e`);
    } else if (roll < 0.19) {
      const cur = server.state;
      const list2 = pick2(r, cur.lists);
      const next = addTask(cur, list2.id, { title: "Par Claude", minutes: 5 });
      const added = getList(next, list2.id).tasks.find((t) => !list2.tasks.some((x) => x.id === t.id));
      if (added) ledger.created.add(added.id);
      server.write(commitStamp(cur, next, sim.time, "claude"));
      trace(`${step} connecteur ajoute`);
    } else if (!opts.concurrent && roll < 0.22) {
      await quiesce(sim, devices);
      actor = pick2(r, devices);
      for (const other of devices) if (other !== actor) other.setForeground(false);
      trace(`${step} \u2192 ${actor.name}`);
    } else {
      const name = pick2(r, ACTION_NAMES);
      const changed = d.store.commit(ACTIONS2[name](d.store.state, d.now, r, ledger));
      trace(`${step} ${d.name} ${name}${changed ? "" : " (rien)"}`);
    }
    opts.onStep?.(step, devices, server);
  }
  const idle = await quiesce(sim, devices);
  opts.onEnd?.(devices, server);
  const failures = [];
  const fail = (msg) => failures.push(`graine ${seed} : ${msg}`);
  if (!idle) fail("la synchro ne s'arr\xEAte jamais");
  const final = server.state;
  for (const d of devices) {
    if (d.sync.hasLocalChanges) fail(`S1 ${d.name} a encore des modifications \xE0 envoyer`);
    if (!sameData(content(d.store.state), content(final))) fail(`S1 ${d.name} ne montre pas la version du serveur`);
  }
  const inLists = final.lists.flatMap((l) => l.tasks.map((t) => t.id));
  const placed = [...inLists, ...final.later.map((t) => t.id)];
  for (const id of ledger.removed) if (placed.includes(id)) fail(`S2 la t\xE2che ${id} est revenue`);
  const everywhere = /* @__PURE__ */ new Set([...placed, ...final.done.map((t) => t.id), ...final.trash.map((t) => t.id)]);
  for (const id of ledger.created) if (!everywhere.has(id)) fail(`S3 la t\xE2che ${id} a disparu`);
  if (new Set(placed).size !== placed.length) fail("S4 t\xE2che en double");
  if (new Set(final.done.map((t) => t.id)).size !== final.done.length) fail("S4 termin\xE9e en double");
  for (const l of final.lists) if (l.active && l.tasks[0]?.id !== l.active.taskId) fail(`S4 t\xE2che en cours pas en t\xEAte dans ${l.name}`);
  if (!opts.concurrent) {
    for (const d of devices) if (d.conflicts) fail(`S5 ${d.name} a signal\xE9 ${d.conflicts} conflit(s) sans modification simultan\xE9e`);
  }
  return failures;
}
async function quiesce(sim, devices) {
  for (const d of devices) d.stopTicking();
  for (const d of devices) {
    d.setOnline(true);
    if (!d.foreground) d.setForeground(true);
    d.stopTicking();
    d.sync.refresh();
  }
  const idle = await sim.runUntilIdle(30 * MINUTE);
  for (const d of devices) d.startTicking();
  return idle;
}
var SCENARIOS2 = 150;
spec("G2", `synchro : ${SCENARIOS2} sc\xE9narios au hasard \xE0 2 ou 3 appareils, un seul qui agit \xE0 la fois (S1\u2013S5)`, async () => {
  const failures = [];
  for (let seed = 1; seed <= SCENARIOS2 && failures.length < 6; seed++) failures.push(...await syncScenario(seed, { devices: 2 + seed % 2, steps: 40, concurrent: false }));
  expect(failures).toEqual([]);
});
spec("G7", `synchro : ${SCENARIOS2} sc\xE9narios au hasard avec modifications simultan\xE9es (S1\u2013S4)`, async () => {
  const failures = [];
  for (let seed = 1001; seed <= 1e3 + SCENARIOS2 && failures.length < 6; seed++) failures.push(...await syncScenario(seed, { devices: 2 + seed % 2, steps: 40, concurrent: true }));
  expect(failures).toEqual([]);
});

// tests/browser.ts
var esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;");
var $ = (id) => document.getElementById(id);
var unit = await runAll();
var e2e = [];
var e2eDate = null;
try {
  const r = await (await fetch("e2e-results.json")).json();
  e2e = r.results;
  e2eDate = r.ranAt;
} catch {
}
var all = [...unit.map((r) => ({ ...r, kind: "unitaire" })), ...e2e.map((r) => ({ ...r, kind: "E2E" }))];
var unitOk = unit.filter((r) => r.ok).length;
var e2eOk = e2e.filter((r) => r.ok).length;
$("totals").innerHTML = `<span class="pill ${unitOk === unit.length ? "ok" : "ko"}">Unitaires : ${unitOk}/${unit.length}</span><span class="pill ${e2eOk === e2e.length ? "ok" : "ko"}">E2E : ${e2eOk}/${e2e.length}${e2eDate ? " \xB7 " + new Date(e2eDate).toLocaleDateString("fr-FR") : ""}</span><span class="pill">${SPECS.length} sp\xE9cifications</span>`;
var html = "";
var group = null;
for (const s of SPECS) {
  if (s.group !== group) {
    group = s.group;
    html += `<h2>${esc(group)}</h2>`;
  }
  const ts = all.filter((r) => r.specId === s.id);
  const ko = ts.some((r) => !r.ok);
  html += `<div class="spec ${ko || !ts.length ? "ko" : ""}"><div class="spec-head"><span class="sid">${s.id}</span><span class="stitle">${esc(s.title)}</span>
    <span class="badge">${ts.length ? (ko ? "\u2717 " : "\u2713 ") + ts.filter((r) => r.ok).length + "/" + ts.length : "non test\xE9e"}</span></div>
    <p class="sdetail">${esc(s.detail)}</p>
    <ul class="tests">${ts.map((r) => `<li class="${r.ok ? "" : "ko"}"><span class="kind">${r.kind}</span>${r.ok ? "\u2713" : "\u2717"} ${esc(r.name)}${r.ok ? "" : " \u2014 " + esc(r.error || "")}</li>`).join("")}</ul></div>`;
}
$("out").innerHTML = html;
