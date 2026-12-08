/**
 * @file photo-upload.js
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Resizes and watermarks photos in the browser, then uploads them to Cloudinary or keeps them as data URLs in demo mode.
 */

import { cloudinaryConfig, isDemoMode } from '../config.js';
import { drawWatermark } from './watermark.js';

const UPLOAD_LONGEST_SIDE = 1600;
const UPLOAD_JPEG_QUALITY = 0.82;

// Smaller in demo mode because localStorage holds about 5 MB per site.
const DEMO_LONGEST_SIDE = 1000;
const DEMO_JPEG_QUALITY = 0.75;

/**
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Draws an image file on a canvas no larger than the given side, with the watermark on top.
 *
 * @param file - image file chosen by the user
 * @param longestSide - maximum width or height in pixels
 * @return promise of the canvas with the resized and watermarked image
 */
async function drawResized(file, longestSide) {
  const objectUrl = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = objectUrl;
    await image.decode();
    const scale = Math.min(1, longestSide / Math.max(image.naturalWidth, image.naturalHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(image.naturalWidth * scale);
    canvas.height = Math.round(image.naturalHeight * scale);
    const context = canvas.getContext('2d');
    context.fillStyle = '#ffffff';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    await drawWatermark(canvas);
    return canvas;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

/**
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Turns a canvas into a JPEG blob.
 *
 * @param canvas - canvas with the image
 * @param quality - JPEG quality from 0 to 1
 * @return promise of the JPEG blob
 */
function canvasToJpeg(canvas, quality) {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('Could not encode the photo.'))), 'image/jpeg', quality);
  });
}

/**
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Sends a JPEG to Cloudinary with an unsigned upload preset.
 *
 * @param blob - JPEG to send
 * @param onProgress - receives the sent fraction from 0 to 1
 * @return promise of the Cloudinary response
 */
function sendToCloudinary(blob, onProgress) {
  return new Promise((resolve, reject) => {
    const form = new FormData();
    form.append('file', blob, 'photo.jpg');
    form.append('upload_preset', cloudinaryConfig.uploadPreset);
    if (cloudinaryConfig.folder) form.append('folder', cloudinaryConfig.folder);

    const request = new XMLHttpRequest();
    request.open('POST', `https://api.cloudinary.com/v1_1/${cloudinaryConfig.cloudName}/image/upload`);
    request.upload.addEventListener('progress', (event) => {
      if (event.lengthComputable) onProgress(event.loaded / event.total);
    });
    request.addEventListener('load', () => {
      if (request.status >= 200 && request.status < 300) resolve(JSON.parse(request.responseText));
      else reject(new Error(`Cloudinary answered ${request.status}.`));
    });
    request.addEventListener('error', () => reject(new Error('Network error while uploading.')));
    request.send(form);
  });
}

/**
 * @author Vinicius Trindade
 * @date Dec 8, 2026
 *
 * @brief Resizes, watermarks and stores one photo.
 *
 * @param file - image file chosen by the user
 * @param onProgress - receives the sent fraction from 0 to 1
 * @return promise of the photo object { url, publicId, width, height }
 */
export async function uploadPhoto(file, onProgress = () => {}) {
  if (isDemoMode) {
    const canvas = await drawResized(file, DEMO_LONGEST_SIDE);
    onProgress(1);
    return {
      url: canvas.toDataURL('image/jpeg', DEMO_JPEG_QUALITY),
      publicId: '',
      width: canvas.width,
      height: canvas.height,
    };
  }
  if (!cloudinaryConfig.cloudName || !cloudinaryConfig.uploadPreset) {
    throw new Error('Cloudinary is not configured in js/config.js.');
  }
  const canvas = await drawResized(file, UPLOAD_LONGEST_SIDE);
  const blob = await canvasToJpeg(canvas, UPLOAD_JPEG_QUALITY);
  const response = await sendToCloudinary(blob, onProgress);
  return {
    url: response.secure_url,
    publicId: response.public_id,
    width: response.width,
    height: response.height,
  };
}
