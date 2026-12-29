// Cible explicite des tests d'intégration : aucune valeur par défaut, jamais la production.
const local = (name) => {
 const value = process.env[name];
 if (!value) throw new Error(`${name} est obligatoire : aucune cible par défaut (voir README, « Tests d'intégration »).`);
 if (!URL.canParse(value)) throw new Error(`${name} n'est pas une URL valide.`);
 const url = new URL(value);
 if (url.hostname !== '127.0.0.1') throw new Error(`${name} doit viser 127.0.0.1.`);
 return url;
};

const server = (name) => {
 const url = local(name);
 if (url.port === '5173') throw new Error(`${name} vise le port 5173, réservé au service de production : utilisez un serveur de test.`);
 return url;
};

export function testTarget({origin = false, databasePrefix = false} = {}) {
 const base = server('BASE_URL');
 if (origin) server('ORIGIN');
 const {pathname} = local('POSTGRES_URL');
 if (databasePrefix ? !pathname.startsWith('/clap_books_test') : pathname !== '/clap_books_test') throw new Error('POSTGRES_URL doit viser la base de test clap_books_test.');
 return base;
}
