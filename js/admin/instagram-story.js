/**
 * @file instagram-story.js
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Builds a ready Instagram story image of a listing and hands it to the phone share sheet, with the link copied for the Link sticker.
 */

import { coverPhoto } from '../data/listing-queries.js';
import { LARGE_WIDTH, photoUrl } from '../services/photo-url.js';
import { formatArea, formatCount, formatLocation, formatPrice } from '../ui/format.js';
import { dismissOpenDialog, trackOpenDialog } from '../ui/dialog.js';
import { icon, INSTAGRAM_LOGO } from '../ui/icons.js';
import { hideToast, showToast } from '../ui/toast.js';

/** Story size in pixels, the 9:16 format Instagram expects. */
const STORY_WIDTH = 1080;
const STORY_HEIGHT = 1920;

/** Instagram covers the top (profile and progress bar) and the bottom (reply bar) of a story, so everything important stays between these lines. */
const SAFE_TOP = 250;
const SAFE_BOTTOM = 1580;

/** Layout choices: how far the ivory panel rises over the photo, its corner radius and the space above its text. */
const PANEL_OVERLAP = 48;
const PANEL_RADIUS = 48;
const PANEL_PADDING_TOP = 76;

/** Layout choice: left and right margin of the panel text. */
const SIDE_PADDING = 84;
const TEXT_WIDTH = STORY_WIDTH - SIDE_PADDING * 2;

/** Layout choices: empty band left on the photo for the Link sticker, the hint below it and the shade that makes the hint readable. */
const STICKER_BAND_HEIGHT = 220;
const STICKER_HINT_GAP = 40;
const HINT_PANEL_GAP = 48;
const PHOTO_SHADE_HEIGHT = 420;

/** Layout choices: font sizes, line heights and gaps of the panel text. */
const TYPE_FONT_SIZE = 28;
const TYPE_GAP = 26;
const TITLE_FONT_SIZE = 80;
const TITLE_LINE_HEIGHT = 86;
const TITLE_MAX_LINES = 3;
const TITLE_GAP = 26;
const PRICE_FONT_SIZE = 64;
const PRICE_GAP = 22;
const LOCATION_FONT_SIZE = 36;
const LOCATION_GAP = 16;
const FACTS_FONT_SIZE = 32;
const HINT_FONT_SIZE = 32;

/** Layout choices: logo width, the space between the text and the logo, and the transparent margin on the left of the logo file. */
const LOGO_WIDTH = 280;
const LOGO_GAP = 76;
const LOGO_LEFT_INSET = 14;

/** Layout choice: size of the compass mark on the no-photo background. */
const MARK_SIZE = 300;

/** Layout choices: position, angle and size of the sold ribbon across the top right corner, with its text below the top safe line. */
const RIBBON_CENTER_X = 840;
const RIBBON_CENTER_Y = 440;
const RIBBON_ANGLE = (38 * Math.PI) / 180;
const RIBBON_LENGTH = 1500;
const RIBBON_THICKNESS = 120;

/** Site palette, the same values as css/base.css. */
const COLORS = {
  background: '#FAF9F5',
  ink: '#173D40',
  muted: '#546964',
  primary: '#064E59',
  primaryHover: '#0A5F6C',
  primaryDeep: '#043A42',
  gold: '#D4AF37',
  goldLight: '#E4CD7C',
};

const SERIF = '"Cormorant Garamond", Georgia, serif';
const SANS = 'Inter, system-ui, sans-serif';

/** Longest wait for the web fonts before drawing with the fallback fonts. */
const FONT_WAIT_MS = 4000;

/** JPEG quality of the exported story. */
const JPEG_QUALITY = 0.9;

const LOGO_URL = new URL('../../assets/logo.png', import.meta.url).href;
const MARK_URL = new URL('../../assets/logo-mark.png', import.meta.url).href;

/**
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Waits for a number of milliseconds.
 *
 * @param milliseconds - time to wait
 * @return promise that settles after the time
 */
