/**
 * @file share-listing.js
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Sends the public page of a listing to a client as an Instagram story, through the system share sheet or WhatsApp, or as a copied link.
 */

import { choiceDialog } from '../ui/dialog.js';
import { formatLocation, formatPrice } from '../ui/format.js';
import { showToast } from '../ui/toast.js';
import { shareInstagramStory } from './instagram-story.js';

/** True while a share runs, so a second tap does not start another one or build the story twice. */
let shareInProgress = false;

/**
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Builds the address of the public page of a listing.
 *
 * @param listing - listing object
 * @return absolute URL of the listing page
 */
function listingPageUrl(listing) {
  return `${location.origin}${location.pathname}#imovel-${encodeURIComponent(listing.id)}`;
}

/**
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Writes the short text that goes before the link.
 *
 * @param listing - listing object
 * @return text with the title, the price and the location
 */
function shareText(listing) {
  const titleLine = listing.sold ? `Imóvel já vendido: ${listing.title}` : listing.title;
  const detailsLine = [formatPrice(listing.price), formatLocation(listing)].filter(Boolean).join(' · ');
  return `${titleLine}\n${detailsLine}\nVeja as fotos e os detalhes:`;
}

/**
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Copies the link to the clipboard and tells the user how it went.
 *
 * @param url - link to copy
 * @return promise that settles after the toast is shown
 */
async function copyLink(url) {
  try {
    await navigator.clipboard.writeText(url);
    showToast('Link copiado. Agora é só colar na conversa.');
  } catch {
    showToast('Não deu para copiar o link.', true);
  }
}

/**
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Opens the system share sheet with the text and the link.
 *
 * @param listing - listing object
 * @param text - text that goes before the link
 * @param url - link of the listing page
 * @return promise that settles when the share sheet closes
 */
async function sendWithShareSheet(listing, text, url) {
  try {
    await navigator.share({ title: listing.title, text, url });
  } catch (error) {
    if (error?.name !== 'AbortError') showToast('Não deu para abrir o compartilhamento.', true);
  }
}

/**
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Asks how to share a listing and runs the chosen way.
 *
 * @param listing - visible listing object
 * @return promise that settles when the chosen way ends
 */
async function runShare(listing) {
  const text = shareText(listing);
  const url = listingPageUrl(listing);
  const sendChoice = navigator.share
    ? { label: 'Enviar link', value: 'send', style: 'primary', iconName: 'share' }
    : { label: 'Enviar pelo WhatsApp', value: 'whatsapp', style: 'primary', iconName: 'whatsapp' };

  const choice = await choiceDialog({
    title: 'Compartilhar imóvel',
    text: listing.title,
    grid: true,
    choices: [
      { label: 'Story do Instagram', value: 'story', style: 'primary', iconName: 'instagram' },
      sendChoice,
      { label: 'Copiar link', value: 'copy', style: 'soft', iconName: 'link' },
      { label: 'Fechar', value: null, style: 'soft' },
    ],
  });
  if (choice === 'story') await shareInstagramStory(listing, url);
  if (choice === 'send') await sendWithShareSheet(listing, text, url);
  if (choice === 'whatsapp') {
    window.open(`https://wa.me/?text=${encodeURIComponent(`${text} ${url}`)}`, '_blank', 'noopener');
  }
  if (choice === 'copy') await copyLink(url);
}

/**
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Shares the public page of a listing as an Instagram story, through the share sheet or WhatsApp, or by copying the link.
 *        A hidden listing cannot be shared, and a tap while a share runs does nothing.
 *
 * @param listing - listing object
 * @return promise that settles when the sharing ends
 */
export async function shareListing(listing) {
  if (shareInProgress) return;
  if (listing.hidden) {
    showToast('Este imóvel está oculto. Mostre no site antes de compartilhar.', true);
    return;
  }
  shareInProgress = true;
  try {
    await runShare(listing);
  } finally {
    shareInProgress = false;
  }
}
