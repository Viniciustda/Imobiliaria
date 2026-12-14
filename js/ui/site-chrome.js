/**
 * @file site-chrome.js
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Fills the parts shared by every page: header navigation and footer links.
 */

import { brokerRegistration, contactInfo } from '../config.js';
import { escapeHtml } from './escape.js';
import { icon, INSTAGRAM_LOGO, WHATSAPP_LOGO } from './icons.js';
import { whatsappUrl, GENERAL_MESSAGE } from './whatsapp.js';

/**
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Fills the header navigation for the public site or for the admin panel.
 *
 * @param isAdmin - true inside the admin panel
 */
export function renderHeaderNav(isAdmin) {
  const nav = document.getElementById('site-nav');
  nav.innerHTML = isAdmin
    ? `<a class="btn outline small" href="#inicio">${icon('eye')}<span>Ver o site</span></a>`
    : `<a class="nav-link" href="#imoveis">Imóveis</a>
       <a class="nav-link" href="#sobre">Sobre</a>
       <a class="nav-link" href="#contato">Contato</a>
       <a class="btn primary small" href="${whatsappUrl(GENERAL_MESSAGE)}" target="_blank" rel="noopener" aria-label="WhatsApp">${WHATSAPP_LOGO}<span>WhatsApp</span></a>`;
}

/**
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Fills the footer social links, the current year and the broker registration.
 */
export function renderFooter() {
  document.getElementById('footer-year').textContent = String(new Date().getFullYear());
  if (brokerRegistration) document.getElementById('footer-registration').textContent = ` · ${brokerRegistration}`;
  document.getElementById('footer-social').innerHTML = `
    <a href="${whatsappUrl(GENERAL_MESSAGE)}" target="_blank" rel="noopener" aria-label="WhatsApp">${WHATSAPP_LOGO}</a>
    <a href="${escapeHtml(contactInfo.instagramUrl)}" target="_blank" rel="noopener" aria-label="Instagram">${INSTAGRAM_LOGO}</a>`;
}
