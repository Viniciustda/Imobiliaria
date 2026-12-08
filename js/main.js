/**
 * @file main.js
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Starts the site and sends each hash route to its page.
 *
 * Routes: "" and #inicio, #imoveis, #sobre, #contato (home sections), #imovel-<id> (listing page)
 * and #painel-walter (admin panel, loaded on demand).
 */

import { getStore } from './data/store.js';
import { renderHome } from './pages/home.js';
import { renderListingDetail } from './pages/listing-detail.js';
import { renderFooter, renderHeaderNav } from './ui/site-chrome.js';
import { hideToast } from './ui/toast.js';

const ADMIN_ROUTE = 'painel-walter';
const DETAIL_ROUTE = /^imovel-(.+)$/;
const SECTION_SCROLL_DELAY_MS = 30;

const app = document.getElementById('app');
let listingsPromise = null;
let currentView = '';
let stopCurrentView = stopNothing;
let routeCounter = 0;

/**
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Stop function of a page that has no timers or listeners.
 */
function stopNothing() {}

/**
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Reads the hash of the address without the leading "#", decoded when it is valid.
 *
 * @return decoded hash, or the raw hash when it has a malformed escape sequence
 */
function readHash() {
  const rawHash = location.hash.slice(1);
  try {
    return decodeURIComponent(rawHash);
  } catch {
    return rawHash;
  }
}

/**
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Reads the listings shown on the public site once and keeps them until the admin changes something.
 *
 * @return promise of an array of visible listings
 */
function loadListings() {
  if (!listingsPromise) {
    listingsPromise = getStore().then((store) => store.listPublic());
    listingsPromise.catch(() => {
      listingsPromise = null;
    });
  }
  return listingsPromise;
}

/**
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Forgets the loaded listings so the next public page reads them again.
 */
function markListingsChanged() {
  listingsPromise = null;
}

/**
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Stops the timers and listeners of the page on screen and removes any toast.
 */
function leaveCurrentView() {
  stopCurrentView();
  stopCurrentView = stopNothing;
  currentView = '';
  hideToast();
}

/**
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Shows a message in place of the page.
 *
 * @param html - message markup
 */
function renderMessage(html) {
  leaveCurrentView();
  app.innerHTML = `<div class="wrap page-message">${html}</div>`;
}

/**
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Opens the admin panel.
 *
 * @param routeId - number of this route change, to ignore stale results
 */
async function showAdmin(routeId) {
  leaveCurrentView();
  renderHeaderNav(true);
  currentView = 'admin';
  const { renderAdmin } = await import('./admin/admin-page.js');
  if (routeId !== routeCounter) return;
  const stop = await renderAdmin(app, { onDataChanged: markListingsChanged });
  if (routeId !== routeCounter) stop();
  else stopCurrentView = stop;
  scrollTo({ top: 0, behavior: 'instant' });
}

/**
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Shows the home page, or only scrolls to a section when it is already on screen.
 *
 * @param section - id of the section in the hash, or an empty text
 * @param listings - listings shown on the public site
 */
function showHome(section, listings) {
  const wasHome = currentView === 'home';
  if (!wasHome) {
    leaveCurrentView();
    renderHeaderNav(false);
    stopCurrentView = renderHome(app, listings);
    currentView = 'home';
  }
  const target = section && section !== 'inicio' ? document.getElementById(section) : null;
  if (target) setTimeout(() => target.scrollIntoView(), wasHome ? 0 : SECTION_SCROLL_DELAY_MS);
  else if (!wasHome || section === 'inicio') scrollTo({ top: 0, behavior: wasHome ? 'smooth' : 'instant' });
}

/**
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Reads the hash and shows the matching page.
 */
async function route() {
  const routeId = ++routeCounter;
  const hash = readHash();
  document.body.classList.remove('filters-open', 'has-mobile-bar');

  if (hash === ADMIN_ROUTE) {
    await showAdmin(routeId);
    return;
  }

  if (currentView === 'admin') leaveCurrentView();
  let listings;
  try {
    if (currentView !== 'home') {
      renderHeaderNav(false);
      if (!listingsPromise) renderMessage('<p class="note">Carregando imóveis…</p>');
    }
    listings = await loadListings();
  } catch {
    renderMessage(`
      <h2>Não foi possível carregar os imóveis agora.</h2>
      <p>Confira a internet e tente de novo em instantes.</p>
      <button type="button" class="btn primary" id="retry-load">Tentar de novo</button>`);
    app.querySelector('#retry-load').addEventListener('click', route);
    return;
  }
  if (routeId !== routeCounter) return;

  const detailMatch = hash.match(DETAIL_ROUTE);
  if (detailMatch) {
    leaveCurrentView();
    renderHeaderNav(false);
    renderListingDetail(app, listings.find((listing) => listing.id === detailMatch[1]) || null, listings);
    currentView = 'detail';
    scrollTo({ top: 0, behavior: 'instant' });
    return;
  }
  showHome(hash, listings);
}

renderFooter();
addEventListener('hashchange', route);
route();
