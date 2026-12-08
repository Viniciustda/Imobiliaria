/**
 * @file admin-page.js
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Admin panel entry: loads its styles, follows the session and switches between sign-in, list and form.
 */

import { isDemoMode } from '../config.js';
import { getStore } from '../data/store.js';
import { uniqueNeighborhoods } from '../data/listing-queries.js';
import { renderLoginView } from './login-view.js';
import { renderListingList } from './listing-list.js';
import { renderListingForm } from './listing-form.js';

const ADMIN_STYLES_ID = 'admin-styles';

/**
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Adds the admin stylesheet to the page once.
 *
 * @return promise that settles when the stylesheet has loaded
 */
function loadAdminStyles() {
  if (document.getElementById(ADMIN_STYLES_ID)) return Promise.resolve();
  return new Promise((resolve) => {
    const link = document.createElement('link');
    link.id = ADMIN_STYLES_ID;
    link.rel = 'stylesheet';
    link.href = new URL('../../css/admin.css', import.meta.url).href;
    link.addEventListener('load', resolve);
    link.addEventListener('error', resolve);
    document.head.append(link);
  });
}

/**
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Renders the admin panel.
 *
 * @param app - main element
 * @param options - object with onDataChanged, called after any listing changes
 * @return promise of a function that stops following the session
 */
export async function renderAdmin(app, { onDataChanged }) {
  await loadAdminStyles();
  const demoNotice = isDemoMode ? '<p class="demo-notice">Modo demonstração: os dados ficam só neste navegador.</p>' : '';
  app.innerHTML = `<div class="admin"><div id="admin-view"><p class="note">Carregando…</p></div>${demoNotice}</div>`;
  const view = app.querySelector('#admin-view');
  let shownView = '';

  /**
   * @author Vinicius Trindade
   * @date Dec 8, 2026
   *
   * @brief Shows the list of listings.
   */
  function showList() {
    shownView = 'list';
    renderListingList(view, {
      store,
      onDataChanged,
      onCreate: showCreateForm,
      onEdit: showForm,
      onSignOut: signOutAndLeave,
    });
    scrollTo({ top: 0, behavior: 'instant' });
  }

  /**
   * @author Vinicius Trindade
   * @date Dec 8, 2026
   *
   * @brief Shows the empty form to create a listing.
   *
   * @param listings - every listing, for the neighborhood suggestions
   */
  function showCreateForm(listings) {
    showForm(null, listings);
  }

  /**
   * @author Vinicius Trindade
   * @date Dec 8, 2026
   *
   * @brief Signs out and goes back to the home page.
   */
  async function signOutAndLeave() {
    await store.signOut();
    location.hash = 'inicio';
  }

  /**
   * @author Vinicius Trindade
   * @date Dec 8, 2026
   *
   * @brief Shows the form to create or edit a listing.
   *
   * @param listing - listing to edit, or null to create one
   * @param listings - every listing, for the neighborhood suggestions
   */
  function showForm(listing, listings) {
    shownView = 'form';
    renderListingForm(view, {
      store,
      listing,
      neighborhoods: uniqueNeighborhoods(listings || []),
      onDataChanged,
      onDone: showList,
    });
    scrollTo({ top: 0, behavior: 'instant' });
  }

  let store;
  try {
    store = await getStore();
    const stopFollowing = await store.onAuthChange((user) => {
      if (user && store.isAdmin(user)) {
        if (shownView === 'login' || !shownView) showList();
        return;
      }
      if (user) store.signOut();
      if (shownView !== 'login') {
        shownView = 'login';
        renderLoginView(view, store);
      }
    });
    return stopFollowing;
  } catch {
    view.innerHTML = '<p class="field-error" role="alert">Não foi possível abrir o painel agora. Confira a internet e tente de novo.</p>';
    return () => {};
  }
}