function wait(milliseconds) {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

/**
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Loads an image in CORS mode, so drawing it keeps the canvas exportable.
 *
 * @param source - image URL or data URL
 * @return promise of the decoded image element
 */
async function loadImage(source) {
  const image = new Image();
  image.crossOrigin = 'anonymous';
  image.src = source;
  await image.decode();
  return image;
}

/**
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Loads an image and gives null when it fails, so the story can use a fallback.
 *
 * @param source - image URL, data URL or empty text
 * @return promise of the image element, or null
 */
async function loadImageOrNull(source) {
  if (!source) return null;
  try {
    return await loadImage(source);
  } catch {
    return null;
  }
}

/**
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Loads the web fonts used on the story with the characters it draws, giving up after a while.
 *
 * @param sampleText - text with the characters that will be drawn
 * @return promise that settles when the fonts are ready or the wait ends
 */
async function loadFonts(sampleText) {
  if (!document.fonts?.load) return;
  const fonts = [
    `600 ${TITLE_FONT_SIZE}px "Cormorant Garamond"`,
    `400 ${FACTS_FONT_SIZE}px Inter`,
    `500 ${LOCATION_FONT_SIZE}px Inter`,
    `600 ${TYPE_FONT_SIZE}px Inter`,
    `700 ${PRICE_FONT_SIZE}px Inter`,
  ];
  const loads = Promise.all(fonts.map((font) => document.fonts.load(font, sampleText))).catch(() => {});
  await Promise.race([loads, wait(FONT_WAIT_MS)]);
}

/**
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Cuts a line of text so it fits a width, ending it with an ellipsis when cut.
 *
 * @param context - canvas 2D context with the font already set
 * @param text - text to fit
 * @param maxWidth - available width in pixels
 * @return the text, shortened when needed
 */
function fitLine(context, text, maxWidth) {
  if (context.measureText(text).width <= maxWidth) return text;
  let shortened = text;
  while (shortened && context.measureText(`${shortened}…`).width > maxWidth) {
    shortened = shortened.slice(0, -1);
  }
  return `${shortened.trimEnd()}…`;
}

/**
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Splits text into lines that fit a width, ending the last line with an ellipsis when the text is longer.
 *
 * @param context - canvas 2D context with the font already set
 * @param text - text to wrap
 * @param maxWidth - available width in pixels
 * @param maxLines - most lines allowed
 * @return array of lines
 */
function wrapLines(context, text, maxWidth, maxLines) {
  const words = text.split(/\s+/).filter(Boolean);
  const lines = [];
  let current = '';
  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (!current || context.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  if (lines.length <= maxLines) return lines.map((line) => fitLine(context, line, maxWidth));

  const kept = lines.slice(0, maxLines);
  // Drops the trailing punctuation so the cut line ends as "gourmet…" and not "gourmet,…".
  const lastLine = kept[maxLines - 1].replace(/[\s,.;:!?-]+$/, '');
  kept[maxLines - 1] = fitLine(context, `${lastLine}…`, maxWidth);
  return kept;
}

/**
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Lists the area, bedrooms, bathrooms and parking spots of a listing, skipping the empty ones.
 *
 * @param listing - listing object
 * @return text such as "420 m² · 4 quartos · 5 banheiros · 4 vagas"
 */
function factsText(listing) {
  const facts = [];
  if (listing.area) facts.push(formatArea(listing.area));
  if (listing.bedrooms) facts.push(formatCount(listing.bedrooms, 'quarto', 'quartos'));
  if (listing.bathrooms) facts.push(formatCount(listing.bathrooms, 'banheiro', 'banheiros'));
  if (listing.parkingSpots) facts.push(formatCount(listing.parkingSpots, 'vaga', 'vagas'));
  return facts.join('  ·  ');
}

/**
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Draws a photo so it covers a box, cropping the sides that do not fit.
 *
 * @param context - canvas 2D context
 * @param image - loaded image
 * @param width - box width
 * @param height - box height
 */
function drawCover(context, image, width, height) {
  const scale = Math.max(width / image.naturalWidth, height / image.naturalHeight);
  const sourceWidth = width / scale;
  const sourceHeight = height / scale;
  const sourceX = (image.naturalWidth - sourceWidth) / 2;
  const sourceY = (image.naturalHeight - sourceHeight) / 2;
  context.drawImage(image, sourceX, sourceY, sourceWidth, sourceHeight, 0, 0, width, height);
}

/**
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Draws the teal background with the compass mark used when the listing has no photo.
 *
 * @param context - canvas 2D context
 * @param mark - loaded compass mark, or null
 * @param layout - story layout from storyLayout
 */
function drawNoPhotoBackground(context, mark, layout) {
  const gradient = context.createLinearGradient(0, 0, STORY_WIDTH, layout.photoHeight);
  gradient.addColorStop(0, COLORS.primaryHover);
  gradient.addColorStop(1, COLORS.primaryDeep);
  context.fillStyle = gradient;
  context.fillRect(0, 0, STORY_WIDTH, layout.photoHeight);
  if (!mark) return;
  // Centers the mark in the visible photo area above the sticker band.
  const markX = (STORY_WIDTH - MARK_SIZE) / 2;
  const markY = (SAFE_TOP + layout.stickerBandTop - MARK_SIZE) / 2;
  context.drawImage(mark, markX, markY, MARK_SIZE, MARK_SIZE);
}

/**
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Darkens the bottom of the photo so the hint text reads on any picture.
 *
 * @param context - canvas 2D context
 * @param layout - story layout from storyLayout
 */
function drawPhotoShade(context, layout) {
  const shadeTop = layout.panelTop - PHOTO_SHADE_HEIGHT;
  const shade = context.createLinearGradient(0, shadeTop, 0, layout.panelTop);
  shade.addColorStop(0, 'rgba(6, 30, 34, 0)');
  shade.addColorStop(1, 'rgba(6, 30, 34, .6)');
  context.fillStyle = shade;
  context.fillRect(0, shadeTop, STORY_WIDTH, PHOTO_SHADE_HEIGHT);
}

/**
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Dims the photo and draws the teal and gold "VENDIDO" ribbon across the top right corner, like the site ribbon.
 *
 * @param context - canvas 2D context
 * @param layout - story layout from storyLayout
 */
function drawSoldRibbon(context, layout) {
  context.save();
  context.fillStyle = 'rgba(6, 40, 45, .28)';
  context.fillRect(0, 0, STORY_WIDTH, layout.photoHeight);
  context.beginPath();
  context.rect(0, 0, STORY_WIDTH, layout.photoHeight);
  context.clip();
  context.translate(RIBBON_CENTER_X, RIBBON_CENTER_Y);
  context.rotate(RIBBON_ANGLE);
  context.shadowColor = 'rgba(0, 0, 0, .3)';
  context.shadowBlur = 24;
  context.shadowOffsetY = 8;
  context.fillStyle = COLORS.primary;
  context.fillRect(-RIBBON_LENGTH / 2, -RIBBON_THICKNESS / 2, RIBBON_LENGTH, RIBBON_THICKNESS);
  context.shadowColor = 'transparent';
  context.fillStyle = COLORS.gold;
  context.fillRect(-RIBBON_LENGTH / 2, -RIBBON_THICKNESS / 2, RIBBON_LENGTH, 4);
  context.fillRect(-RIBBON_LENGTH / 2, RIBBON_THICKNESS / 2 - 4, RIBBON_LENGTH, 4);
  context.fillStyle = COLORS.goldLight;
  context.font = `700 48px ${SANS}`;
  context.letterSpacing = '12px';
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillText('VENDIDO', 6, 2);
  context.restore();
}

/**
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Writes the hint under the empty band left for the Link sticker.
 *
 * @param context - canvas 2D context
 * @param layout - story layout from storyLayout
 */
function drawStickerHint(context, layout) {
  context.save();
  context.fillStyle = 'rgba(250, 249, 245, .92)';
  context.font = `500 ${HINT_FONT_SIZE}px ${SANS}`;
  context.textAlign = 'center';
  context.textBaseline = 'alphabetic';
  context.shadowColor = 'rgba(0, 0, 0, .35)';
  context.shadowBlur = 12;
  context.fillText('Toque no link para ver fotos e detalhes', STORY_WIDTH / 2, layout.hintBaseline);
  context.restore();
}

/**
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Draws the ivory panel with rounded top corners over the bottom of the photo.
 *
 * @param context - canvas 2D context
 * @param layout - story layout from storyLayout
 */
function drawPanel(context, layout) {
  context.fillStyle = COLORS.background;
  context.beginPath();
  context.roundRect(0, layout.panelTop, STORY_WIDTH, STORY_HEIGHT - layout.panelTop + PANEL_RADIUS, [PANEL_RADIUS, PANEL_RADIUS, 0, 0]);
  context.fill();
}

/**
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Lists the text rows of the panel (type, title lines, price, location and facts), already cut to fit, skipping the empty ones.
 *
 * @param context - canvas 2D context, used to measure the text
 * @param listing - listing object
 * @return array of rows, each with text, font, color, letterSpacing, height, gapAfter and strike
 */
function listingTextRows(context, listing) {
  const rows = [];

  /**
   * @author Vinicius Trindade
   * @date Dec 8, 2026
   *
   * @brief Adds one row, cutting its text to the panel width with the row font.
   *
   * @param row - row with text, font, color, height and gapAfter, plus optional letterSpacing and strike
   */
  function addRow(row) {
    context.font = row.font;
    context.letterSpacing = row.letterSpacing || '0px';
    rows.push({ letterSpacing: '0px', strike: false, ...row, text: fitLine(context, row.text, TEXT_WIDTH) });
  }

  if (listing.type) {
    const typeFont = `600 ${TYPE_FONT_SIZE}px ${SANS}`;
    addRow({ text: listing.type.toUpperCase(), font: typeFont, color: COLORS.primary, letterSpacing: '6px', height: TYPE_FONT_SIZE, gapAfter: TYPE_GAP });
  }

  const titleFont = `600 ${TITLE_FONT_SIZE}px ${SERIF}`;
  context.font = titleFont;
  context.letterSpacing = '0px';
  const titleLines = wrapLines(context, listing.title || '', TEXT_WIDTH, TITLE_MAX_LINES);
  titleLines.forEach((line, index) => {
    const isLast = index === titleLines.length - 1;
    addRow({ text: line, font: titleFont, color: COLORS.ink, height: TITLE_LINE_HEIGHT, gapAfter: isLast ? TITLE_GAP : 0 });
  });

  if (listing.price) {
    const priceFont = `700 ${PRICE_FONT_SIZE}px ${SANS}`;
    const priceColor = listing.sold ? COLORS.muted : COLORS.ink;
    addRow({ text: formatPrice(listing.price), font: priceFont, color: priceColor, height: PRICE_FONT_SIZE, gapAfter: PRICE_GAP, strike: Boolean(listing.sold) });
  }

  const location = formatLocation(listing);
  if (location) {
    addRow({ text: location, font: `500 ${LOCATION_FONT_SIZE}px ${SANS}`, color: COLORS.muted, height: LOCATION_FONT_SIZE, gapAfter: LOCATION_GAP });
  }
  const facts = factsText(listing);
  if (facts) addRow({ text: facts, font: `400 ${FACTS_FONT_SIZE}px ${SANS}`, color: COLORS.muted, height: FACTS_FONT_SIZE, gapAfter: 0 });
  return rows;
}

/**
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Places the panel, the hint and the sticker band from the bottom up, so the logo ends on the bottom safe line whatever the title length.
 *
 * @param rows - panel text rows from listingTextRows
 * @param logoHeight - drawn logo height, or 0 without a logo
 * @return object with logoTop, textTop, panelTop, photoHeight, hintBaseline and stickerBandTop
 */
function storyLayout(rows, logoHeight) {
  const lastGap = rows.length ? rows[rows.length - 1].gapAfter : 0;
  const textHeight = rows.reduce((total, row) => total + row.height + row.gapAfter, 0) - lastGap;
  const logoTop = SAFE_BOTTOM - logoHeight;
  const textTop = logoTop - (logoHeight ? LOGO_GAP : 0) - textHeight;
  const panelTop = textTop - PANEL_PADDING_TOP;
  const hintBaseline = panelTop - HINT_PANEL_GAP;
  const stickerBandTop = hintBaseline - HINT_FONT_SIZE - STICKER_HINT_GAP - STICKER_BAND_HEIGHT;
  return { logoTop, textTop, panelTop, photoHeight: panelTop + PANEL_OVERLAP, hintBaseline, stickerBandTop };
}

/**
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Writes the panel text rows, striking the price of a sold listing.
 *
 * @param context - canvas 2D context
 * @param rows - panel text rows from listingTextRows
 * @param layout - story layout from storyLayout
 */
function drawListingText(context, rows, layout) {
  context.save();
  context.textAlign = 'left';
  context.textBaseline = 'top';
  let top = layout.textTop;
  for (const row of rows) {
    context.font = row.font;
    context.letterSpacing = row.letterSpacing;
    context.fillStyle = row.color;
    context.fillText(row.text, SIDE_PADDING, top);
    if (row.strike) {
      const strikeY = top + row.height * 0.55;
      context.fillRect(SIDE_PADDING, strikeY, context.measureText(row.text).width, 4);
    }
    top += row.height + row.gapAfter;
  }
  context.restore();
}

/**
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Draws the broker logo at the bottom of the panel.
 *
 * @param context - canvas 2D context
 * @param logo - loaded logo, or null
 * @param layout - story layout from storyLayout
 */
function drawLogo(context, logo, layout) {
  if (!logo) return;
  const logoHeight = (LOGO_WIDTH * logo.naturalHeight) / logo.naturalWidth;
  context.drawImage(logo, SIDE_PADDING - LOGO_LEFT_INSET, layout.logoTop, LOGO_WIDTH, logoHeight);
}

/**
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Turns a canvas into a JPEG file.
 *
 * @param canvas - drawn canvas
 * @param fileName - name of the file
 * @return promise of the JPEG file, rejected with a SecurityError when a photo tainted the canvas
 */
function canvasToFile(canvas, fileName) {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(new File([blob], fileName, { type: 'image/jpeg' })) : reject(new Error('Story export failed.'))),
      'image/jpeg',
      JPEG_QUALITY,
    );
  });
}

