/**
 * @file demo-store.js
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Listing store kept in the browser localStorage, used in demo mode.
 *
 * It has the same functions as firebase-store.js.
 */

import { adminEmail } from '../config.js';
import { SAMPLE_LISTINGS } from './sample-listings.js';

const LISTINGS_KEY = 'walter-abel-demo-listings';
const NEXT_CODE_KEY = 'walter-abel-demo-next-code';
const SESSION_KEY = 'walter-abel-demo-session';
const FIRST_CODE = 101;
const DAY_IN_MS = 86400000;

const DEMO_USER = { email: adminEmail, displayName: 'Walter', emailVerified: true };
const authListeners = new Set();

/**
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Builds the first set of listings from the samples.
 *
 * @return array of listings with ids and dates
 */
function buildSeed() {
  const now = Date.now();
  return SAMPLE_LISTINGS.map((sample, index) => ({
    ...sample,
    id: `demo-${index + 1}`,
    photos: [],
    coverIndex: 0,
    createdAt: now - index * DAY_IN_MS,
    updatedAt: now - index * DAY_IN_MS,
  }));
}

/**
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Reads all listings from localStorage, seeding them on the first run.
 *        Listings saved before the hidden field existed count as visible.
 *
 * @return array of listings
 */
function readListings() {
  try {
    const stored = JSON.parse(localStorage.getItem(LISTINGS_KEY));
    if (Array.isArray(stored)) return stored.map((listing) => ({ ...listing, hidden: listing.hidden === true }));
  } catch {
    // Broken or missing data falls back to the seed.
  }
  const seed = buildSeed();
  writeListings(seed);
  localStorage.setItem(NEXT_CODE_KEY, String(FIRST_CODE + seed.length));
  return seed;
}

/**
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Saves all listings to localStorage.
 *
 * @param listings - array of listings to save
 */
function writeListings(listings) {
  try {
    localStorage.setItem(LISTINGS_KEY, JSON.stringify(listings));
  } catch (error) {
    const storageError = new Error('Browser storage is full.');
    storageError.code = 'storage-full';
    storageError.cause = error;
    throw storageError;
  }
}

/**
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Takes the next listing code and moves the counter forward.
 *
 * @return code such as "WA109"
 */
function takeNextCode() {
  const next = Number(localStorage.getItem(NEXT_CODE_KEY)) || FIRST_CODE;
  localStorage.setItem(NEXT_CODE_KEY, String(next + 1));
  return `WA${next}`;
}

/**
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Changes some fields of one listing and saves.
 *
 * @param id - listing id
 * @param changes - fields to change
 */
function patchListing(id, changes) {
  const listings = readListings();
  const index = listings.findIndex((listing) => listing.id === id);
  if (index < 0) throw new Error(`Listing ${id} not found.`);
  listings[index] = { ...listings[index], ...changes, updatedAt: Date.now() };
  writeListings(listings);
}

/**
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Lists the listings shown on the public site.
 *
 * @return promise of an array of visible listings
 */
export async function listPublic() {
  return readListings().filter((listing) => !listing.hidden);
}

/**
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Lists every listing, hidden ones included, for the admin panel.
 *
 * @return promise of an array of listings
 */
export async function listAll() {
  return readListings();
}

/**
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Finds one listing by id.
 *
 * @param id - listing id
 * @return promise of the listing, or null when it does not exist
 */
export async function get(id) {
  return readListings().find((listing) => listing.id === id) || null;
}

/**
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Creates a listing with a new code.
 *
 * @param data - listing fields from the admin form
 * @return promise of the new listing id
 */
export async function create(data) {
  const listings = readListings();
  const now = Date.now();
  const id = `demo-${now}`;
  listings.unshift({ sold: false, hidden: false, ...data, id, code: takeNextCode(), createdAt: now, updatedAt: now });
  writeListings(listings);
  return id;
}

/**
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Updates the fields of a listing.
 *
 * @param id - listing id
 * @param data - fields to change
 */
export async function update(id, data) {
  patchListing(id, data);
}

/**
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Deletes a listing.
 *
 * @param id - listing id
 */
export async function remove(id) {
  writeListings(readListings().filter((listing) => listing.id !== id));
}

/**
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Marks a listing as sold or available.
 *
 * @param id - listing id
 * @param sold - true when the listing was sold
 */
export async function setSold(id, sold) {
  patchListing(id, { sold });
}

/**
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Turns the home page highlight of a listing on or off.
 *
 * @param id - listing id
 * @param featured - true to show the listing in the home slideshow
 */
export async function setFeatured(id, featured) {
  patchListing(id, { featured });
}

/**
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Hides a listing from the public site or shows it again.
 *
 * @param id - listing id
 * @param hidden - true to keep the listing only in the admin panel
 */
export async function setHidden(id, hidden) {
  patchListing(id, { hidden });
}

/**
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Tells every auth listener the current user.
 */
function notifyAuthListeners() {
  const user = currentUser();
  authListeners.forEach((listener) => listener(user));
}

/**
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Reads the demo session from sessionStorage.
 *
 * @return the demo user when signed in, or null
 */
function currentUser() {
  try {
    return sessionStorage.getItem(SESSION_KEY) === '1' ? DEMO_USER : null;
  } catch {
    return null;
  }
}

/**
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Signs in to the demo admin without a password.
 *
 * @return promise of the demo user
 */
export async function signIn() {
  sessionStorage.setItem(SESSION_KEY, '1');
  notifyAuthListeners();
  return DEMO_USER;
}

/**
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Signs out of the demo admin.
 */
export async function signOut() {
  sessionStorage.removeItem(SESSION_KEY);
  notifyAuthListeners();
}

/**
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Calls back now and on every sign in or sign out.
 *
 * @param callback - receives the user or null
 * @return promise of a function that stops the callbacks
 */
export async function onAuthChange(callback) {
  authListeners.add(callback);
  callback(currentUser());
  return () => authListeners.delete(callback);
}

/**
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Checks whether a user can use the admin panel.
 *
 * @param user - signed in user or null
 * @return true for the demo user
 */
export function isAdmin(user) {
  return Boolean(user);
}
