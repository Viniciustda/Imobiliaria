/**
 * @file listing-form.js
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Admin form to create or edit a listing, with validation and a sticky save bar.
 */

import { LISTING_TYPES } from '../data/listing-types.js';
import { escapeHtml } from '../ui/escape.js';
import { optionsHtml } from '../ui/filters.js';
import { formatNumber } from '../ui/format.js';
import { icon } from '../ui/icons.js';
import { showToast } from '../ui/toast.js';
import { createPhotoManager } from './photo-manager.js';

const DEFAULT_CITY = 'Belo Horizonte';
const MAX_ROOM_COUNT = 20;
const COUNT_FIELDS = [
  ['bedrooms', 'Quartos', 'bed'],
  ['bathrooms', 'Banheiros', 'bath'],
  ['parkingSpots', 'Vagas', 'car'],
];

/**
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Keeps only the digits of a text and reads them as a number.
 *
 * @param text - text typed by the user
 * @return whole number, 0 when there are no digits
 */
function digitsToNumber(text) {
  return Number(String(text).replace(/\D/g, '')) || 0;
}

/**
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Reads an area typed with a decimal comma, such as "85,5" or "1.200,75".
 *
 * @param text - text typed by the user
 * @return area in square meters, 0 when empty, NaN when the text is not a valid area
 */
function parseArea(text) {
  const cleaned = String(text).replace(/\s|m²|m2/gi, '');
  if (!cleaned) return 0;
  let normalized = cleaned;
  if (cleaned.includes(',')) normalized = cleaned.replace(/\./g, '').replace(',', '.');
  else if (/^\d{1,3}(\.\d{3})+$/.test(cleaned)) normalized = cleaned.replace(/\./g, '');
  if (!/^\d+(\.\d+)?$/.test(normalized)) return NaN;
  return Math.round(Number(normalized) * 100) / 100;
}

/**
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Writes an area in the form field, with a decimal comma and no thousand separator.
 *
 * @param area - area in square meters
 * @return text such as "85,5", or an empty text when the area is zero
 */
function areaInputValue(area) {
  return area ? String(area).replace('.', ',') : '';
}

/**
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Builds a counter with minus and plus buttons.
 *
 * @param key - field name
 * @param label - visible label
 * @param iconName - icon shown before the label
 * @param value - starting value
 * @return HTML markup
 */
function stepperHtml(key, label, iconName, value) {
  const lowerLabel = label.toLowerCase();
  return `
    <div>
      <span class="field-label" id="label-${key}">${icon(iconName)}${label}</span>
      <div class="stepper" role="group" aria-labelledby="label-${key}">
        <button type="button" data-step="${key}" data-delta="-1" aria-label="Menos ${lowerLabel}">−</button>
        <output id="count-${key}" aria-live="polite">${value}</output>
        <button type="button" data-step="${key}" data-delta="1" aria-label="Mais ${lowerLabel}">+</button>
      </div>
    </div>`;
}

/**
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Builds a slot for an inline validation message.
 *
 * @param field - field name
 * @return HTML markup
 */
function errorSlotHtml(field) {
  return `<div class="field-error" id="error-${field}" hidden></div>`;
}

/**
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Writes the toast shown after the form saves.
 *
 * @param editing - true when an existing listing was changed
 * @param hidden - true when the listing stays only in the panel
 * @return message
 */
function savedToastMessage(editing, hidden) {
  if (editing) return 'Alterações salvas.';
  return hidden ? 'Imóvel salvo. Ele fica só aqui no painel.' : 'Imóvel publicado no site!';
}

/**
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Renders the form and saves the listing.
 *
 * @param container - element that receives the form
 * @param options - object with store, listing (null to create), neighborhoods, onDataChanged and onDone
 */