/**
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Draws the whole story of a listing on a new canvas.
 *
 * @param listing - listing object
 * @param images - object with the loaded photo, logo and mark, each one or null
 * @return drawn canvas
 */
function drawStory(listing, { photo, logo, mark }) {
  const canvas = document.createElement('canvas');
  canvas.width = STORY_WIDTH;
  canvas.height = STORY_HEIGHT;
  const context = canvas.getContext('2d');
  const rows = listingTextRows(context, listing);
  const logoHeight = logo ? (LOGO_WIDTH * logo.naturalHeight) / logo.naturalWidth : 0;
  const layout = storyLayout(rows, logoHeight);

  context.fillStyle = COLORS.background;
  context.fillRect(0, 0, STORY_WIDTH, STORY_HEIGHT);
  if (photo) drawCover(context, photo, STORY_WIDTH, layout.photoHeight);
  else drawNoPhotoBackground(context, mark, layout);
  if (listing.sold) drawSoldRibbon(context, layout);
  drawPhotoShade(context, layout);
  drawStickerHint(context, layout);
  drawPanel(context, layout);
  drawListingText(context, rows, layout);
  drawLogo(context, logo, layout);
  return canvas;
}

/**
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Draws the story image of a listing, again without the photo when the photo blocks the export.
 *
 * @param listing - listing object
 * @return promise of the story as a JPEG file named story-<code>.jpg
 */
