/**
 * @file login-view.js
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Sign-in card of the admin panel.
 */

import { isDemoMode } from '../config.js';
import { GOOGLE_LOGO } from '../ui/icons.js';

const SILENT_ERROR_CODES = new Set(['auth/popup-closed-by-user', 'auth/cancelled-popup-request']);

/**
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Turns a sign-in error into a message for the user.
 *
 * @param error - error thrown by store.signIn
 * @return message in Portuguese, or an empty text when the user closed the popup
 */
function signInErrorMessage(error) {
  if (error?.code === 'not-admin') return 'Esta conta não tem acesso ao painel.';
  if (error?.code === 'auth/popup-blocked') return 'O navegador bloqueou a janela do Google. Libere as janelas deste site e tente de novo.';
  if (SILENT_ERROR_CODES.has(error?.code)) return '';
  return 'Não deu para entrar. Confira a internet e tente de novo.';
}

/**
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Renders the sign-in card. The admin page switches views when the session changes.
 *
 * @param container - element that receives the card
 * @param store - listing store
 */
export function renderLoginView(container, store) {
  const buttonContent = isDemoMode ? 'Entrar (modo demonstração)' : `${GOOGLE_LOGO}Entrar com Google`;
  container.innerHTML = `
    <div class="login-card">
      <div class="brand login-brand">
        <img class="brand-mark" src="assets/logo-mark.png" alt="" width="256" height="256">
        <span class="brand-wordmark">
          <img class="brand-script" src="assets/logo-script.png" alt="Walter Abel" width="497" height="119">
          <span class="brand-tagline">Negócios Imobiliários</span>
        </span>
      </div>
      <h1>Área do Walter</h1>
      <p class="note">Esta página não aparece no site. Só quem tem o endereço chega aqui, e só a conta Google do Walter entra.</p>
      <button type="button" class="btn ${isDemoMode ? 'primary' : 'google'} big" id="sign-in">${buttonContent}</button>
      <p class="field-error" id="sign-in-error" role="alert"></p>
    </div>`;

  const button = container.querySelector('#sign-in');
  const errorLine = container.querySelector('#sign-in-error');
  button.addEventListener('click', async () => {
    button.disabled = true;
    errorLine.textContent = '';
    try {
      await store.signIn();
    } catch (error) {
      errorLine.textContent = signInErrorMessage(error);
    } finally {
      button.disabled = false;
    }
  });
}
