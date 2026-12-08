/**
 * @file watermark.js
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Draws the broker watermark on a photo canvas before it is uploaded.
 */

import { watermarkText } from '../config.js';

// Visual choices for the watermark look.
const WATERMARK_OPACITY = 0.38;
const WATERMARK_FONT_WEIGHT = 600;
const WATERMARK_FONT_FAMILY = 'system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif';
const WATERMARK_SIZE_RATIO = 1 / 16;
const WATERMARK_MAX_WIDTH_RATIO = 0.8;
const WATERMARK_MAX_HEIGHT_RATIO = 0.1;
const WATERMARK_SHADOW_COLOR = 'rgba(0, 0, 0, .35)';
const WATERMARK_SHADOW_BLUR_RATIO = 0.25;

/**
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Builds the canvas font string for a given size.
 *
 * @param fontSize - font size in pixels
 * @return canvas font string
 */
function watermarkFont(fontSize) {
  return `${WATERMARK_FONT_WEIGHT} ${fontSize}px ${WATERMARK_FONT_FAMILY}`;
}

/**
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Draws the watermark text centered on the canvas, shrunk to fit its width and height.
 *
 * @param context - 2D context of the canvas
 * @param width - canvas width in pixels
 * @param height - canvas height in pixels
 */
function drawWatermarkText(context, width, height) {
  // The height cap keeps the text small on wide panoramas.
  let fontSize = Math.min(width * WATERMARK_SIZE_RATIO, height * WATERMARK_MAX_HEIGHT_RATIO);
  context.font = watermarkFont(fontSize);
  const textWidth = context.measureText(watermarkText).width;
  const maxTextWidth = width * WATERMARK_MAX_WIDTH_RATIO;
  if (textWidth > maxTextWidth) {
    fontSize *= maxTextWidth / textWidth;
    context.font = watermarkFont(fontSize);
  }
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.shadowColor = WATERMARK_SHADOW_COLOR;
  context.shadowBlur = fontSize * WATERMARK_SHADOW_BLUR_RATIO;
  context.fillStyle = '#ffffff';
  context.fillText(watermarkText, width / 2, height / 2);
}

/**
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Draws the watermark on a photo canvas, or nothing when the text is empty.
 *
 * @param canvas - canvas that already holds the photo
 */
export function drawWatermark(canvas) {
  if (!watermarkText) return;
  const context = canvas.getContext('2d');
  context.save();
  context.globalAlpha = WATERMARK_OPACITY;
  drawWatermarkText(context, canvas.width, canvas.height);
  context.restore();
}
