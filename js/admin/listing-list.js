/**
 * @file listing-list.js
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Admin list of listings with search, counts and the edit, share, highlight, sold, hide and delete actions.
 */

import { compareSoldLastNewestFirst, coverPhoto } from '../data/listing-queries.js';
import { CARD_WIDTH } from '../services/photo-url.js';
import { confirmDialog } from '../ui/dialog.js';
import { escapeHtml } from '../ui/escape.js';
import { formatPrice } from '../ui/format.js';
import { icon } from '../ui/icons.js';
import { photoHtml } from '../ui/listing-photo.js';
import { showToast } from '../ui/toast.js';
import { shareListing } from './share-listing.js';

const SAVE_ERROR_MESSAGE = 'Não deu para salvar. Confira a internet e tente de novo.';

/** Action of the button that takes the place of another after a change. */
const SWAPPED_ACTIONS = { sold: 'relist', relist: 'sold', hide: 'show', show: 'hide' };

/**
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Builds the status pills of a row: visibility, sale and highlight.
 *
 * @param listing - listing object
 * @return HTML markup
 */
function statusPillsHtml(listing) {
  if (listing.hidden) {
    const soldPill = listing.sold ? '<span class="pill is-off">Vendido</span>' : '';
    return `<span class="pill is-hidden">Oculto do site</span>${soldPill}`;
  }
  const salePill = listing.sold
    ? '<span class="pill is-off">Vendido</span>'
    : '<span class="pill is-on">À venda no site</span>';
  const featuredPill = listing.featured && !listing.sold ? '<span class="pill is-featured">Passa no topo</span>' : '';
  return salePill + featuredPill;
}

/**
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Builds one row of the list.
 *
 * @param listing - listing object
 * @return HTML markup
 */
function rowHtml(listing) {
  const id = escapeHtml(listing.id);
  const saleButton = listing.sold
    ? `<button type="button" class="btn soft" data-action="relist" data-id="${id}">${icon('home')}Anunciar de novo</button>`
    : `<button type="button" class="btn soft" data-action="sold" data-id="${id}">${icon('check')}Vendido</button>`;
  const visibilityButton = listing.hidden
    ? `<button type="button" class="btn soft" data-action="show" data-id="${id}">${icon('eye')}Mostrar no site</button>`
    : `<button type="button" class="btn soft" data-action="hide" data-id="${id}">${icon('eyeOff')}Ocultar</button>`;
  return `
    <div class="admin-row${listing.hidden ? ' is-hidden' : ''}">
      <div class="photo">${photoHtml(coverPhoto(listing), { width: CARD_WIDTH, alt: listing.title })}</div>
      <div>
        <h3>${escapeHtml(listing.title)}</h3>
        <div class="row-meta">${formatPrice(listing.price)} · ${escapeHtml(listing.neighborhood)} · ${escapeHtml(listing.code)}</div>
        <div class="row-pills">${statusPillsHtml(listing)}</div>
      </div>
      <div class="row-actions">
        <button type="button" class="btn soft" data-action="edit" data-id="${id}">${icon('edit')}Editar</button>
        <button type="button" class="btn soft" data-action="share" data-id="${id}">${icon('share')}Compartilhar</button>
        <button type="button" class="btn soft${listing.featured ? ' is-on' : ''}" data-action="feature" data-id="${id}" aria-pressed="${Boolean(listing.featured)}">${icon('star')}${listing.featured ? 'No topo' : 'Pôr no topo'}</button>
        ${saleButton}
        ${visibilityButton}
        <button type="button" class="btn delete" data-action="delete" data-id="${id}">${icon('trash')}Excluir</button>
      </div>
    </div>`;
}

/**
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Writes the toast shown after the highlight changes.
 *
 * @param listing - listing after the change
 * @return message
 */
function featureToastMessage(listing) {
  if (!listing.featured) return 'Ele não passa mais no topo.';
  if (listing.hidden) return 'Marcado. Ele aparece no topo quando voltar a aparecer no site.';
  if (listing.sold) return 'Marcado. Ele aparece no topo se voltar a ser anunciado.';
  return 'Agora ele passa no topo da página inicial.';
}

/**
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Renders the list and handles its actions.
 *
 * @param container - element that receives the list
 * @param options - object with store, onCreate(listings), onEdit(listing, listings), onSignOut and onDataChanged
 * @return promise that settles when the list is on screen
 */
