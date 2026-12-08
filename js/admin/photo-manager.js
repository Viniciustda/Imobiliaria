/**
 * @file photo-manager.js
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Photo section of the admin form: drop zone, uploads with progress, cover choice, order and removal.
 */

import { CARD_WIDTH } from '../services/photo-url.js';
import { uploadPhoto } from '../services/photo-upload.js';
import { confirmDialog } from '../ui/dialog.js';
import { icon } from '../ui/icons.js';
import { photoHtml } from '../ui/listing-photo.js';
import { showToast } from '../ui/toast.js';

/**
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Builds the status overlay of a photo that is uploading or failed.
 *
 * @param item - photo item
 * @return HTML markup
 */
function statusHtml(item) {
  if (item.status === 'error') {
    return `<div class="upload-status is-error">${icon('alert')}Não deu para enviar esta foto.</div>`;
  }
  if (item.status === 'done') return '';
  const percent = Math.round(item.progress * 100);
  const label = item.status === 'waiting' ? 'Na fila…' : `Enviando… ${percent}%`;
  return `
    <div class="upload-status">
      <span class="upload-label">${label}</span>
      <span class="upload-bar" role="progressbar" aria-label="Envio da foto" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${percent}"><span style="width:${percent}%"></span></span>
    </div>`;
}

/**
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Creates the photo section inside a container.
 *
 * @param container - element that receives the section
 * @param options - object with photos, coverIndex, title (alt text) and onBusyChange(isBusy)
 * @return object with getPhotos(), getCoverIndex() and isBusy()
 */
