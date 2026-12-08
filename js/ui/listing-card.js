/**
 * @file listing-card.js
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Renders the listing card used in the catalog and in the related listings.
 */

import { escapeHtml } from './escape.js';
import { formatArea, formatCount, formatLocation, formatPrice } from './format.js';
import { icon } from './icons.js';
import { photoHtml } from './listing-photo.js';
import { coverPhoto } from '../data/listing-queries.js';
import { CARD_WIDTH } from '../services/photo-url.js';

/**
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Builds the diagonal "VENDIDO" ribbon.
 *
 * @return HTML markup
 */
export function soldRibbonHtml() {
  return '<span class="sold-ribbon">VENDIDO</span>';
}

/**
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Builds the short list of area, bedrooms, bathrooms and parking spots.
 *
 * @param listing - listing object
 * @return HTML markup, one span per item that is not zero
 */
function specsHtml(listing) {
  const items = [];
  if (listing.area) items.push(`${icon('area')}${formatArea(listing.area)}`);
  if (listing.bedrooms) items.push(`${icon('bed')}${formatCount(listing.bedrooms, 'quarto', 'quartos')}`);
  if (listing.bathrooms) items.push(`${icon('bath')}${formatCount(listing.bathrooms, 'banheiro', 'banheiros')}`);
  if (listing.parkingSpots) items.push(`${icon('car')}${formatCount(listing.parkingSpots, 'vaga', 'vagas')}`);
  return items.map((item) => `<span>${item}</span>`).join('');
}

/**
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Builds a card that links to the listing page.
 *
 * @param listing - listing object
 * @param index - position in the grid, used to stagger the entry animation
 * @return HTML markup
 */
export function listingCardHtml(listing, index = 0) {
  return `
    <a class="card${listing.sold ? ' is-sold' : ''}" href="#imovel-${encodeURIComponent(listing.id)}" style="--index:${index}">
      <div class="photo">
        ${photoHtml(coverPhoto(listing), { width: CARD_WIDTH, alt: listing.title })}
        <span class="type-tag">${escapeHtml(listing.type)}</span>
        ${listing.sold ? soldRibbonHtml() : ''}
      </div>
      <div class="card-body">
        <div class="price">${formatPrice(listing.price)}</div>
        <div class="card-title">${escapeHtml(listing.title)}</div>
        <div class="location">${icon('pin')}${escapeHtml(formatLocation(listing))}</div>
        <div class="specs">${specsHtml(listing)}</div>
      </div>
    </a>`;
}
