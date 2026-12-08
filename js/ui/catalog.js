/**
 * @file catalog.js
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Catalog section of the home page: filter panel, result bar, cards and empty state.
 *
 * The filter values live in this module, so they stay the same when the visitor comes back from a listing.
 */

import { escapeHtml } from './escape.js';
import { formatCount } from './format.js';
import { icon, WHATSAPP_LOGO } from './icons.js';
import { listingCardHtml } from './listing-card.js';
import { whatsappUrl, NOTHING_FOUND_MESSAGE } from './whatsapp.js';
import {
  DEFAULT_FILTERS,
  SORT_OPTIONS,
  activeFilterLabels,
  applyFilters,
  filterPanelHtml,
  optionsHtml,
} from './filters.js';
import { uniqueNeighborhoods } from '../data/listing-queries.js';

const SELECT_FILTERS = {
  'filter-neighborhood': ['neighborhood', String],
  'filter-min-price': ['minPrice', Number],
  'filter-max-price': ['maxPrice', Number],
  'filter-min-area': ['minArea', Number],
  'sort-order': ['sortOrder', String],
};

let filters = { ...DEFAULT_FILTERS };

/**
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Gets a copy of the current filter values.
 *
 * @return filter values
 */
export function currentFilters() {
  return { ...filters };
}

/**
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Builds the catalog section markup.
 *
 * @return HTML markup
 */
export function catalogSectionHtml() {
  return `
    <div class="band band-catalog" id="imoveis">
      <div class="wrap">
        <div class="section-head">
          <div><h2>Imóveis disponíveis</h2><p>Use os filtros para encontrar o imóvel ideal.</p></div>
        </div>
        <div class="catalog">
          <aside class="filter-panel" id="filter-panel" aria-label="Filtros"></aside>
          <div>
            <div class="result-bar">
              <span class="result-count" id="result-count" aria-live="polite"></span>
              <button type="button" class="btn outline small filter-button" id="open-filters">${icon('sliders')}<span id="filter-button-label">Filtros</span></button>
              <select id="sort-order" aria-label="Ordenar">${optionsHtml(SORT_OPTIONS, filters.sortOrder)}</select>
            </div>
            <div class="active-filters" id="active-filters"></div>
            <div class="listing-grid" id="listing-grid"></div>
            <div class="empty-state" id="empty-state" hidden>
              <h3>Nenhum imóvel com esses filtros</h3>
              <p>Me conte o que você procura que eu encontro para você.</p>
              <a class="btn primary" href="${whatsappUrl(NOTHING_FOUND_MESSAGE)}" target="_blank" rel="noopener">${WHATSAPP_LOGO}Falar com o Walter</a>
              <button type="button" class="btn outline" data-clear-filters>Limpar filtros</button>
            </div>
          </div>
        </div>
      </div>
      <div class="scrim" id="filter-scrim" data-close-filters></div>
    </div>`;
}

/**
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Opens or closes the filter sheet on small screens.
 *
 * @param open - true to open
 */
function setFilterSheetOpen(open) {
  document.body.classList.toggle('filters-open', open);
}

/**
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Fills the catalog and reacts to the filter controls.
 *
 * @param root - element that holds the catalog section
 * @param listings - listings shown on the public site
 * @return object with applyQuickSearch(values) to set filters from the hero search
 */
export function bindCatalog(root, listings) {
  const neighborhoods = uniqueNeighborhoods(listings);
  const panel = root.querySelector('#filter-panel');

  /**
   * @author Vinicius Trindade
   * @date Dec 8, 2026
   *
   * @brief Redraws the filter panel with the current values.
   */
  function renderPanel() {
    panel.innerHTML = filterPanelHtml(filters, neighborhoods);
  }

  /**
   * @author Vinicius Trindade
   * @date Dec 8, 2026
   *
   * @brief Redraws the count, the active filters and the cards.
   */
  function renderResults() {
    const results = applyFilters(listings, filters);
    const labels = activeFilterLabels(filters);
    const countText = formatCount(results.length, 'imóvel', 'imóveis');
    root.querySelector('#result-count').textContent = countText;
    root.querySelector('#filter-show-results').textContent = `Ver ${countText}`;
    root.querySelector('#filter-button-label').textContent = labels.length ? `Filtros (${labels.length})` : 'Filtros';
    root.querySelector('#active-filters').innerHTML = labels.length
      ? labels
          .map(
            ([key, label]) =>
              `<button type="button" data-remove-filter="${key}" aria-label="Remover filtro ${escapeHtml(label)}">${escapeHtml(label)} ${icon('close')}</button>`,
          )
          .join('') + '<button type="button" class="clear-all" data-clear-filters>Limpar tudo</button>'
      : '';

    const available = results.filter((listing) => !listing.sold);
    const sold = results.filter((listing) => listing.sold);
    const soldDivider = sold.length
      ? `<div class="sold-divider"><h3>Já vendidos</h3><span>${formatCount(sold.length, 'imóvel', 'imóveis')}</span></div>`
      : '';
    root.querySelector('#listing-grid').innerHTML =
      available.map((listing, index) => listingCardHtml(listing, index)).join('') +
      soldDivider +
      sold.map((listing, index) => listingCardHtml(listing, available.length + index)).join('');
    root.querySelector('#empty-state').hidden = results.length > 0;
  }

  /**
   * @author Vinicius Trindade
   * @date Dec 8, 2026
   *
   * @brief Redraws the panel and the results.
   */
  function renderAll() {
    renderPanel();
    renderResults();
  }

  root.addEventListener('click', (event) => {
    const target = event.target.closest('button, [data-close-filters]');
    if (!target) return;
    const data = target.dataset;
    if (data.type !== undefined) filters.type = data.type;
    else if (data.segment) filters[data.segment] = Number(data.value);
    else if (data.removeFilter) filters[data.removeFilter] = DEFAULT_FILTERS[data.removeFilter];
    else if (data.clearFilters !== undefined) filters = { ...DEFAULT_FILTERS, sortOrder: filters.sortOrder };
    else if (target.id === 'open-filters') return setFilterSheetOpen(true);
    else if (data.closeFilters !== undefined) return setFilterSheetOpen(false);
    else return;
    renderAll();
  });

  root.addEventListener('change', (event) => {
    const { id, value, checked } = event.target;
    if (id === 'filter-hide-sold') filters.hideSold = checked;
    else if (SELECT_FILTERS[id]) {
      const [key, convert] = SELECT_FILTERS[id];
      filters[key] = convert(value);
    } else return;
    renderResults();
  });

  renderAll();

  return {
    /**
     * @author Vinicius Trindade
     * @date Dec 8, 2026
     *
     * @brief Sets the type, region and maximum price chosen in the hero search.
     *
     * @param values - object with type, neighborhood and maxPrice
     */
    applyQuickSearch(values) {
      filters = { ...filters, ...values };
      renderAll();
    },
  };
}

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') setFilterSheetOpen(false);
});