export function createPhotoManager(container, { photos, coverIndex, title, onBusyChange }) {
  let nextKey = 0;
  let items = photos.map((photo) => ({ key: nextKey++, photo, status: 'done', progress: 1, file: null, previewUrl: '' }));
  let coverKey = items[coverIndex]?.key ?? items[0]?.key ?? null;
  let isUploading = false;

  /**
   * @author Vinicius Trindade
   * @date Dec 8, 2026
   *
   * @brief Checks whether some photo is waiting or uploading.
   *
   * @return true while uploads are pending
   */
  function isBusy() {
    return items.some((item) => item.status === 'waiting' || item.status === 'uploading');
  }

  /**
   * @author Vinicius Trindade
   * @date Dec 8, 2026
   *
   * @brief Builds the card of one photo.
   *
   * @param item - photo item
   * @param index - position in the list
   * @return HTML markup
   */
  function itemHtml(item, index) {
    const isCover = item.key === coverKey;
    const image = item.status === 'done' ? photoHtml(item.photo, { width: CARD_WIDTH, alt: title() }) : `<img src="${item.previewUrl}" alt="">`;
    const canRemove = item.status !== 'uploading';
    return `
      <div class="photo-item${isCover ? ' is-cover' : ''}" data-key="${item.key}">
        <div class="photo">
          ${image}
          ${isCover ? '<span class="cover-label">Capa</span>' : ''}
          ${statusHtml(item)}
        </div>
        <div class="photo-tools">
          <button type="button" data-photo-action="cover" class="${isCover ? 'is-on' : ''}" aria-pressed="${isCover}" aria-label="Usar como capa" title="Usar como capa">${icon('star')}</button>
          <button type="button" data-photo-action="left" aria-label="Mover para a esquerda"${index === 0 ? ' disabled' : ''}>${icon('left')}</button>
          <button type="button" data-photo-action="right" aria-label="Mover para a direita"${index === items.length - 1 ? ' disabled' : ''}>${icon('right')}</button>
          <button type="button" data-photo-action="remove" aria-label="Tirar esta foto"${canRemove ? '' : ' disabled'}>${icon('trash')}</button>
        </div>
      </div>`;
  }

  /**
   * @author Vinicius Trindade
   * @date Dec 8, 2026
   *
   * @brief Redraws the photo cards.
   */
  function renderItems() {
    container.querySelector('#photo-grid').innerHTML = items.map(itemHtml).join('');
    container.querySelector('#photo-hint').hidden = items.length === 0;
  }

  /**
   * @author Vinicius Trindade
   * @date Dec 8, 2026
   *
   * @brief Updates only the progress overlay of one photo.
   *
   * @param item - photo item
   */
  function renderProgress(item) {
    const status = container.querySelector(`[data-key="${item.key}"] .upload-status`);
    if (status) status.outerHTML = statusHtml(item);
  }

  /**
   * @author Vinicius Trindade
   * @date Dec 8, 2026
   *
   * @brief Uploads the waiting photos one at a time.
   */
  async function uploadWaiting() {
    if (isUploading) return;
    isUploading = true;
    let uploaded = 0;
    let failed = 0;
    let item = items.find((candidate) => candidate.status === 'waiting');
    while (item) {
      item.status = 'uploading';
      renderItems();
      const current = item;
      try {
        current.photo = await uploadPhoto(current.file, (fraction) => {
          current.progress = fraction;
          renderProgress(current);
        });
        current.status = 'done';
        uploaded += 1;
        URL.revokeObjectURL(current.previewUrl);
      } catch {
        current.status = 'error';
        failed += 1;
      }
      current.file = null;
      renderItems();
      item = items.find((candidate) => candidate.status === 'waiting');
    }
    isUploading = false;
    onBusyChange(false);
    if (failed) showToast('Algumas fotos não foram enviadas. Tire as que falharam e tente de novo.', true);
    else if (uploaded) showToast(uploaded > 1 ? 'Fotos adicionadas.' : 'Foto adicionada.');
  }

  /**
   * @author Vinicius Trindade
   * @date Dec 8, 2026
   *
   * @brief Queues the chosen image files for upload.
   *
   * @param files - FileList or array of files
   */
  function addFiles(files) {
    const images = [...files].filter((file) => file.type.startsWith('image/'));
    if (images.length < files.length) showToast('Só dá para enviar fotos.', true);
    if (!images.length) return;
    images.forEach((file) => {
      items.push({ key: nextKey++, photo: null, status: 'waiting', progress: 0, file, previewUrl: URL.createObjectURL(file) });
    });
    if (coverKey === null) coverKey = items[0].key;
    onBusyChange(true);
    renderItems();
    uploadWaiting();
  }

  /**
   * @author Vinicius Trindade
   * @date Dec 8, 2026
   *
   * @brief Runs a photo tool button.
   *
   * @param action - cover, left, right or remove
   * @param key - key of the photo item
   */
  async function runAction(action, key) {
    const index = items.findIndex((item) => item.key === key);
    if (index < 0) return;
    if (action === 'cover') coverKey = key;
    if (action === 'left' || action === 'right') {
      const target = action === 'left' ? index - 1 : index + 1;
      if (target < 0 || target >= items.length) return;
      [items[index], items[target]] = [items[target], items[index]];
    }
    if (action === 'remove') {
      const confirmed = await confirmDialog({
        title: 'Tirar esta foto?',
        text: 'A foto sai do anúncio quando você salvar.',
        confirmLabel: 'Tirar foto',
        danger: true,
      });
      if (!confirmed) return;
      const [removed] = items.splice(items.findIndex((item) => item.key === key), 1);
      if (removed.previewUrl) URL.revokeObjectURL(removed.previewUrl);
      if (coverKey === key) coverKey = items[0]?.key ?? null;
    }
    renderItems();
  }

  container.innerHTML = `
    <label class="drop-zone" id="drop-zone">
      ${icon('camera')}
      <b>Toque para escolher fotos</b>
      <small>ou arraste as fotos para cá. Pode escolher várias de uma vez.</small>
      <input type="file" id="photo-input" accept="image/*" multiple>
    </label>
    <div class="photo-grid" id="photo-grid"></div>
    <p class="note" id="photo-hint">A estrela escolhe a foto de capa. As setas mudam a ordem.</p>`;

  const dropZone = container.querySelector('#drop-zone');
  const input = container.querySelector('#photo-input');
  input.addEventListener('change', () => {
    addFiles(input.files);
    input.value = '';
  });
  dropZone.addEventListener('dragover', (event) => {
    event.preventDefault();
    dropZone.classList.add('is-over');
  });
  dropZone.addEventListener('dragleave', () => dropZone.classList.remove('is-over'));
  dropZone.addEventListener('drop', (event) => {
    event.preventDefault();
    dropZone.classList.remove('is-over');
    addFiles(event.dataTransfer.files);
  });
  container.querySelector('#photo-grid').addEventListener('click', (event) => {
    const button = event.target.closest('[data-photo-action]');
    if (!button) return;
    runAction(button.dataset.photoAction, Number(button.closest('[data-key]').dataset.key));
  });

  renderItems();

  return {
    isBusy,

    /**
     * @author Vinicius Trindade
     * @date Dec 8, 2026
     *
     * @brief Gets the uploaded photos in their current order.
     *
     * @return array of photo objects
     */
    getPhotos() {
      return items.filter((item) => item.status === 'done').map((item) => item.photo);
    },

    /**
     * @author Vinicius Trindade
     * @date Dec 8, 2026
     *
     * @brief Gets the position of the cover among the uploaded photos.
     *
     * @return cover index, 0 when there is no cover
     */
    getCoverIndex() {
      const done = items.filter((item) => item.status === 'done');
      return Math.max(0, done.findIndex((item) => item.key === coverKey));
    },
  };
}
