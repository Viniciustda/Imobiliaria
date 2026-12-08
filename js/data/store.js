/**
 * @file store.js
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Picks the listing store: Firebase when it is configured, the demo store otherwise.
 */

import { isDemoMode } from '../config.js';

let storePromise = null;

/**
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Loads the store module once.
 *
 * @return promise of the store module (listPublic, listAll, get, create, update, remove, setSold,
 *         setFeatured, setHidden, signIn, signOut, onAuthChange, isAdmin)
 */
export function getStore() {
  if (!storePromise) {
    storePromise = isDemoMode ? import('./demo-store.js') : import('./firebase-store.js');
  }
  return storePromise;
}
