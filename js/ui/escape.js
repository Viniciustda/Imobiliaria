/**
 * @file escape.js
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Escapes text before it goes into HTML markup.
 */

const HTML_ENTITIES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

/**
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Replaces the characters that have a meaning in HTML.
 *
 * @param value - any value, turned into text
 * @return text safe to place inside HTML elements and quoted attributes
 */
export function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (character) => HTML_ENTITIES[character]);
}
