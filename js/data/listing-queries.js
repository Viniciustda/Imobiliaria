/**
 * @file listing-queries.js
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Small read-only helpers over listing data.
 */

/**
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Gets the cover photo of a listing.
 *
 * @param listing - listing object
 * @return the cover photo, or null when the listing has no photos
 */
export function coverPhoto(listing) {
  const photos = listing.photos || [];
  return photos[listing.coverIndex] || photos[0] || null;
}

/**
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Gets the photos of a listing with the cover first.
 *
 * @param listing - listing object
 * @return array of photos
 */
export function photosCoverFirst(listing) {
  const cover = coverPhoto(listing);
  if (!cover) return [];
  return [cover, ...listing.photos.filter((photo) => photo !== cover)];
}

/**
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Lists the neighborhoods used by the listings, sorted.
 *
 * @param listings - array of listings
 * @return array of unique neighborhood names
 */
export function uniqueNeighborhoods(listings) {
  const names = new Set(listings.map((listing) => listing.neighborhood).filter(Boolean));
  return [...names].sort((first, second) => first.localeCompare(second, 'pt-BR'));
}

/**
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Lists the featured listings that are for sale and have a photo, for the home slideshow.
 *
 * @param listings - array of listings
 * @return array of listings
 */
export function slideshowListings(listings) {
  return listings
    .filter((listing) => listing.featured && !listing.sold && coverPhoto(listing))
    .sort((first, second) => second.createdAt - first.createdAt);
}

/**
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Compares two listings so that available ones come first and newer ones before older.
 *
 * @param first - listing
 * @param second - listing
 * @return negative, zero or positive number for Array.sort
 */
export function compareSoldLastNewestFirst(first, second) {
  return Number(first.sold) - Number(second.sold) || second.createdAt - first.createdAt;
}
