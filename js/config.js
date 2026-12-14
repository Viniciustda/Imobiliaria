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
  apiKey: 'AIzaSyDjN0OrMedAMxeXQM5inZNnjoJCIeUEPng',
  authDomain: 'imobiliaria-walter.firebaseapp.com',
  projectId: 'imobiliaria-walter',
  storageBucket: 'imobiliaria-walter.firebasestorage.app',
  messagingSenderId: '945123849240',
  appId: '1:945123849240:web:bec509d016d6f2b5523f6d',
};

/** Google account that can sign in to the admin panel, in lowercase. It must match firestore.rules. */
export const adminEmail = 'admwaltim@gmail.com';

/** Cloudinary account that stores the listing photos. */
export const cloudinaryConfig = {
  cloudName: 'in9gsrqj',
  uploadPreset: 'imoveis-walter',
  folder: 'imoveis',
};

/** Contact data shown on the site. */
export const contactInfo = {
  whatsappNumber: '5531998242722',
  whatsappDisplay: '(31) 9 9824-2722',
  instagramUser: 'admwaltim',
  instagramUrl: 'https://www.instagram.com/admwaltim/',
};

/** Broker registration shown in the footer. Hidden when empty. */
export const brokerRegistration = 'CRECI-MG Nº 48.316';

/** Logo burned into every listing photo before upload, as a path or URL. Skipped when empty. */
export const watermarkLogoUrl = 'assets/logo-watermark.png';

/** True while the Firebase settings above are still empty. */
export const isDemoMode = !firebaseConfig.apiKey;
