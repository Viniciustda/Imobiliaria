/**
 * @file photo-url.js
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Builds Cloudinary delivery URLs with automatic format, quality and a width per use.
 */

/** Width for listing cards and admin thumbnails. */
export const CARD_WIDTH = 800;

/** Width for the detail gallery and the home slideshow. */
export const LARGE_WIDTH = 1600;

const UPLOAD_SEGMENT = '/image/upload/';

/**
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Gets the URL to show a photo at a given width.
 *
 * @param photo - photo object with url
 * @param width - display width in pixels
 * @return Cloudinary URL with transformations, or the stored URL for other sources
 */
export function photoUrl(photo, width) {
  const url = photo?.url || '';
  if (!url.includes('res.cloudinary.com') || !url.includes(UPLOAD_SEGMENT)) return url;
  return url.replace(UPLOAD_SEGMENT, `${UPLOAD_SEGMENT}f_auto,q_auto,c_limit,w_${width}/`);
}
