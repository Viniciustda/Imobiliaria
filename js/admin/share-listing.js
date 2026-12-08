/**
 * @file share-listing.js
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Sends the public page of a listing to a client, with the system share sheet or a WhatsApp and copy link dialog.
 */

import { choiceDialog } from '../ui/dialog.js';
import { formatLocation, formatPrice } from '../ui/format.js';
import { showToast } from '../ui/toast.js';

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
 * @brief Shows the dialog with the WhatsApp and copy link options.
 *
 * @param listing - listing object
 * @param text - text that goes before the link
 * @param url - link of the listing page
 * @return promise that settles after the chosen option runs
 */
async function openShareDialog(listing, text, url) {
  const choice = await choiceDialog({
    title: 'Compartilhar imóvel',
    text: listing.title,
    grid: true,
    choices: [
      { label: 'Fechar', value: null, style: 'soft' },
      { label: 'Copiar link', value: 'copy', style: 'soft', iconName: 'link' },
      { label: 'Enviar pelo WhatsApp', value: 'whatsapp', style: 'primary', iconName: 'whatsapp' },
    ],
  });
  if (choice === 'whatsapp') {
    window.open(`https://wa.me/?text=${encodeURIComponent(`${text} ${url}`)}`, '_blank', 'noopener');
  }
  if (choice === 'copy') await copyLink(url);
}

/**
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Shares the public page of a listing, or explains why a hidden listing cannot be shared.
 *
 * @param listing - listing object
 * @return promise that settles when the sharing ends
 */
export async function shareListing(listing) {
  if (listing.hidden) {
    showToast('Este imóvel está oculto. Mostre no site antes de compartilhar.', true);
    return;
  }
  const text = shareText(listing);
  const url = listingPageUrl(listing);

  if (navigator.share) {
    try {
      await navigator.share({ title: listing.title, text, url });
      return;
    } catch (error) {
      if (error?.name === 'AbortError') return;
    }
  }
  await openShareDialog(listing, text, url);
}
