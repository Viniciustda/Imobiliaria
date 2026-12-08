/**
 * @file firebase-store.js
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Listing store backed by Cloud Firestore, with Google sign-in from Firebase Auth.
 *
 * The Firebase SDK is imported on first use, so the rest of the site loads without it.
 */

import { firebaseConfig, adminEmail } from '../config.js';

const SDK_BASE_URL = 'https://www.gstatic.com/firebasejs/13.4.0/';
const LISTINGS_COLLECTION = 'listings';
const COUNTERS_PATH = ['meta', 'counters'];
const FIRST_CODE = 101;

let servicesPromise = null;

/**
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Loads the Firebase SDK once and starts the app, Auth and Firestore.
 *
 * @return promise of an object with auth, database and the SDK modules
 */
function loadServices() {
  if (!servicesPromise) {
    servicesPromise = Promise.all([
      import(`${SDK_BASE_URL}firebase-app.js`),
      import(`${SDK_BASE_URL}firebase-auth.js`),
      import(`${SDK_BASE_URL}firebase-firestore.js`),
    ]).then(([appModule, authModule, firestoreModule]) => {
      const app = appModule.initializeApp(firebaseConfig);
      return {
        auth: authModule.getAuth(app),
        database: firestoreModule.getFirestore(app),
        authModule,
        firestoreModule,
      };
    });
    servicesPromise.catch(() => {
      servicesPromise = null;
    });
  }
  return servicesPromise;
}

/**
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Turns a Firestore document into a plain listing object.
 *
 * @param snapshot - Firestore document snapshot
 * @return listing with id, dates in milliseconds and hidden as a boolean
 */
function toListing(snapshot) {
  const data = snapshot.data();
  return {
    ...data,
    id: snapshot.id,
    photos: Array.isArray(data.photos) ? data.photos : [],
    hidden: data.hidden === true,
    createdAt: data.createdAt?.toMillis?.() ?? 0,
    updatedAt: data.updatedAt?.toMillis?.() ?? 0,
  };
}

/**
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Reads the listings shown on the public site. The filter matches the read rule.
 *
 * @return promise of an array of visible listings
 */
export async function listPublic() {
  const { database, firestoreModule } = await loadServices();
  const { collection, getDocs, query, where } = firestoreModule;
  const result = await getDocs(query(collection(database, LISTINGS_COLLECTION), where('hidden', '==', false)));
  return result.docs.map(toListing);
}

/**
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Reads every listing once, hidden ones included. Only the admin can run it.
 *
 * @return promise of an array of listings
 */
export async function listAll() {
  const { database, firestoreModule } = await loadServices();
  const { collection, getDocs } = firestoreModule;
  const result = await getDocs(collection(database, LISTINGS_COLLECTION));
  return result.docs.map(toListing);
}

/**
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Reads one listing by id.
 *
 * @param id - listing id
 * @return promise of the listing, or null when it does not exist
 */
export async function get(id) {
  const { database, firestoreModule } = await loadServices();
  const { doc, getDoc } = firestoreModule;
  const snapshot = await getDoc(doc(database, LISTINGS_COLLECTION, id));
  return snapshot.exists() ? toListing(snapshot) : null;
}

/**
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Creates a listing and gives it the next code in one transaction.
 *
 * @param data - listing fields from the admin form
 * @return promise of the new listing id
 */
export async function create(data) {
  const { database, firestoreModule } = await loadServices();
  const { collection, doc, runTransaction, serverTimestamp } = firestoreModule;
  const counterRef = doc(database, ...COUNTERS_PATH);
  const listingRef = doc(collection(database, LISTINGS_COLLECTION));
  await runTransaction(database, async (transaction) => {
    const counter = await transaction.get(counterRef);
    const nextCode = counter.exists() ? counter.data().nextCode : FIRST_CODE;
    transaction.set(counterRef, { nextCode: nextCode + 1 });
    transaction.set(listingRef, {
      sold: false,
      hidden: false,
      ...data,
      code: `WA${nextCode}`,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  });
  return listingRef.id;
}

/**
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Changes some fields of a listing and stamps the update time.
 *
 * @param id - listing id
 * @param changes - fields to change
 */
async function patchListing(id, changes) {
  const { database, firestoreModule } = await loadServices();
  const { doc, updateDoc, serverTimestamp } = firestoreModule;
  await updateDoc(doc(database, LISTINGS_COLLECTION, id), { ...changes, updatedAt: serverTimestamp() });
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
  await patchListing(id, data);
}

/**
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Deletes a listing. Its photos stay in Cloudinary.
 *
 * @param id - listing id
 */
export async function remove(id) {
  const { database, firestoreModule } = await loadServices();
  const { doc, deleteDoc } = firestoreModule;
  await deleteDoc(doc(database, LISTINGS_COLLECTION, id));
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
  await patchListing(id, { sold });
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
  await patchListing(id, { featured });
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
  await patchListing(id, { hidden });
}

/**
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Opens the Google sign-in popup and keeps the session only for the admin account.
 *
 * @return promise of the signed in user
 */
export async function signIn() {
  const { auth, authModule } = await loadServices();
  const provider = new authModule.GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  const credential = await authModule.signInWithPopup(auth, provider);
  if (!isAdmin(credential.user)) {
    await authModule.signOut(auth);
    const error = new Error('This account cannot use the admin panel.');
    error.code = 'not-admin';
    throw error;
  }
  return credential.user;
}

/**
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Signs out of Firebase Auth.
 */
export async function signOut() {
  const { auth, authModule } = await loadServices();
  await authModule.signOut(auth);
}

/**
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Calls back with the current user now and on every sign in or sign out.
 *
 * @param callback - receives the user or null
 * @return promise of a function that stops the callbacks
 */
export async function onAuthChange(callback) {
  const { auth, authModule } = await loadServices();
  return authModule.onAuthStateChanged(auth, callback);
}

/**
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Checks whether a user is the admin account with a verified email.
 *
 * @param user - Firebase user or null
 * @return true when the user can use the admin panel
 */
export function isAdmin(user) {
  return Boolean(
    user && user.emailVerified && user.email && user.email.toLowerCase() === adminEmail.toLowerCase(),
  );
}
