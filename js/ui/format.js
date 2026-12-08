/**
 * @file format.js
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Formats prices, numbers, counts and locations in Brazilian Portuguese.
 */

const priceFormatter = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
  maximumFractionDigits: 0,
});
const numberFormatter = new Intl.NumberFormat('pt-BR');
const areaFormatter = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 2 });

/**
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Formats a price in reais without cents.
 *
 * @param value - price in BRL
 * @return text such as "R$ 1.150.000"
 */
export function formatPrice(value) {
  return priceFormatter.format(value || 0);
}

/**
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Formats a number with thousand separators.
 *
 * @param value - number
 * @return text such as "1.200"
 */
export function formatNumber(value) {
  return numberFormatter.format(value || 0);
}

/**
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Formats an area in square meters with a decimal comma.
 *
 * @param value - area in square meters
 * @return text such as "85,5 m²"
 */
export function formatArea(value) {
  return `${areaFormatter.format(value || 0)} m²`;
}

/**
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Writes a count with the singular or plural word.
 *
 * @param count - number of items
 * @param singular - word for one item
 * @param plural - word for many items
 * @return text such as "3 quartos"
 */
export function formatCount(count, singular, plural) {
  return `${count} ${count === 1 ? singular : plural}`;
}

/**
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Joins the neighborhood and the city of a listing.
 *
 * @param listing - listing object
 * @return text such as "Savassi, Belo Horizonte"
 */
export function formatLocation(listing) {
  return [listing.neighborhood, listing.city].filter(Boolean).join(', ');
}
