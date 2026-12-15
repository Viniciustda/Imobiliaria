/**
 * @file hero.js
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Home hero: crossfade slideshow of featured listings, with a plain backdrop when there are none.
 */

import { escapeHtml } from './escape.js';
import { formatPrice } from './format.js';
import { icon } from './icons.js';
import { photoHtml } from './listing-photo.js';
import { coverPhoto } from '../data/listing-queries.js';
import { LARGE_WIDTH } from '../services/photo-url.js';

const SLIDE_INTERVAL_MS = 6000;

/**
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Builds the hero markup.
 *
 * @param slides - listings shown in the slideshow
 * @return HTML markup
 */
export function heroHtml(slides) {
  const backdrop = slides.length
    ? slides
        .map(
          (listing, index) =>
            `<div class="hero-slide${index ? '' : ' is-active'}"${index ? ' aria-hidden="true"' : ''}>${photoHtml(coverPhoto(listing), {
              width: LARGE_WIDTH,
              alt: '',
              eager: index === 0,
            })}</div>`,
        )
        .join('')
    : '<div class="hero-fallback" aria-hidden="true"></div>';
  const link = slides.length ? '<a class="hero-link" id="hero-link" href="#"></a>' : '';
  const dots =
    slides.length > 1
      ? `<div class="hero-dots">${slides
          .map((listing, index) => `<button type="button" data-slide="${index}" aria-label="Destaque ${index + 1}" aria-current="${index === 0}"></button>`)
          .join('')}</div>`
      : '';
  return `
    <section class="hero" id="inicio">
      ${backdrop}${link}${dots}
      <div class="hero-text">
        <div class="eyebrow">Walter Abel · Negócios Imobiliários</div>
        <h1>Seu próximo endereço começa aqui.</h1>
        <p>Casas, apartamentos e terrenos escolhidos com atenção e carinho, com atendimento direto e sem pressa.</p>
      </div>
    </section>`;
}

/**
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Starts the slideshow: shows the first slide, changes every 6 s and reacts to the dots.
 *
 * @param hero - hero section element
 * @param slides - listings shown in the slideshow
 * @return function that stops the slideshow
 */
export function startSlideshow(hero, slides) {
  if (!slides.length) return () => {};
  const slideElements = hero.querySelectorAll('.hero-slide');
  const dotButtons = hero.querySelectorAll('.hero-dots button');
  const link = hero.querySelector('#hero-link');
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let current = 0;
  let timer = null;

  /**
   * @author Vinicius Trindade
   * @date Dec 8, 2026
   *
   * @brief Shows one slide and updates the dots and the link card.
   *
   * @param index - slide position
   */
  function show(index) {
    current = index;
    slideElements.forEach((element, position) => {
      element.classList.toggle('is-active', position === index);
      if (position === index) element.removeAttribute('aria-hidden');
      else element.setAttribute('aria-hidden', 'true');
    });
    dotButtons.forEach((button, position) => button.setAttribute('aria-current', String(position === index)));
    const listing = slides[index];
    link.href = `#imovel-${encodeURIComponent(listing.id)}`;
    link.innerHTML = `<span><b>${escapeHtml(listing.title)}</b><small>${formatPrice(listing.price)} · ${escapeHtml(listing.neighborhood)}</small></span>${icon('right')}`;
  }

  /**
   * @author Vinicius Trindade
   * @date Dec 8, 2026
   *
   * @brief Restarts the automatic change, unless the visitor prefers reduced motion.
   */
  function restartTimer() {
    clearInterval(timer);
    if (slides.length < 2 || reduceMotion) return;
    timer = setInterval(() => show((current + 1) % slides.length), SLIDE_INTERVAL_MS);
  }

  hero.addEventListener('click', (event) => {
    const dot = event.target.closest('[data-slide]');
    if (!dot) return;
    show(Number(dot.dataset.slide));
    restartTimer();
  });

  show(0);
  restartTimer();
  return () => clearInterval(timer);
}
