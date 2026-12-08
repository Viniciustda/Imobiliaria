/**
 * @file dialog.js
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Confirmation dialog for actions that change or remove data.
 */

/**
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Asks the user to confirm an action.
 *
 * @param options - object with title, text, confirmLabel and danger (true for a red button)
 * @return promise of true when the user confirms, false otherwise
 */
export function confirmDialog({ title, text, confirmLabel, danger = false }) {
  const layer = document.getElementById('layer');
  const previousFocus = document.activeElement;

  layer.innerHTML = `
    <div class="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title" aria-describedby="modal-text">
      <div class="modal-box">
        <h3 id="modal-title"></h3>
        <p id="modal-text"></p>
        <div class="modal-buttons">
          <button type="button" class="btn soft" data-answer="no">Cancelar</button>
          <button type="button" class="btn ${danger ? 'danger' : 'primary'}" data-answer="yes"></button>
        </div>
      </div>
    </div>`;
  const modal = layer.querySelector('.modal');
  modal.querySelector('#modal-title').textContent = title;
  modal.querySelector('#modal-text').textContent = text;
  modal.querySelector('[data-answer="yes"]').textContent = confirmLabel;
  const buttons = [...modal.querySelectorAll('button')];
  buttons[0].focus();

  return new Promise((resolve) => {
    /**
     * @author Vinicius Trindade
     * @date Dec 8, 2026
     *
     * @brief Closes the dialog and gives the answer.
     *
     * @param answer - true when confirmed
     */
    function close(answer) {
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
      if (event.key === 'Escape') close(false);
      if (event.key === 'Tab') {
        const index = buttons.indexOf(document.activeElement);
        const next = event.shiftKey ? index - 1 : index + 1;
        event.preventDefault();
        buttons[(next + buttons.length) % buttons.length].focus();
      }
    }

    document.addEventListener('keydown', onKeyDown);
    modal.addEventListener('click', (event) => {
      if (event.target === modal) close(false);
      const answer = event.target.closest('[data-answer]')?.dataset.answer;
      if (answer) close(answer === 'yes');
    });
  });
}
