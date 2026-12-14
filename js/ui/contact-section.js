/**
 * @file contact-section.js
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Green contact band with the WhatsApp and Instagram buttons.
 */

import { contactInfo } from '../config.js';
import { escapeHtml } from './escape.js';
import { INSTAGRAM_LOGO, WHATSAPP_LOGO } from './icons.js';
import { whatsappUrl, GENERAL_MESSAGE } from './whatsapp.js';

/**
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Builds the contact section markup.
 *
 * @return HTML markup
 */
export function contactSectionHtml() {
  return `
    <section class="contact-band" id="contato">
      <div class="wrap">
        <div class="eyebrow">Contato</div>
        <h2><span class="heading-line">Vamos encontrar seu futuro imóvel?</span> <span class="heading-line">Ou vamos avaliar o seu?</span></h2>
        <p>Mande uma mensagem, ou ligue direto. Eu respondo pessoalmente e marco uma visita no melhor horário para você.</p>
        <div class="contact-buttons">
          <a class="contact-button" href="${whatsappUrl(GENERAL_MESSAGE)}" target="_blank" rel="noopener">
            <span class="contact-icon whatsapp">${WHATSAPP_LOGO}</span>
            <span><b>WhatsApp</b><small>${escapeHtml(contactInfo.whatsappDisplay)}</small></span>
          </a>
          <a class="contact-button" href="${escapeHtml(contactInfo.instagramUrl)}" target="_blank" rel="noopener">
            <span class="contact-icon instagram">${INSTAGRAM_LOGO}</span>
            <span><b>Instagram</b><small>@${escapeHtml(contactInfo.instagramUser)}</small></span>
          </a>
        </div>
      </div>
    </section>`;
}
