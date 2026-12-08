/**
 * @file listing-photo.js
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Renders a listing photo, or the logo placeholder when there is no photo.
 */

import { escapeHtml } from './escape.js';
import { photoUrl } from '../services/photo-url.js';

/**
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Builds the logo placeholder shown when a listing has no photo.
 *
 * @return HTML markup
 */
function placeholderHtml() {
  return '<div class="photo-placeholder" aria-hidden="true"><img class="photo-placeholder-mark" src="assets/logo-mark.png" alt="" width="256" height="256"></div>';
}

/**
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Builds an img element for a photo, or the placeholder.
 *
 * @param photo - photo object with url, width and height, or null
 * @param options - object with width (display width), alt (text for screen readers) and eager (load now)
 * @return HTML markup
 */
export function photoHtml(photo, { width, alt = '', eager = false }) {
  if (!photo?.url) return placeholderHtml();
  const size = photo.width && photo.height ? ` width="${Number(photo.width)}" height="${Number(photo.height)}"` : '';
  const loading = eager ? '' : ' loading="lazy"';
  return `<img src="${escapeHtml(photoUrl(photo, width))}" alt="${escapeHtml(alt)}"${size}${loading} decoding="async">`;
}
