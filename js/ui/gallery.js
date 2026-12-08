/**
 * @file gallery.js
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Photo gallery of the listing page: swipeable slides, arrows, counter and thumbnails.
 */

import { icon } from './icons.js';
import { photoHtml } from './listing-photo.js';
import { soldRibbonHtml } from './listing-card.js';
import { CARD_WIDTH, LARGE_WIDTH } from '../services/photo-url.js';

/**
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Builds the gallery markup.
 *
 * @param photos - photos with the cover first (may be empty)
 * @param title - listing title, used as alt text
 * @param sold - true to show the sold ribbon
 * @return HTML markup
 */
export function galleryHtml(photos, title, sold) {
  const slides = photos.length ? photos : [null];
  const total = slides.length;
  /**
   * @author Vinicius Trindade
   * @date Dec 8, 2026
   *
   * @brief Writes the alt text of one photo.
   *
   * @param index - photo position
   * @return alt text
   */
  const altText = (index) => (total > 1 ? `${title}, foto ${index + 1} de ${total}` : title);
  const arrows =
    total > 1
      ? `<button type="button" class="gallery-arrow previous" id="gallery-previous" aria-label="Foto anterior">${icon('left')}</button>
         <button type="button" class="gallery-arrow next" id="gallery-next" aria-label="Próxima foto">${icon('right')}</button>`
      : '';
  const thumbnails =
    total > 1
      ? `<div class="thumbnails" id="gallery-thumbnails">${slides
          .map(
            (photo, index) =>
              `<button type="button" data-photo="${index}" aria-label="Foto ${index + 1}" aria-current="${index === 0}">${photoHtml(photo, { width: CARD_WIDTH })}</button>`,
          )
          .join('')}</div>`
      : '';
  return `
    <div class="gallery-frame${sold ? ' is-sold' : ''}">
      ${sold ? soldRibbonHtml() : ''}
      <div class="gallery" id="gallery" tabindex="0" aria-label="Fotos do imóvel">
        ${slides
          .map((photo, index) => `<div class="gallery-slide">${photoHtml(photo, { width: LARGE_WIDTH, alt: altText(index), eager: index === 0 })}</div>`)
          .join('')}
      </div>
      ${arrows}
      <span class="gallery-counter" id="gallery-counter">1 / ${total}</span>
    </div>
    ${thumbnails}`;
}

/**
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Makes the arrows, keys and thumbnails move the gallery and keeps the counter in sync.
 *
 * @param root - element that holds the gallery
 */
export function bindGallery(root) {
  const gallery = root.querySelector('#gallery');
  const total = gallery.children.length;
  const counter = root.querySelector('#gallery-counter');
  const thumbnailButtons = root.querySelectorAll('#gallery-thumbnails button');

  /**
   * @author Vinicius Trindade
   * @date Dec 8, 2026
   *
   * @brief Gets the position of the slide in view.
   *
   * @return slide index
   */
  const currentIndex = () => Math.round(gallery.scrollLeft / Math.max(1, gallery.clientWidth));

  /**
   * @author Vinicius Trindade
   * @date Dec 8, 2026
   *
   * @brief Scrolls to a slide.
   *
   * @param index - slide index
   */
  const goTo = (index) => gallery.scrollTo({ left: index * gallery.clientWidth, behavior: 'smooth' });

  gallery.addEventListener(
    'scroll',
    () => {
      const index = currentIndex();
      counter.textContent = `${index + 1} / ${total}`;
      thumbnailButtons.forEach((button, position) => button.setAttribute('aria-current', String(position === index)));
    },
    { passive: true },
  );
  gallery.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowRight') goTo(Math.min(total - 1, currentIndex() + 1));
    if (event.key === 'ArrowLeft') goTo(Math.max(0, currentIndex() - 1));
  });
  root.querySelector('#gallery-previous')?.addEventListener('click', () => {
    const index = currentIndex();
    goTo(index ? index - 1 : total - 1);
  });
  root.querySelector('#gallery-next')?.addEventListener('click', () => {
    const index = currentIndex();
    goTo(index < total - 1 ? index + 1 : 0);
  });
  thumbnailButtons.forEach((button) => button.addEventListener('click', () => goTo(Number(button.dataset.photo))));
}