async function buildStoryFile(listing) {
  const sampleText = [listing.type?.toUpperCase(), listing.title, formatPrice(listing.price), formatLocation(listing), factsText(listing)]
    .filter(Boolean)
    .join(' ');
  const [photo, logo, mark] = await Promise.all([
    loadImageOrNull(photoUrl(coverPhoto(listing), LARGE_WIDTH)),
    loadImageOrNull(LOGO_URL),
    loadImageOrNull(MARK_URL),
    loadFonts(sampleText),
  ]);
  const fileName = `story-${listing.code || listing.id}.jpg`;
  try {
    return await canvasToFile(drawStory(listing, { photo, logo, mark }), fileName);
  } catch (error) {
    if (!photo || error?.name !== 'SecurityError') throw error;
    // A photo that taints the canvas blocks the export, so the story goes without it.
    return canvasToFile(drawStory(listing, { photo: null, logo, mark }), fileName);
  }
}

/**
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Tells whether this is a phone or tablet whose share sheet takes an image file, where Instagram can be picked.
 *        Desktop browsers can share files too, but Instagram is not on their share sheet, so they get the download.
 *
 * @param file - story file
 * @return true when the story can go to Instagram through the share sheet
 */
function canShareToInstagram(file) {
  if (!window.matchMedia?.('(pointer: coarse)').matches) return false;
  try {
    return Boolean(navigator.share && navigator.canShare?.({ files: [file] }));
  } catch {
    return false;
  }
}

