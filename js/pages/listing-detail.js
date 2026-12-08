/**
 * @file listing-detail.js
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Listing page: gallery, key facts, description, contact buttons and related listings.
 */

import { contactInfo } from '../config.js';
import { photosCoverFirst } from '../data/listing-queries.js';
import { contactSectionHtml } from '../ui/contact-section.js';
import { escapeHtml } from '../ui/escape.js';
import { formatArea, formatLocation, formatPrice } from '../ui/format.js';
import { bindGallery, galleryHtml } from '../ui/gallery.js';
import { icon, INSTAGRAM_LOGO, WHATSAPP_LOGO } from '../ui/icons.js';
import { listingCardHtml } from '../ui/listing-card.js';
import { listingMessage, whatsappUrl } from '../ui/whatsapp.js';

const RELATED_LIMIT = 3;

/**
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Renders the page shown when a listing does not exist.
 *
 * @param app - main element
 */
function renderNotFound(app) {
  app.innerHTML = `
    <div class="wrap">
      <div class="empty-state not-found">
        <h3>Imóvel não encontrado</h3>
        <p>Ele pode ter sido removido.</p>
        <a class="btn primary" href="#imoveis">Ver todos os imóveis</a>
      </div>
    </div>`;
}

/**
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Picks listings for sale of the same type or neighborhood.
 *
 * @param listing - listing on the page
 * @param listings - listings shown on the public site
 * @return up to three listings
 */
function relatedListings(listing, listings) {
  return listings
    .filter(
      (other) =>
        other.id !== listing.id &&
        !other.sold &&
        (other.type === listing.type || other.neighborhood === listing.neighborhood),
    )
    .sort((first, second) => second.createdAt - first.createdAt)
    .slice(0, RELATED_LIMIT);
}

/**
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Builds the tiles with area, rooms, type and location.
 *
 * @param listing - listing object
 * @return HTML markup
 */
function factTilesHtml(listing) {
  const tiles = [
    ['area', 'Área', listing.area ? formatArea(listing.area) : '—'],
    ['bed', 'Quartos', listing.bedrooms || '—'],
    ['bath', 'Banheiros', listing.bathrooms || '—'],
    ['car', 'Vagas de garagem', listing.parkingSpots || '—'],
    ['home', 'Tipo', listing.type],
    ['pin', 'Localização', formatLocation(listing)],
  ];
  return tiles
    .map(
      ([iconName, label, value]) =>
        `<div class="fact-tile"><span class="fact-icon">${icon(iconName)}</span><span><small>${label}</small><b>${escapeHtml(value)}</b></span></div>`,
    )
    .join('');
}

/**
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Renders the listing page.
 *
 * @param app - main element
 * @param listing - listing to show, or null when it was not found
 * @param listings - listings shown on the public site, for the related section
 */
export function renderListingDetail(app, listing, listings) {
  if (!listing) {
    renderNotFound(app);
    return;
  }
  const priceText = listing.sold ? 'Vendido' : formatPrice(listing.price);
  const whatsappButton = `<a class="btn primary" href="${whatsappUrl(listingMessage(listing))}" target="_blank" rel="noopener">${WHATSAPP_LOGO}${listing.sold ? 'Pedir algo parecido' : 'Tenho interesse'}</a>`;
  const related = relatedListings(listing, listings);
  const relatedSection = related.length
    ? `<section class="section"><div class="section-head"><h2>Você também pode gostar</h2></div><div class="listing-grid">${related.map(listingCardHtml).join('')}</div></section>`
    : '';

  app.innerHTML = `
    <div class="wrap">
      <a class="back-link" href="#imoveis">${icon('left')}Todos os imóveis</a>
      <div class="detail">
        <div>
          ${galleryHtml(photosCoverFirst(listing), listing.title, listing.sold)}
          <div class="fact-tiles">${factTilesHtml(listing)}</div>
          <div class="description">
            <h2>Sobre o imóvel</h2>
            <p>${escapeHtml(listing.description)}</p>
          </div>
          <div class="agent">
            <img class="agent-mark" src="assets/logo-mark.png" alt="" width="256" height="256">
            <div><b>Walter Abel</b><div class="note">Corretor responsável · ${escapeHtml(contactInfo.whatsappDisplay)}</div></div>
          </div>
        </div>
        <aside class="detail-side">
          <span class="note">Código ${escapeHtml(listing.code)}</span>
          <h1>${escapeHtml(listing.title)}</h1>
          <div class="location">${icon('pin')}${escapeHtml(formatLocation(listing))}</div>
          <div class="price">${priceText}</div>
          ${listing.sold ? '<div class="sold-message">Este imóvel já foi vendido. Fale com o Walter para ver opções parecidas.</div>' : ''}
          ${whatsappButton}
          <a class="btn outline" href="${escapeHtml(contactInfo.instagramUrl)}" target="_blank" rel="noopener">${INSTAGRAM_LOGO}Ver no Instagram</a>
          <div class="phone-line">WhatsApp ${escapeHtml(contactInfo.whatsappDisplay)}</div>
        </aside>
      </div>
      ${relatedSection}
    </div>
    ${contactSectionHtml()}
    <div class="mobile-bar"><span class="price">${priceText}</span>${whatsappButton}</div>`;

  document.body.classList.add('has-mobile-bar');
  bindGallery(app);
}
