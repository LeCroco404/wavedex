// Accès à IndexedDB : la collection reste dans ce navigateur.
const NAME = 'wavedex';
const TABLE = 'captures';

function open() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(NAME, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(TABLE, { keyPath: 'id' });
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function run(mode, action) {
  const db = await open();
  try {
    return await new Promise((resolve, reject) => {
      const transaction = db.transaction(TABLE, mode);
      const request = action(transaction.objectStore(TABLE));
      transaction.oncomplete = () => resolve(request.result);
      transaction.onerror = () => reject(transaction.error);
      transaction.onabort = () => reject(transaction.error);
    });
  } finally {
    db.close();
  }
}

export const store = {
  all: () => run('readonly', (table) => table.getAll()),
  put: (capture) => run('readwrite', (table) => table.put(capture)),
  remove: (id) => run('readwrite', (table) => table.delete(id)),
  clear: () => run('readwrite', (table) => table.clear()),
};