/**
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Builds one dialog button with an icon and a plain text label.
 *
 * @param label - visible text
 * @param style - button style, such as 'primary' or 'soft'
 * @param iconMarkup - SVG markup of the icon, or empty text
 * @return button element
 */
function dialogButton(label, style, iconMarkup = '') {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = `btn ${style}`;
  button.innerHTML = iconMarkup;
  button.append(label);
  return button;
}

/**
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Shows the story preview with the steps and the share, or download and copy, buttons.
 *
 * @param listing - listing object
 * @param file - story JPEG file
 * @param url - link of the listing page
 * @return promise that settles when the dialog closes
 */
function openStoryDialog(listing, file, url) {
  dismissOpenDialog();
  const layer = document.getElementById('layer');
  const previousFocus = document.activeElement;
  const imageUrl = URL.createObjectURL(file);
  const sharesFile = canShareToInstagram(file);

  layer.innerHTML = `
    <div class="modal story-modal" role="dialog" aria-modal="true" aria-labelledby="story-title" aria-describedby="story-steps">
      <div class="modal-box story-box">
        <h3 id="story-title">Story do Instagram</h3>
        <img class="story-preview" width="${STORY_WIDTH}" height="${STORY_HEIGHT}">
        <ol class="story-steps" id="story-steps"><li></li><li></li></ol>
        <div class="modal-buttons is-grid"></div>
      </div>
    </div>`;
  const modal = layer.querySelector('.modal');
  const preview = modal.querySelector('.story-preview');
  preview.src = imageUrl;
  preview.alt = `Prévia do story: ${listing.title}`;
  const [firstStep, secondStep] = modal.querySelectorAll('.story-steps li');

  const closeButton = dialogButton('Fechar', 'soft');
  let buttons;
  if (sharesFile) {
    firstStep.textContent = 'Toque em Compartilhar no Instagram e escolha Story.';
    secondStep.textContent = 'No story, toque no adesivo Link e cole. O link é copiado ao tocar no botão.';
    const shareButton = dialogButton('Compartilhar no Instagram', 'primary', INSTAGRAM_LOGO);
    closeButton.classList.add('is-wide');
    buttons = [shareButton, closeButton];
  } else {
    firstStep.textContent = 'Baixe a imagem e envie para o seu celular.';
    secondStep.textContent = 'No Instagram, crie um story com ela, toque no adesivo Link e cole o link do imóvel.';
    buttons = [dialogButton('Baixar imagem', 'primary', icon('download')), dialogButton('Copiar link', 'soft', icon('link')), closeButton];
  }
  modal.querySelector('.modal-buttons').append(...buttons);
  buttons[0].focus();

  /**
   * @author Vinicius Trindade
   * @date Dec 8, 2026
   *
   * @brief Shows the link in the second step, for when the clipboard does not work.
   */
  function showLinkInSteps() {
    const link = document.createElement('span');
    link.className = 'story-link';
    link.textContent = url;
    secondStep.textContent = 'No story, toque no adesivo Link e cole este link: ';
    secondStep.append(link);
  }

  return new Promise((resolve) => {
    /** True while the share sheet is open, so a second tap does not open it again. */
    let sharing = false;
    /** True once the dialog closed, so a share that ends later does not close it twice. */
    let closed = false;

    /**
     * @author Vinicius Trindade
     * @date Dec 8, 2026
     *
     * @brief Closes the dialog and frees the preview image.
     */
    function close() {
      if (closed) return;
      closed = true;
      trackOpenDialog(null);
      document.removeEventListener('keydown', onKeyDown);
      layer.innerHTML = '';
      URL.revokeObjectURL(imageUrl);
      if (previousFocus?.isConnected) previousFocus.focus();
      resolve();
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
      if (event.key === 'Escape') close();
      if (event.key === 'Tab') {
        const index = buttons.indexOf(document.activeElement);
        const next = event.shiftKey ? index - 1 : index + 1;
        event.preventDefault();
        buttons[(next + buttons.length) % buttons.length].focus();
      }
    }

    /**
     * @author Vinicius Trindade
     * @date Dec 8, 2026
     *
     * @brief Copies the link and opens the share sheet with the story file, in the same tap.
     *
     * @return promise that settles when the share sheet closes
     */
    async function shareToInstagram() {
      if (sharing) return;
      sharing = true;
      // Both calls start before any await, so Safari still sees the tap.
      const copied = navigator.clipboard?.writeText(url).then(() => true, () => false) ?? Promise.resolve(false);
      let shared = false;
      try {
        await navigator.share({ files: [file] });
        shared = true;
      } catch (error) {
        if (error?.name !== 'AbortError') showToast('Não deu para abrir o compartilhamento.', true);
      }
      sharing = false;
      if (!(await copied)) {
        showLinkInSteps();
        return;
      }
      if (shared) close();
    }

    /**
     * @author Vinicius Trindade
     * @date Dec 8, 2026
     *
     * @brief Saves the story image with the browser download.
     */
    function downloadImage() {
      const link = document.createElement('a');
      link.href = imageUrl;
      link.download = file.name;
      link.click();
    }

    /**
     * @author Vinicius Trindade
     * @date Dec 8, 2026
     *
     * @brief Copies the link and tells the user how it went.
     *
     * @return promise that settles after the toast is shown
     */
    async function copyLink() {
      try {
        await navigator.clipboard.writeText(url);
        showToast('Link copiado.');
      } catch {
        showLinkInSteps();
      }
    }

    trackOpenDialog(close);
    document.addEventListener('keydown', onKeyDown);
    modal.addEventListener('click', (event) => {
      if (event.target === modal) close();
    });
    closeButton.addEventListener('click', close);
    if (sharesFile) {
      buttons[0].addEventListener('click', shareToInstagram);
    } else {
      buttons[0].addEventListener('click', downloadImage);
      buttons[1].addEventListener('click', copyLink);
    }
  });
}

/**
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Builds the story of a listing and shows it ready to post, with the link for the Link sticker.
 *
 * @param listing - listing object
 * @param url - link of the listing page
 * @return promise that settles when the story dialog closes
 */
export async function shareInstagramStory(listing, url) {
  showToast('Preparando o story…');
  let file;
  try {
    file = await buildStoryFile(listing);
  } catch {
    showToast('Não deu para criar a imagem do story.', true);
    return;
  }
  hideToast();
  await openStoryDialog(listing, file, url);
}
