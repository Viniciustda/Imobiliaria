/**
 * @file dialog.js
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Dialogs that ask the user to pick an action, including the confirmation for changes and removals.
 */

import { icon, INSTAGRAM_LOGO, WHATSAPP_LOGO } from './icons.js';

/** Brand logos that a choice can show in place of a line icon. */
const BRAND_LOGOS = { instagram: INSTAGRAM_LOGO, whatsapp: WHATSAPP_LOGO };

/** Closes the dialog on screen with no answer, or null when no dialog is open. */
let dismissCurrentDialog = null;

/**
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Closes the dialog on screen with no answer, if there is one, so a new dialog can take its place.
 */
export function dismissOpenDialog() {
  dismissCurrentDialog?.();
}

/**
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Keeps the function that closes the dialog on screen, so the next dialog can close it first.
 *
 * @param dismiss - function that closes the dialog, or null when no dialog is open
 */
export function trackOpenDialog(dismiss) {
  dismissCurrentDialog = dismiss;
}

/**
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Builds one dialog button with an optional icon and a plain text label.
 *
 * @param choice - object with label, style ('primary', 'soft' or 'danger') and optional iconName
 * @param index - position of the choice, kept on the button
 * @return button element
 */
function choiceButton(choice, index) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = `btn ${choice.style}`;
  button.dataset.choice = String(index);
  if (choice.iconName) button.innerHTML = BRAND_LOGOS[choice.iconName] || icon(choice.iconName);
  button.append(choice.label);
  return button;
}

/**
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Shows a dialog with a title, a text and one button per choice.
 *
 * @param options - object with title, text, choices (an array of { label, value, style, iconName }) and grid (true to lay the buttons in two columns with the primary one on its own row)
 * @return promise of the value of the chosen button, or null when the dialog is dismissed
 */
export function choiceDialog({ title, text, choices, grid = false }) {
  dismissOpenDialog();
  const layer = document.getElementById('layer');
  const previousFocus = document.activeElement;

  layer.innerHTML = `
    <div class="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title" aria-describedby="modal-text">
      <div class="modal-box">
        <h3 id="modal-title"></h3>
        <p id="modal-text"></p>
        <div class="modal-buttons${grid ? ' is-grid' : ''}"></div>
      </div>
    </div>`;
  const modal = layer.querySelector('.modal');
  modal.querySelector('#modal-title').textContent = title;
  modal.querySelector('#modal-text').textContent = text;
  const buttons = choices.map(choiceButton);
  modal.querySelector('.modal-buttons').append(...buttons);
  buttons[0].focus();

  return new Promise((resolve) => {
    /**
     * @author Vinicius Trindade
     * @date Dec 8, 2026
     *
     * @brief Closes the dialog and gives the answer.
     *
     * @param answer - value of the chosen button, or null when dismissed
     */
    function close(answer) {
      trackOpenDialog(null);
      document.removeEventListener('keydown', onKeyDown);
      layer.innerHTML = '';
      if (previousFocus?.isConnected) previousFocus.focus();
      resolve(answer);
    }

    /**
     * @author Vinicius Trindade
     * @date Dec 8, 2026
     *
     * @brief Closes on Escape and keeps Tab inside the dialog.
     *
     * @param event - keyboard event
     */
    function onKeyDown(event) {
      if (event.key === 'Escape') close(null);
      if (event.key === 'Tab') {
        const index = buttons.indexOf(document.activeElement);
        const next = event.shiftKey ? index - 1 : index + 1;
        event.preventDefault();
        buttons[(next + buttons.length) % buttons.length].focus();
      }
    }

    trackOpenDialog(() => close(null));
    document.addEventListener('keydown', onKeyDown);
    modal.addEventListener('click', (event) => {
      if (event.target === modal) close(null);
      const index = event.target.closest('[data-choice]')?.dataset.choice;
      if (index !== undefined) close(choices[Number(index)].value);
    });
  });
}

/**
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Asks the user to confirm an action.
 *
 * @param options - object with title, text, confirmLabel and danger (true for a red button)
 * @return promise of true when the user confirms, false otherwise
 */
export async function confirmDialog({ title, text, confirmLabel, danger = false }) {
  const answer = await choiceDialog({
    title,
    text,
    choices: [
      { label: 'Cancelar', value: false, style: 'soft' },
      { label: confirmLabel, value: true, style: danger ? 'danger' : 'primary' },
    ],
  });
  return answer === true;
}
