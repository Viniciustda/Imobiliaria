/**
 * @file config.js
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Site settings: Firebase project, admin email, Cloudinary account and contact data.
 *
 * While firebaseConfig.apiKey is empty the site runs in demo mode, with data kept in the browser.
 */

/** Firebase web app settings, copied from the Firebase console. */
export const firebaseConfig = {
  apiKey: '',
  authDomain: '',
  projectId: '',
  storageBucket: '',
  messagingSenderId: '',
  appId: '',
};

/** Google account that can sign in to the admin panel, in lowercase. It must match firestore.rules. */
export const adminEmail = 'admin_email@gmail.com';

/** Cloudinary account that stores the listing photos. */
export const cloudinaryConfig = {
  cloudName: '',
  uploadPreset: '',
  folder: 'walter-abel/listings',
};

/** Contact data shown on the site. */
export const contactInfo = {
  whatsappNumber: '5531998242722',
  whatsappDisplay: '(31) 9 9824-2722',
  instagramUser: 'admwaltim',
  instagramUrl: 'https://www.instagram.com/admwaltim/',
};

/** Broker registration text, such as "CRECI-MG 00000". Hidden when empty. */
export const brokerRegistration = '';

/** True while the Firebase settings above are still empty. */
export const isDemoMode = !firebaseConfig.apiKey;
