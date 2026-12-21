export type AboutInline = string | {strong: string};

export type AboutImage = {src: string; alt: string; width: number; height: number};

export type AboutBlock =
 | {type: 'paragraph'; parts: AboutInline[]}
 | {type: 'gallery'; images: AboutImage[]};

export const aboutTitle = 'Qui sommes-nous ?';

export const aboutBlocks: AboutBlock[] = [
 {
  type: 'paragraph',
  parts: ['Nous sommes une équipe dynamique et engagée dans le partage de la culture littéraire au plus grand nombre.']
 },
 {
  type: 'paragraph',
  parts: [
   'Notre démarche vient du constat suivant : les boîtes à livres, souvent poussées par des entreprises locales et citoyennes, ne sont pas répertoriées. Nous tombons dessus en nous baladant, ce sont de jolis arrêts sur notre chemin. ',
   {strong: 'Pourquoi ne pas permettre à tous de savoir où se situe telle ou telle boîte à livre? Savoir si tel ou tel titre se trouve à l\'intérieur?'}
  ]
 },
 {
  type: 'paragraph',
  parts: ['Cette démarche pourrait permettre à n\'importe quelle personne d\'avoir un accès facile et gratuit aux livres.']
 },
 {
  type: 'paragraph',
  parts: [
   {strong: 'Nous croyons sincèrement qu\'une approche numérique et cartographique permettra de démocratiser l\'accessibilité à la lecture pour tous, mais aussi d\'initier ou de renforcer le partage et la réutilisation des ouvrages pour que le plus grand nombre y ait accès !'}
  ]
 },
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
 }
];
