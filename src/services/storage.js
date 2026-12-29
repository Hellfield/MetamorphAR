/**
 * Local persistence with IndexedDB (guide section 7).
 *
 * Body data lives only here, on this device. It is never sent to a server and
 * never stored in localStorage. IndexedDB is not encrypted: anyone with access
 * to this browser profile can read it.
 *
 * Schema versions (DB_VERSION). Every change to stores or indexes bumps the
 * version and adds a step to `upgrade`, which runs once per old version so
 * any older database reaches the current shape:
 *   1 — `measurementRecords` store (keyPath `id`), index `recordedOn`.
 */

// The app's former name. Renaming the database would leave saved records behind.
export const DB_NAME = 'metamorphar'
export const DB_VERSION = 1

export const STORES = Object.freeze({
  measurementRecords: 'measurementRecords',
})

/** @type {Promise<IDBDatabase> | null} */
let dbPromise = null

/**
 * Error raised when IndexedDB cannot be used (unsupported, blocked, quota,
 * private mode restrictions). `cause` keeps the original error.
 */
export class StorageError extends Error {
  /**
   * @param {string} message
   * @param {unknown} [cause]
   */
  constructor(message, cause) {
    super(message, { cause })
    this.name = 'StorageError'
  }
}

/**
 * Applies every schema step between the stored version and DB_VERSION.
 * @param {IDBDatabase} db
 * @param {number} oldVersion  0 when the database is new
 */
function upgrade(db, oldVersion) {
  if (oldVersion < 1) {
    const records = db.createObjectStore(STORES.measurementRecords, { keyPath: 'id' })
    records.createIndex('recordedOn', 'recordedOn', { unique: false })
  }
}

/**
 * Opens (and creates or upgrades) the database once per page load.
 * @returns {Promise<IDBDatabase>}
 */
export function openDatabase() {
  if (dbPromise) return dbPromise

  dbPromise = new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new StorageError('IndexedDB no está disponible en este navegador.'))
      return
    }

    let request
    try {
      request = indexedDB.open(DB_NAME, DB_VERSION)
    } catch (error) {
      reject(new StorageError('No se pudo abrir el almacenamiento local.', error))
      return
    }

    request.onupgradeneeded = (event) => {
      upgrade(request.result, event.oldVersion)
    }

    request.onsuccess = () => {
      const db = request.result
      // Another tab is upgrading or deleting the database: release it so that
      // operation is not blocked, and reopen on the next call.
      db.onversionchange = () => {
        db.close()
        dbPromise = null
      }
      db.onclose = () => {
        dbPromise = null
      }
      resolve(db)
    }

    request.onerror = () => {
      reject(new StorageError('No se pudo abrir el almacenamiento local.', request.error))
    }

    // `blocked` is not an error: the request stays pending until the other
    // connection closes, which other tabs do in their `onversionchange`.
  })

  // A failed open must not be cached: the next call tries again.
  dbPromise.catch(() => {
    dbPromise = null
  })

  return dbPromise
}

/**
 * Runs `work` inside one transaction and resolves when it commits, with the
 * value of the last request `work` returns (if any).
 *
 * @template T
 * @param {string} storeName
 * @param {IDBTransactionMode} mode
 * @param {(store: IDBObjectStore) => IDBRequest<T> | void} work
 * @returns {Promise<T | undefined>}
 */
export async function runTransaction(storeName, mode, work) {
  const db = await openDatabase()

  return new Promise((resolve, reject) => {
    let transaction
    try {
      transaction = db.transaction(storeName, mode)
    } catch (error) {
      reject(new StorageError('No se pudo acceder al almacenamiento local.', error))
      return
    }

    /** @type {IDBRequest<T> | void} */
    let request
    try {
      request = work(transaction.objectStore(storeName))
    } catch (error) {
      transaction.abort()
      reject(new StorageError('No se pudo completar la operación.', error))
      return
    }

    transaction.oncomplete = () => resolve(request ? request.result : undefined)
    transaction.onerror = () => {
      reject(new StorageError('No se pudo completar la operación.', transaction.error))
    }
    transaction.onabort = () => {
      const quota = transaction.error?.name === 'QuotaExceededError'
      reject(
        new StorageError(
          quota
            ? 'No hay espacio suficiente en este dispositivo para guardar.'
            : 'No se pudo completar la operación.',
          transaction.error,
        ),
      )
    }
  })
}

/**
 * Deletes the whole database (every store) from this device.
 * @returns {Promise<void>}
 */
export async function deleteDatabase() {
  if (dbPromise) {
    try {
      const db = await dbPromise
      db.close()
    } catch {
      // The open failed; there is nothing to close.
    }
    dbPromise = null
  }

  if (typeof indexedDB === 'undefined') return

  await new Promise((resolve, reject) => {
    const request = indexedDB.deleteDatabase(DB_NAME)
    request.onsuccess = () => resolve(undefined)
    request.onerror = () => {
      reject(new StorageError('No se pudieron borrar los datos guardados.', request.error))
    }
    // On `blocked` the deletion waits for other tabs to close their
    // connection (see `onversionchange` above), then succeeds.
  })
}
