/**
 * @file watermark.js
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Draws the broker logo as a watermark on a photo canvas before it is uploaded.
 */

import { watermarkLogoUrl } from '../config.js';

// Visual choices for the watermark look.
const WATERMARK_OPACITY = 0.5;
const WATERMARK_WIDTH_RATIO = 0.55;
const WATERMARK_MAX_HEIGHT_RATIO = 0.25;
const WATERMARK_GLOW_COLOR = 'rgba(255, 255, 255, .7)';
const WATERMARK_GLOW_BLUR_RATIO = 0.05;
const WATERMARK_GLOW_PASSES = 4;

let logoPromise = null;

/**
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Loads the watermark logo once and reuses the same promise afterwards.
 *
 * @return promise of the decoded logo image, rejected with a clear error when it cannot load
 */
function loadLogo() {
  if (!logoPromise) {
    const image = new Image();
    image.src = watermarkLogoUrl;
    logoPromise = image.decode().then(
      () => image,
      () => {
        // A later upload tries again instead of reusing the failure.
        logoPromise = null;
        throw new Error(`Could not load the watermark logo at ${watermarkLogoUrl}.`);
      },
    );
  }
  return logoPromise;
}

/**
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Draws the logo on its own canvas with a soft light glow behind it, so it reads on dark photos.
 *
 * @param logo - decoded logo image
 * @param logoWidth - logo width in pixels
 * @param logoHeight - logo height in pixels
 * @return canvas with the glowing logo and a margin for the glow
 */
function glowingLogo(logo, logoWidth, logoHeight) {
  const blur = logoHeight * WATERMARK_GLOW_BLUR_RATIO;
  const margin = Math.ceil(blur * 2);
  const canvas = document.createElement('canvas');
  canvas.width = Math.ceil(logoWidth) + margin * 2;
  canvas.height = Math.ceil(logoHeight) + margin * 2;
  const context = canvas.getContext('2d');
  context.shadowColor = WATERMARK_GLOW_COLOR;
  context.shadowBlur = blur;
  // Each pass makes the glow a little denser.
  for (let pass = 0; pass < WATERMARK_GLOW_PASSES; pass += 1) {
    context.drawImage(logo, margin, margin, logoWidth, logoHeight);
  }
  return canvas;
}

/**
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Draws the logo watermark centered on a photo canvas, or nothing when the logo URL is empty.
 *
 * @param canvas - canvas that already holds the photo
 * @return promise that resolves once the watermark is drawn, rejected when the logo cannot load
 */
export async function drawWatermark(canvas) {
  if (!watermarkLogoUrl) return;
  const logo = await loadLogo();
  // The height cap keeps the logo small on wide panoramas.
  let logoWidth = canvas.width * WATERMARK_WIDTH_RATIO;
  let logoHeight = logoWidth * (logo.naturalHeight / logo.naturalWidth);
  const maxHeight = canvas.height * WATERMARK_MAX_HEIGHT_RATIO;
  if (logoHeight > maxHeight) {
    logoWidth *= maxHeight / logoHeight;
    logoHeight = maxHeight;
  }
  const glow = glowingLogo(logo, logoWidth, logoHeight);
  const context = canvas.getContext('2d');
  context.save();
  context.globalAlpha = WATERMARK_OPACITY;
  context.drawImage(glow, (canvas.width - glow.width) / 2, (canvas.height - glow.height) / 2);
  context.restore();
}
