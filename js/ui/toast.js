/**
 * @file toast.js
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Shows short messages at the bottom of the screen after an action.
 */

import { icon } from './icons.js';

const TOAST_DURATION_MS = 5000;
let hideTimer = null;

/**
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Shows a message for a few seconds, replacing the previous one.
 *
 * @param message - text to show
 * @param isError - true to show it as an error
 */
export function showToast(message, isError = false) {
  hideToast();

  const toast = document.createElement('div');
  toast.className = isError ? 'toast is-error' : 'toast';
  toast.setAttribute('role', isError ? 'alert' : 'status');
  toast.innerHTML = `${icon(isError ? 'alert' : 'check')}<span></span><button type="button">OK</button>`;
  toast.querySelector('span').textContent = message;
  toast.querySelector('button').addEventListener('click', () => toast.remove());
  document.body.append(toast);
  hideTimer = setTimeout(() => toast.remove(), TOAST_DURATION_MS);
}

/**
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Removes the toast on screen, if any.
 */
export function hideToast() {
  clearTimeout(hideTimer);
  document.querySelectorAll('.toast').forEach((element) => element.remove());
}