export function renderListingForm(container, { store, listing, neighborhoods, onDataChanged, onDone }) {
  const draft = listing
    ? { ...listing }
    : {
        title: '',
        type: LISTING_TYPES[0],
        price: 0,
        area: 0,
        neighborhood: '',
        city: DEFAULT_CITY,
        bedrooms: 0,
        bathrooms: 0,
        parkingSpots: 0,
        description: '',
        photos: [],
        coverIndex: 0,
        featured: false,
        hidden: false,
      };
  const counts = { bedrooms: draft.bedrooms || 0, bathrooms: draft.bathrooms || 0, parkingSpots: draft.parkingSpots || 0 };

  container.innerHTML = `
    <a class="back-link" href="#painel-walter" id="form-back">${icon('left')}Voltar para seus imóveis</a>
    <h1>${listing ? 'Editar imóvel' : 'Cadastrar imóvel'}</h1>
    <form id="listing-form" novalidate>
      <section class="form-box">
        <h2><i>1</i>Informações</h2>
        <div class="field">
          <label for="listing-title">Título do anúncio</label>
          <input type="text" id="listing-title" value="${escapeHtml(draft.title)}" placeholder="Ex.: Casa com piscina no Belvedere" aria-describedby="error-title">
          ${errorSlotHtml('title')}
        </div>
        <div class="two-columns">
          <div class="field">
            <label for="listing-type">Tipo</label>
            <select id="listing-type">${optionsHtml(LISTING_TYPES.map((type) => [type, type]), draft.type)}</select>
          </div>
          <div class="field">
            <label for="listing-price">Preço</label>
            <div class="money"><span>R$</span><input type="text" inputmode="numeric" id="listing-price" value="${draft.price ? formatNumber(draft.price) : ''}" placeholder="0" aria-describedby="error-price"></div>
            ${errorSlotHtml('price')}
          </div>
          <div class="field">
            <label for="listing-area">Área (m²)</label>
            <input type="text" inputmode="decimal" id="listing-area" value="${areaInputValue(draft.area)}" placeholder="Ex.: 85,5" aria-describedby="error-area">
            ${errorSlotHtml('area')}
          </div>
          <div class="field">
            <label for="listing-city">Cidade</label>
            <input type="text" id="listing-city" value="${escapeHtml(draft.city)}">
          </div>
        </div>
        <div class="field">
          <label for="listing-neighborhood">Bairro ou região</label>
          <input type="text" id="listing-neighborhood" list="neighborhood-options" value="${escapeHtml(draft.neighborhood)}" placeholder="Ex.: Savassi" aria-describedby="neighborhood-hint error-neighborhood">
          <datalist id="neighborhood-options">${neighborhoods.map((name) => `<option value="${escapeHtml(name)}">`).join('')}</datalist>
          <div class="hint" id="neighborhood-hint">É esse nome que aparece no filtro de região do site.</div>
          ${errorSlotHtml('neighborhood')}
        </div>
        <div class="three-columns">${COUNT_FIELDS.map(([key, label, iconName]) => stepperHtml(key, label, iconName, counts[key])).join('')}</div>
      </section>
      <section class="form-box">
        <h2><i>2</i>Fotos</h2>
        <div id="photo-section"></div>
      </section>
      <section class="form-box">
        <h2><i>3</i>Descrição</h2>
        <div class="field">
          <label for="listing-description">Escreva do seu jeito</label>
          <textarea id="listing-description" placeholder="Diferenciais, condomínio, IPTU, o que tem por perto...">${escapeHtml(draft.description)}</textarea>
        </div>
      </section>
      <section class="form-box">
        <h2><i>4</i>No site</h2>
        <label class="switch"><input type="checkbox" id="listing-visible" aria-describedby="visible-hint"${draft.hidden ? '' : ' checked'}> Mostrar este imóvel no site</label>
        <div class="hint" id="visible-hint">Desligado, o imóvel fica só aqui no painel e não aparece para os visitantes.</div>
        <label class="switch"><input type="checkbox" id="listing-featured" aria-describedby="featured-hint"${draft.featured ? ' checked' : ''}> Mostrar este imóvel passando no topo da página inicial</label>
        <div class="hint" id="featured-hint">A foto de capa aparece em tela grande, junto com o título e o preço. Imóveis vendidos ou ocultos não passam no topo.</div>
      </section>
      <div class="save-bar">
        <button type="button" class="btn soft" id="form-cancel">Cancelar</button>
        <button type="submit" class="btn primary" id="form-save">${icon('check')}<span>Salvar imóvel</span></button>
      </div>
    </form>`;

  const form = container.querySelector('#listing-form');
  const saveButton = container.querySelector('#form-save');
  const saveLabel = saveButton.querySelector('span');
  /**
   * @author Vinicius Trindade
   * @date Dec 8, 2026
   *
   * @brief Finds a form field by its short name.
   *
   * @param name - field name, such as title or price
   * @return the input, select or textarea element
   */
  const field = (name) => container.querySelector(`#listing-${name}`);

  /**
   * @author Vinicius Trindade
   * @date Dec 8, 2026
   *
   * @brief Enables or disables the save button and explains why.
   *
   * @param busy - true while photos upload or the listing saves
   * @param label - text of the button
   */
  function setSaveState(busy, label) {
    saveButton.disabled = busy;
    saveLabel.textContent = label;
  }

  /**
   * @author Vinicius Trindade
   * @date Dec 8, 2026
   *
   * @brief Gives the text used to describe the photos, taken from the title field.
   *
   * @return title of the listing, or a generic text when the title is empty
   */
  function photoTitle() {
    return field('title').value.trim() || 'Foto do imóvel';
  }

  /**
   * @author Vinicius Trindade
   * @date Dec 8, 2026
   *
   * @brief Locks the save button while photos upload.
   *
   * @param busy - true while at least one photo is uploading
   */
  function onPhotosBusyChange(busy) {
    setSaveState(busy, busy ? 'Enviando fotos…' : 'Salvar imóvel');
  }

  const photoManager = createPhotoManager(container.querySelector('#photo-section'), {
    photos: draft.photos || [],
    coverIndex: draft.coverIndex || 0,
    title: photoTitle,
    onBusyChange: onPhotosBusyChange,
  });

  /**
   * @author Vinicius Trindade
   * @date Dec 8, 2026
   *
   * @brief Shows or hides the validation message of a field.
   *
   * @param name - field name
   * @param message - text to show, or an empty text to hide it
   */
  function setError(name, message) {
    const slot = container.querySelector(`#error-${name}`);
    slot.textContent = message;
    slot.hidden = !message;
    field(name).setAttribute('aria-invalid', String(Boolean(message)));
  }

  /**
   * @author Vinicius Trindade
   * @date Dec 8, 2026
   *
   * @brief Reads the form into a listing data object.
   *
   * @return listing fields ready to save
   */
  function readForm() {
    return {
      title: field('title').value.trim(),
      type: field('type').value,
      price: digitsToNumber(field('price').value),
      area: parseArea(field('area').value),
      city: field('city').value.trim(),
      neighborhood: field('neighborhood').value.trim(),
      bedrooms: counts.bedrooms,
      bathrooms: counts.bathrooms,
      parkingSpots: counts.parkingSpots,
      description: field('description').value.trim(),
      featured: field('featured').checked,
      hidden: !field('visible').checked,
      photos: photoManager.getPhotos(),
      coverIndex: photoManager.getCoverIndex(),
    };
  }

  /**
   * @author Vinicius Trindade
   * @date Dec 8, 2026
   *
   * @brief Checks the required fields and shows the messages.
   *
   * @param data - listing fields
   * @return true when the form can be saved
   */
  function validate(data) {
    const errors = {
      title: data.title ? '' : 'Escreva um título para o anúncio.',
      price: data.price ? '' : 'Coloque o preço. Só números, os pontos entram sozinhos.',
      area: Number.isFinite(data.area) && data.area >= 0 ? '' : 'Coloque a área só com números, como 85 ou 85,5.',
      neighborhood: data.neighborhood ? '' : 'Coloque o bairro ou a região.',
    };
    Object.entries(errors).forEach(([name, message]) => setError(name, message));
    const firstInvalid = Object.keys(errors).find((name) => errors[name]);
    if (firstInvalid) {
      field(firstInvalid).focus();
      field(firstInvalid).scrollIntoView({ block: 'center' });
    }
    return !firstInvalid;
  }

  /**
   * @author Vinicius Trindade
   * @date Dec 8, 2026
   *
   * @brief Leaves the form without saving.
   *
   * @param event - click event
   */
  function cancel(event) {
    event.preventDefault();
    onDone();
  }

  container.querySelector('#form-back').addEventListener('click', cancel);
  container.querySelector('#form-cancel').addEventListener('click', cancel);

  field('price').addEventListener('input', (event) => {
    const value = digitsToNumber(event.target.value);
    event.target.value = value ? formatNumber(value) : '';
  });
  ['title', 'price', 'area', 'neighborhood'].forEach((name) =>
    field(name).addEventListener('input', () => setError(name, '')),
  );

  form.addEventListener('click', (event) => {
    const button = event.target.closest('[data-step]');
    if (!button) return;
    const key = button.dataset.step;
    counts[key] = Math.max(0, Math.min(MAX_ROOM_COUNT, counts[key] + Number(button.dataset.delta)));
    container.querySelector(`#count-${key}`).textContent = String(counts[key]);
  });

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (photoManager.isBusy()) return;
    const data = readForm();
    if (!validate(data)) return;
    setSaveState(true, 'Salvando…');
    try {
      if (listing) await store.update(listing.id, data);
      else await store.create(data);
      onDataChanged();
      showToast(savedToastMessage(Boolean(listing), data.hidden));
      onDone();
    } catch (error) {
      setSaveState(false, 'Salvar imóvel');
      showToast(
        error?.code === 'storage-full'
          ? 'Não deu para guardar neste navegador. Tente com menos fotos.'
          : 'Não deu para salvar. Confira a internet e tente de novo.',
        true,
      );
    }
  });
}
