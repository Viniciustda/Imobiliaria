/**
 * @file filters.js
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Catalog filters: default values, filtering and sorting, active filter labels and the filter panel markup.
 */

import { escapeHtml } from './escape.js';
import { formatPrice } from './format.js';
import { icon } from './icons.js';
import { LISTING_TYPES } from '../data/listing-types.js';

/** Filters with nothing selected. */
export const DEFAULT_FILTERS = {
  type: '',
  neighborhood: '',
  minPrice: 0,
  maxPrice: 0,
  minArea: 0,
  bedrooms: 0,
  bathrooms: 0,
  parkingSpots: 0,
  hideSold: false,
  sortOrder: 'newest',
};

/** Price steps offered in the price selects. */
export const PRICE_STEPS = [
  [0, 'Qualquer'],
  [300000, 'R$ 300 mil'],
  [500000, 'R$ 500 mil'],
  [800000, 'R$ 800 mil'],
  [1000000, 'R$ 1 milhão'],
  [1500000, 'R$ 1,5 milhão'],
  [2000000, 'R$ 2 milhões'],
  [3000000, 'R$ 3 milhões'],
];

/** Minimum area steps offered in the area select. */
const AREA_STEPS = [
  [0, 'Qualquer'],
  [50, '50 m² ou mais'],
  [100, '100 m² ou mais'],
  [200, '200 m² ou mais'],
  [300, '300 m² ou mais'],
];

/** Sort options of the catalog. */
export const SORT_OPTIONS = [
  ['newest', 'Mais recentes'],
  ['lowestPrice', 'Menor preço'],
  ['highestPrice', 'Maior preço'],
  ['largestArea', 'Maior área'],
];

/**
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Puts the most recent listing first.
 *
 * @param first - first listing
 * @param second - second listing
 * @return negative when first comes before second, positive when after, 0 when equal
 */
function compareNewest(first, second) {
  return second.createdAt - first.createdAt;
}

/**
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Puts the cheapest listing first.
 *
 * @param first - first listing
 * @param second - second listing
 * @return negative when first comes before second, positive when after, 0 when equal
 */
function compareLowestPrice(first, second) {
  return first.price - second.price;
}

/**
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Puts the most expensive listing first.
 *
 * @param first - first listing
 * @param second - second listing
 * @return negative when first comes before second, positive when after, 0 when equal
 */
function compareHighestPrice(first, second) {
  return second.price - first.price;
}

/**
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Puts the largest listing first.
 *
 * @param first - first listing
 * @param second - second listing
 * @return negative when first comes before second, positive when after, 0 when equal
 */
function compareLargestArea(first, second) {
  return second.area - first.area;
}

/** Compare functions for Array.sort, one per sort option. */
const SORT_COMPARATORS = {
  newest: compareNewest,
  lowestPrice: compareLowestPrice,
  highestPrice: compareHighestPrice,
  largestArea: compareLargestArea,
};

/** Count filters: key, visible title and word used in the active filter label. */
const COUNT_SEGMENTS = [
  ['bedrooms', 'Quartos', 'quartos'],
  ['bathrooms', 'Banheiros', 'banheiros'],
  ['parkingSpots', 'Vagas de garagem', 'vagas'],
];

/**
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Keeps the listings that match the filters and sorts them, sold ones last.
 *
 * @param listings - array of listings
 * @param filters - filter values
 * @return new sorted array
 */
export function applyFilters(listings, filters) {
  const compare = SORT_COMPARATORS[filters.sortOrder] || SORT_COMPARATORS.newest;
  return listings
    .filter(
      (listing) =>
        (!filters.type || listing.type === filters.type) &&
        (!filters.neighborhood || listing.neighborhood === filters.neighborhood) &&
        (!filters.minPrice || listing.price >= filters.minPrice) &&
        (!filters.maxPrice || listing.price <= filters.maxPrice) &&
        (!filters.minArea || listing.area >= filters.minArea) &&
        listing.bedrooms >= filters.bedrooms &&
        listing.bathrooms >= filters.bathrooms &&
        listing.parkingSpots >= filters.parkingSpots &&
        !(filters.hideSold && listing.sold),
    )
    .sort((first, second) => Number(first.sold) - Number(second.sold) || compare(first, second));
}

