/**
 * @file home.js
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Home page: hero, quick search, catalog, about and contact sections.
 */

import { LISTING_TYPES } from '../data/listing-types.js';
import { slideshowListings, uniqueNeighborhoods } from '../data/listing-queries.js';
import { bindCatalog, catalogSectionHtml, currentFilters } from '../ui/catalog.js';
import { contactSectionHtml } from '../ui/contact-section.js';
import { optionsHtml, PRICE_STEPS } from '../ui/filters.js';
import { heroHtml, startSlideshow } from '../ui/hero.js';
import { icon, WHATSAPP_LOGO } from '../ui/icons.js';
import { whatsappUrl, GENERAL_MESSAGE } from '../ui/whatsapp.js';

const PORTRAIT_URL = 'assets/walter.jpg';

/**
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Builds the quick search form shown under the hero.
 *
 * @param neighborhoods - neighborhood names for the region select
 * @return HTML markup
 */
function quickSearchHtml(neighborhoods) {
  const filters = currentFilters();
  const typeOptions = [['', 'Todos os tipos'], ...LISTING_TYPES.map((type) => [type, type])];
  const regionOptions = [['', 'Todas as regiões'], ...neighborhoods.map((name) => [name, name])];
  const priceOptions = PRICE_STEPS.map(([value, label]) => [value, value ? label : 'Qualquer valor']);
  return `
    <form class="quick-search" id="quick-search">
      <div><label for="quick-type">Tipo</label><select id="quick-type">${optionsHtml(typeOptions, filters.type)}</select></div>
      <div><label for="quick-region">Região</label><select id="quick-region">${optionsHtml(regionOptions, filters.neighborhood)}</select></div>
      <div><label for="quick-price">Preço até</label><select id="quick-price">${optionsHtml(priceOptions, filters.maxPrice)}</select></div>
      <button class="btn primary" type="submit">Buscar imóveis</button>
    </form>`;
}

/**
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Builds the about section with the broker portrait.
 *
 * @return HTML markup
 */
function aboutSectionHtml() {
  return `
    <div class="band band-about" id="sobre">
      <div class="wrap">
        <div class="about">
          <div class="portrait">
            <img class="portrait-photo" src="${PORTRAIT_URL}" alt="Walter Abel, corretor de imóveis" id="portrait-photo" width="1148" height="1280">
            <img class="portrait-mark" src="assets/logo-mark.png" alt="" width="256" height="256">
          </div>
          <div>
            <h2>Walter Abel</h2>
            <p>Especialista Imobiliário, registro CRECI-MG Nº 48.316 e Perito Avaliador, registro CNAI nº 49.640.</p>
            <p>Ao longo de meu aprendizado, desenvolvi o conhecimento e as habilidades para fazer avaliações imparciais por um preço justo, dedicando toda a atenção ao cliente, com segurança, respeito e comodidade. Avalio os imóveis, oferecendo uma análise objetiva dentro de tudo aquilo que é necessário numa avaliação, elaborando um estudo de mercado, com uma metodologia eficaz.</p>
            <p>Se você quer comprar, vender, avaliar ou só tirar uma dúvida, é só chamar no WhatsApp que terei prazer em ajudá-lo.</p>
            <div class="features">
              <div>${icon('talk')}<b>Atendimento direto</b>Cada cliente é atendido por mim, do primeiro contato à entrega das chaves, sem intermediários.</div>
              <div>${icon('key')}<b>Do início ao fim</b>Avaliação, visita, negociação e documentação.</div>
              <div>${icon('shield')}<b>Transparência</b>Preço justo de mercado e informação completa.</div>
            </div>
            <a class="btn primary" href="${whatsappUrl(GENERAL_MESSAGE)}" target="_blank" rel="noopener">${WHATSAPP_LOGO}Conversar no WhatsApp</a>
          </div>
        </div>
      </div>
    </div>`;
}

/**
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Removes the portrait photo when it is missing, so only the logo mark shows.
 *
 * @param image - portrait img element
 */
function bindPortraitFallback(image) {
  if (image.complete && !image.naturalWidth) image.remove();
  else image.addEventListener('error', () => image.remove());
}

/**
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Renders the home page.
 *
 * @param app - main element
 * @param listings - listings shown on the public site
 * @return function that stops the timers of the page
 */
export function renderHome(app, listings) {
  const slides = slideshowListings(listings);
  const neighborhoods = uniqueNeighborhoods(listings);
  app.innerHTML = `
    <div class="wrap">${heroHtml(slides)}${quickSearchHtml(neighborhoods)}</div>
    ${catalogSectionHtml()}
    ${aboutSectionHtml()}
    ${contactSectionHtml()}`;

  const catalogSection = app.querySelector('#imoveis');
  const catalog = bindCatalog(catalogSection, listings);
  app.querySelector('#quick-search').addEventListener('submit', (event) => {
    event.preventDefault();
    catalog.applyQuickSearch({
      type: app.querySelector('#quick-type').value,
      neighborhood: app.querySelector('#quick-region').value,
      maxPrice: Number(app.querySelector('#quick-price').value),
    });
    catalogSection.scrollIntoView();
  });
  bindPortraitFallback(app.querySelector('#portrait-photo'));
  return startSlideshow(app.querySelector('.hero'), slides);
}
