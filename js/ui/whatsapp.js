/**
 * @file whatsapp.js
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Builds WhatsApp links with ready messages.
 */

import { contactInfo } from '../config.js';
import { formatLocation, formatPrice } from './format.js';

/** Message for general contact. */
export const GENERAL_MESSAGE = 'Olá, Walter! Vi o seu site e gostaria de conversar sobre imóveis.';

/** Message when the filters find nothing. */
export const NOTHING_FOUND_MESSAGE = 'Olá, Walter! Não encontrei no site o imóvel que procuro. Pode me ajudar?';

/**
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Builds a wa.me link that opens a chat with the broker and a typed message.
 *
 * @param message - text of the message
 * @return WhatsApp URL
 */
export function whatsappUrl(message) {
  return `https://wa.me/${contactInfo.whatsappNumber}?text=${encodeURIComponent(message)}`;
}

/**
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Writes the message about one listing, asking for something similar when it was sold.
 *
 * @param listing - listing object
 * @return text of the message
 */
export function listingMessage(listing) {
  if (listing.sold) {
    return `Olá, Walter! Vi no seu site que o imóvel "${listing.title}" (código ${listing.code}) já foi vendido. Você tem algo parecido?`;
  }
  return `Olá, Walter! Tenho interesse no imóvel "${listing.title}" (código ${listing.code}), em ${formatLocation(listing)}, anunciado por ${formatPrice(listing.price)}. Podemos conversar?`;
}
