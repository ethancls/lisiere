export type AboutInline = string | {em: string} | {sup: string};

export type AboutImage = {src: string; alt: string; width: number; height: number};

export type AboutBlock =
 | {type: 'lead'; text: string}
 | {type: 'heading'; text: string}
 | {type: 'paragraph'; parts: AboutInline[]}
 | {type: 'quote'; text: string}
 | {type: 'list'; items: string[]}
 | {type: 'gallery'; images: AboutImage[]}
 | {type: 'notes'; items: {mark: string; text: string}[]}
 | {type: 'sources'; items: string[]};

export const aboutTitle = 'Qui sommes nous';

export const aboutBlocks: AboutBlock[] = [
 {type: 'lead', text: '« Prenez, lisez, emportez, déposez des livres quand vous voulez, comme vous voulez », voilà le mode d’emploi.'},
 {type: 'heading', text: 'Qu’est-ce que c’est?'},
 {
  type: 'paragraph',
  parts: [
   'Apparues en France dans les années 2000, les boîtes à livre (ou boîte à lire) se sont multipliées en France (10 000 recensées en 2023 contre 2 000 en 2017). Ce sont des micro-bibliothèques dans lesquelles chacun peut venir déposer ou emprunter des livres (mais aussi des magazines, dvd, etc.). Elles sont présentes dans plus de 82 pays à travers tous les continents. Leur répartition en France est très étendue, on retrouve des boîtes à livres dans toutes les régions et toutes les formes d’unités urbaines (que ce soit urbaines ou rurales). Son ambition est d’encourager l’économie circulaire et de favoriser l’accès à la culture pour tous. Cela se rapproche de plusieurs concepts d’espaces de partages gratuits, comme les ',
   {em: 'Give-Box'},
   {sup: '1'},
   ' ou encore le ',
   {em: 'Book crossing'},
   {sup: '2'},
   '. Les boîtes à livres viennent d’initiatives usagères et non d’actions gouvernementales ou municipales. C’est une forme d’urbanisme sporadique.'
  ]
 },
 {type: 'heading', text: 'A quoi ça sert?'},
 {
  type: 'paragraph',
  parts: [
   'La boîte à livres apparaît alors comme la matérialisation et la participation à l’universalisme de la culture.',
   {sup: '3'},
   ' Ce sont des espaces de socialisation, les utilisateurs discutent entre eux, partagent des expériences et/ou des livres aux abords de ces endroits.'
  ]
 },
 {type: 'heading', text: 'Qui utilise les boîtes à livre ?'},
 {type: 'paragraph', parts: ['Tout le monde peut venir et consulter les boîtes à livre.']},
 {
  type: 'paragraph',
  parts: [
   'Les enquêtes nationales françaises sur la lecture ne mentionnent généralement pas les boîtes à livres, les rendant invisibles dans les statistiques officielles. Cependant, des enquêtes individuelles ont été menées, permettant d’avoir une idée de l’impact et de l’utilisation des boîtes à livres en France. Les boîtes à livres sont le produit d’une mobilisation des usagers tant pour alimenter les rayonnages que pour s’y servir. L’ajustement entre l’offre et la demande n’est pas toujours parfait mais un équilibre s’installe le plus souvent qui permet aux boîtes à livres de connaître une certaine pérennité. Les utilisateurs s’intéressent à cette forme d’offre de livres et à la liberté qu’elle propose lors de leurs pérégrinations. Cependant leur boîte principalement fréquentée se trouve à proximité des domiciles de la moitié des répondants, et se trouve souvent sur les trajets réguliers des usagers. Les personnes consultant les boîtes à livres n’y viennent pas chercher un titre précis (même si certains auteurs sont sur-représentés). Le hasard et la gratuité',
   {sup: '4'},
   ' joue un grand rôle dans l’appréciation de ces espaces de partage. Les amateurs de boîtes à livres viennent également plus souvent récupérer des œuvres de fiction et des romans à l’intérieur de celles- ci.'
  ]
 },
 {type: 'quote', text: '“Le succès prend sa source dans le souhait de conférer une « seconde vie aux livres ». (Poissenot, 2024)'},
 {type: 'heading', text: 'Est-ce de la concurrence illégale aux bibliothèques?'},
 {
  type: 'paragraph',
  parts: [
   'On pourrait penser que les boîtes à livre concurrencent les librairies et les bibliothèques. Si les livres y sont gratuits, le marché du livre n’est-il pas en danger? Il n’y a pas de concurrence directe aux bibliothèques, les boîtes à livres captent les non usagers des bibliothèques. De même qu’elles n’empêchent pas l’achat de livres neufs ou de seconde main. Il s’agit d’une forme de complémentarité de toutes ces pratiques autour des livres.'
  ]
 },
 {type: 'heading', text: 'Comment les reconnaître ?'},
 {
  type: 'paragraph',
  parts: [
   'Les boîtes à livres peuvent prendre plusieurs formes différentes, de l’abribus reconverti à la boîte en bois en forme de maison en passant par la cabine téléphonique. Devant ce succès, on repère plusieurs tentatives de la part d’organismes et d’entreprises pour “surfer” sur cette vague. C’est ainsi qu’on peut analyser le projet ',
   {em: 'Vivalivres'},
   ' lancé par le groupe Casino. Il a été envisagé de créer des petites bibliothèques de 4 rayonnages en accès libre, devant les magasins implantés en zones rurales. Les deux premières ',
   {em: '« petites bibliothèques libres »'},
   ' ont été inaugurées à la fin du mois d’août 2016 en Seine-et-Marne et en Isère.',
   {sup: '5'}
  ]
 },
 {type: 'paragraph', parts: ['Quelques exemples de boîtes à livres:']},
 {type: 'list', items: ['Paris (75)', 'Bruges (Gironde 33)', 'Montarbe (31)', 'Torcy (77)']},
 {
  type: 'gallery',
  images: [
   {
    src: '/about/boite-peinte.webp',
    alt: 'Boîte à livres peinte de motifs colorés, avec une vitrine où sont rangés des livres',
    width: 327,
    height: 210
   },
   {
    src: '/about/boite-vitree-toit-gris.webp',
    alt: 'Boîte à livres vitrée à toit gris, avec des livres sur plusieurs étagères et des fleurs au pied',
    width: 244,
    height: 210
   },
   {
    src: '/about/boite-bois-verte.webp',
    alt: 'Petite armoire en bois vert et blanc, au toit en pointe, portant l’inscription « Boîte à livres », avec des livres sur quatre étagères',
    width: 600,
    height: 800
   },
   {
    src: '/about/passeurs-de-livres.webp',
    alt: 'Boîte à livres vitrée sur pieds, portant l’inscription « Passeurs de livres », avec des livres visibles derrière la vitre',
    width: 600,
    height: 800
   }
  ]
 },
 {type: 'heading', text: 'Où trouver une boîte à livre ?'},
 {type: 'paragraph', parts: ['Ouvrez l’onglet “Carte” juste au-dessus !!']},
 {
  type: 'notes',
  items: [
   {
    mark: '1',
    text: 'Inventé en 2011 à Berlin par Andreas Richter, le concept des give-box est de déposer dans des boîtes des livres, jouets, DVD, vêtements, etc. dont on ne se sert plus.'
   },
   {
    mark: '2',
    text: 'Le bookcrossing (BC ou BX), « livre voyageur », « libérez un livre » ou « passe-livre » est une activité dont le principe est de faire circuler des livres en les « libérant » dans la nature pour qu’ils puissent être retrouvés et lus par d’autres personnes, qui les reposeront à leur tour. Ron Hornbaker a eu l’idée de créer BookCrossing en mars 2001.'
   },
   {mark: '3', text: '(Poissenot, 2024)'},
   {mark: '4', text: '(Poissenot, 2024)'},
   {mark: '5', text: '(Poissenot, 2016)'}
  ]
 },
 {
  type: 'sources',
  items: [
   'Claude Poissenot. Usages et usagers des boîtes à livres. IUT NANCY-CHARLEMAGNE. Université de Lorraine, Nancy, FRA.; Centre de recherche sur les médiations (Crem) / Université de Lorraine.2024.',
   'Romane Fraysse. La petite histoire des boîtes à livres, bibliothèques ouvertes qui parsèment nos rues, 2025',
   'Clara PASIAN, Vers une nouvelle vie : les boîtes à livres, 2023'
  ]
 }
];
