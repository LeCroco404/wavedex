// Accès à IndexedDB : tout reste dans ce navigateur.
const NAME = 'wavedex';
const VERSION = 2;

function open() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(NAME, VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      for (const table of ['captures', 'cells']) {
        if (!db.objectStoreNames.contains(table)) db.createObjectStore(table, { keyPath: 'id' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function table(name) {
  async function run(mode, action) {
    const db = await open();
    try {
      return await new Promise((resolve, reject) => {
        const transaction = db.transaction(name, mode);
        const request = action(transaction.objectStore(name));
        transaction.oncomplete = () => resolve(request.result);
        transaction.onerror = () => reject(transaction.error);
        transaction.onabort = () => reject(transaction.error);
      });
    } finally {
      db.close();
    }
  }
  return {
    all: () => run('readonly', (rows) => rows.getAll()),
    get: (id) => run('readonly', (rows) => rows.get(id)),
    put: (row) => run('readwrite', (rows) => rows.put(row)),
    remove: (id) => run('readwrite', (rows) => rows.delete(id)),
    clear: () => run('readwrite', (rows) => rows.clear()),
  };
}

export const store = table('captures'); // la collection
export const cells = table('cells'); // les zones WiGLE déjà téléchargées