export async function renderListingList(container, { store, onCreate, onEdit, onSignOut, onDataChanged }) {
  container.innerHTML = '<p class="note">Carregando seus imóveis…</p>';
  let listings;
  try {
    listings = await store.listAll();
  } catch {
    container.innerHTML = '<p class="field-error" role="alert">Não foi possível carregar seus imóveis. Confira a internet e recarregue a página.</p>';
    return;
  }
  let searchText = '';

  container.innerHTML = `
    <div class="admin-top">
      <h1>Olá, Walter</h1>
      <button type="button" class="btn soft small" id="sign-out">${icon('signOut')}Sair</button>
    </div>
    <button type="button" class="btn primary big" id="create-listing">${icon('plus')}Cadastrar imóvel</button>
    <div class="admin-stats" id="admin-stats"></div>
    <input type="search" id="admin-search" placeholder="Procurar pelo título, bairro ou código" aria-label="Procurar imóvel">
    <div class="admin-rows" id="admin-rows" tabindex="-1"></div>`;

  /**
   * @author Vinicius Trindade
   * @date Dec 8, 2026
   *
   * @brief Redraws the counts and the rows that match the search.
   */
  function renderRows() {
    const shown = listings.filter((listing) => !listing.hidden);
    const available = shown.filter((listing) => !listing.sold).length;
    container.querySelector('#admin-stats').innerHTML = `
      <div><b>${available}</b>à venda</div>
      <div><b>${shown.length - available}</b>vendidos</div>
      <div><b>${listings.length - shown.length}</b>ocultos</div>`;
    const query = searchText.trim().toLowerCase();
    const visible = listings
      .filter((listing) => !query || `${listing.title} ${listing.neighborhood} ${listing.code}`.toLowerCase().includes(query))
      .sort(compareSoldLastNewestFirst);
    container.querySelector('#admin-rows').innerHTML = visible.length
      ? visible.map(rowHtml).join('')
      : '<p class="note">Nenhum imóvel encontrado.</p>';
  }

  /**
   * @author Vinicius Trindade
   * @date Dec 8, 2026
   *
   * @brief Runs a store change, then updates the list and shows a toast.
   *
   * @param change - async function that writes to the store
   * @param applyLocally - function that applies the same change to the local array
   * @param message - toast text, or a function of nothing that returns it
   * @param trigger - button that started the change, to focus its new copy afterwards
   */
  async function runChange(change, applyLocally, message, trigger) {
    const { id, action } = trigger.dataset;
    container.querySelectorAll('.row-actions button').forEach((button) => {
      button.disabled = true;
    });
    try {
      await change();
      applyLocally();
      onDataChanged();
      showToast(typeof message === 'function' ? message() : message);
    } catch (error) {
      showToast(error?.code === 'storage-full' ? 'Não deu para guardar neste navegador.' : SAVE_ERROR_MESSAGE, true);
    }
    renderRows();
    restoreFocus(id, action);
  }

  /**
   * @author Vinicius Trindade
   * @date Dec 8, 2026
   *
   * @brief Focuses the redrawn button of a row, or the list when the row is gone.
   *
   * @param id - listing id of the row
   * @param action - action of the button that had the focus
   */
  function restoreFocus(id, action) {
    const rows = container.querySelector('#admin-rows');
    const rowButtons = [...rows.querySelectorAll('[data-id]')].filter((button) => button.dataset.id === id);
    const target =
      rowButtons.find((button) => button.dataset.action === action) ||
      rowButtons.find((button) => button.dataset.action === SWAPPED_ACTIONS[action]);
    (target || rows).focus();
  }

  container.querySelector('#sign-out').addEventListener('click', onSignOut);
  container.querySelector('#create-listing').addEventListener('click', () => onCreate(listings));
  container.querySelector('#admin-search').addEventListener('input', (event) => {
    searchText = event.target.value;
    renderRows();
  });

  container.querySelector('#admin-rows').addEventListener('click', async (event) => {
    const button = event.target.closest('[data-action]');
    if (!button) return;
    const listing = listings.find((item) => item.id === button.dataset.id);
    if (!listing) return;
    const quotedTitle = `"${listing.title}"`;

    switch (button.dataset.action) {
      case 'edit':
        onEdit(listing, listings);
        break;
      case 'share':
        await shareListing(listing);
        break;
      case 'feature': {
        const featured = !listing.featured;
        await runChange(
          () => store.setFeatured(listing.id, featured),
          () => {
            listing.featured = featured;
          },
          () => featureToastMessage(listing),
          button,
        );
        break;
      }
      case 'sold':
        if (
          await confirmDialog({
            title: 'Marcar como vendido?',
            text: `${quotedTitle} continua no site com a etiqueta Vendido, e o botão do WhatsApp passa a pedir um imóvel parecido.`,
            confirmLabel: 'Sim, foi vendido',
          })
        ) {
          await runChange(() => store.setSold(listing.id, true), () => { listing.sold = true; }, 'Imóvel marcado como vendido.', button);
        }
        break;
      case 'relist':
        if (
          await confirmDialog({
            title: 'Anunciar de novo?',
            text: `${quotedTitle} volta a aparecer como à venda no site.`,
            confirmLabel: 'Sim, anunciar',
          })
        ) {
          await runChange(() => store.setSold(listing.id, false), () => { listing.sold = false; }, 'Imóvel anunciado de novo.', button);
        }
        break;
      case 'hide':
        if (
          await confirmDialog({
            title: 'Ocultar este imóvel?',
            text: `${quotedTitle} sai do site, mas continua aqui no painel. Você pode mostrar de novo quando quiser.`,
            confirmLabel: 'Sim, ocultar',
          })
        ) {
          await runChange(
            () => store.setHidden(listing.id, true),
            () => {
              listing.hidden = true;
            },
            'Imóvel ocultado. Ele não aparece mais no site.',
            button,
          );
        }
        break;
      case 'show':
        await runChange(
          () => store.setHidden(listing.id, false),
          () => {
            listing.hidden = false;
          },
          'Imóvel visível no site de novo.',
          button,
        );
        break;
      case 'delete':
        if (
          await confirmDialog({
            title: 'Excluir este imóvel?',
            text: `${quotedTitle} sai do site junto com as fotos. Essa ação não pode ser desfeita. Se ele foi vendido, prefira o botão Vendido.`,
            confirmLabel: 'Sim, excluir',
            danger: true,
          })
        ) {
          await runChange(
            () => store.remove(listing.id),
            () => {
              listings = listings.filter((item) => item !== listing);
            },
            'Imóvel excluído.',
            button,
          );
        }
        break;
      default:
        break;
    }
  });

  renderRows();
}