/**
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Lists the filters in use with a short label for each.
 *
 * @param filters - filter values
 * @return array of [filter key, label] pairs
 */
export function activeFilterLabels(filters) {
  const labels = [];
  if (filters.type) labels.push(['type', filters.type]);
  if (filters.neighborhood) labels.push(['neighborhood', filters.neighborhood]);
  if (filters.minPrice) labels.push(['minPrice', `A partir de ${formatPrice(filters.minPrice)}`]);
  if (filters.maxPrice) labels.push(['maxPrice', `Até ${formatPrice(filters.maxPrice)}`]);
  if (filters.minArea) labels.push(['minArea', `${filters.minArea} m² ou mais`]);
  COUNT_SEGMENTS.forEach(([key, , word]) => {
    if (filters[key]) labels.push([key, `${filters[key]}+ ${word}`]);
  });
  if (filters.hideSold) labels.push(['hideSold', 'Sem vendidos']);
  return labels;
}

/**
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Builds option elements for a select.
 *
 * @param pairs - array of [value, label] pairs
 * @param current - value to mark as selected
 * @return HTML markup
 */
export function optionsHtml(pairs, current) {
  return pairs
    .map(([value, label]) => {
      const selected = String(value) === String(current) ? ' selected' : '';
      return `<option value="${escapeHtml(value)}"${selected}>${escapeHtml(label)}</option>`;
    })
    .join('');
}

/**
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Builds a row of buttons to pick a minimum count from 0 to 4.
 *
 * @param key - filter key
 * @param label - visible title
 * @param filters - filter values
 * @return HTML markup
 */
function segmentHtml(key, label, filters) {
  const buttons = [0, 1, 2, 3, 4]
    .map(
      (value) =>
        `<button type="button" data-segment="${key}" data-value="${value}" aria-pressed="${filters[key] === value}">${value ? `${value}+` : 'Todos'}</button>`,
    )
    .join('');
  return `<h3>${label}</h3><div class="segments" role="group" aria-label="${label}">${buttons}</div>`;
}

/**
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Builds the content of the filter panel.
 *
 * @param filters - filter values
 * @param neighborhoods - neighborhood names offered in the region select
 * @return HTML markup
 */
export function filterPanelHtml(filters, neighborhoods) {
  const typeChips = ['', ...LISTING_TYPES]
    .map(
      (type) =>
        `<button type="button" class="chip" data-type="${escapeHtml(type)}" aria-pressed="${filters.type === type}">${escapeHtml(type || 'Todos')}</button>`,
    )
    .join('');
  const regionOptions = [['', 'Todas as regiões'], ...neighborhoods.map((name) => [name, name])];
  const minPriceOptions = PRICE_STEPS.map(([value, label]) => [value, value ? `De ${label}` : 'Mínimo']);
  const maxPriceOptions = PRICE_STEPS.map(([value, label]) => [value, value ? `Até ${label}` : 'Máximo']);

  return `
    <div class="filter-sheet-head">
      <h3>Filtros</h3>
      <button type="button" class="btn soft small" data-close-filters aria-label="Fechar">${icon('close')}</button>
    </div>
    <h3>Tipo de imóvel</h3>
    <div class="chips">${typeChips}</div>
    <h3>Região</h3>
    <select id="filter-neighborhood" aria-label="Região">${optionsHtml(regionOptions, filters.neighborhood)}</select>
    <h3>Preço</h3>
    <div class="two-columns">
      <select id="filter-min-price" aria-label="Preço mínimo">${optionsHtml(minPriceOptions, filters.minPrice)}</select>
      <select id="filter-max-price" aria-label="Preço máximo">${optionsHtml(maxPriceOptions, filters.maxPrice)}</select>
    </div>
    <h3>Área</h3>
    <select id="filter-min-area" aria-label="Área mínima">${optionsHtml(AREA_STEPS, filters.minArea)}</select>
    ${COUNT_SEGMENTS.map(([key, label]) => segmentHtml(key, label, filters)).join('')}
    <label class="checkbox-row"><input type="checkbox" id="filter-hide-sold"${filters.hideSold ? ' checked' : ''}> Esconder imóveis vendidos</label>
    <div class="filter-sheet-foot"><button type="button" class="btn primary full-width" data-close-filters id="filter-show-results">Ver imóveis</button></div>`;
}
