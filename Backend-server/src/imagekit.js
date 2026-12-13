import ImageKit from 'imagekit';

let client = null;

export function isImageKitConfigured() {
  return Boolean(
    process.env.IMAGEKIT_PUBLIC_KEY?.trim() &&
      process.env.IMAGEKIT_PRIVATE_KEY?.trim() &&
      process.env.IMAGEKIT_URL_ENDPOINT?.trim(),
  );
}

function getClient() {
  if (!isImageKitConfigured()) {
    throw new Error(
      'ImageKit is not configured. Set IMAGEKIT_PUBLIC_KEY, IMAGEKIT_PRIVATE_KEY, and IMAGEKIT_URL_ENDPOINT.',
    );
  }
  if (!client) {
    client = new ImageKit({
      publicKey: process.env.IMAGEKIT_PUBLIC_KEY.trim(),
      privateKey: process.env.IMAGEKIT_PRIVATE_KEY.trim(),
      urlEndpoint: process.env.IMAGEKIT_URL_ENDPOINT.trim().replace(/\/+$/, ''),
    });
  }
  return client;
}

function sanitizeFolder(folder = 'general') {
  const safe = String(folder || 'general')
    .toLowerCase()
    .replace(/[^a-z0-9/_-]/g, '')
    .replace(/^\/+|\/+$/g, '');
  return `/namaste-darbar/${safe || 'general'}`;
}

function sanitizeFileName(name = 'image.jpg') {
  const clean = String(name || 'image.jpg')
    .trim()
    .replace(/[^a-zA-Z0-9._-]/g, '_');
  return clean || `image_${Date.now()}.jpg`;
}

/**
 * Upload an image buffer or base64/URL string to ImageKit.
 */
export async function uploadImage({ buffer, file, fileName, folder = 'general' }) {
  const ik = getClient();
  const payload = buffer ?? file;
  if (!payload) {
    throw new Error('No image file provided.');
  }

  const res = await ik.upload({
    file: payload,
    fileName: sanitizeFileName(fileName),
    folder: sanitizeFolder(folder),
    useUniqueFileName: true,
  });

  return {
    url: res.url,
    fileId: res.fileId,
    thumbnailUrl: res.thumbnailUrl || res.url,
    name: res.name,
    width: res.width || null,
    height: res.height || null,
  };
}

/**
 * Delete an image from ImageKit by fileId (best-effort if already missing).
 */
export async function deleteImage(fileId) {
  if (!fileId || !isImageKitConfigured()) return false;
  try {
    const ik = getClient();
    await ik.deleteFile(fileId);
    return true;
  } catch (err) {
    console.warn(`[imagekit] Failed to delete file ${fileId}:`, err?.message || err);
    return false;
  }
}

/**
 * Generate client-side authentication parameters for ImageKit uploads.
 */
export function getUploadAuth() {
  const ik = getClient();
  const params = ik.getAuthenticationParameters();
  return {
    ...params,
    publicKey: process.env.IMAGEKIT_PUBLIC_KEY.trim(),
    urlEndpoint: process.env.IMAGEKIT_URL_ENDPOINT.trim().replace(/\/+$/, ''),
  };
}
