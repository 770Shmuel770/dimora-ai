const API_BASE_URL = (import.meta.env.VITE_DIMORA_API_URL || '').replace(/\/$/, '');

export class DimoraApiError extends Error {
  constructor(message, status = 0) {
    super(message);
    this.name = 'DimoraApiError';
    this.status = status;
  }
}

async function request(path, options = {}) {
  if (!API_BASE_URL) {
    throw new DimoraApiError(
      'שרת יצירת המודלים עדיין לא הוגדר. יש לחבר שרת AI ולהגדיר VITE_DIMORA_API_URL.'
    );
  }

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, options);
  } catch {
    throw new DimoraApiError('לא ניתן להגיע לשרת DIMORA AI. בדוק שהשרת פועל.');
  }

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new DimoraApiError(payload.error || payload.message || 'השרת לא הצליח לבצע את הבקשה.', response.status);
  }
  return payload;
}

/**
 * Sends either a text prompt, images, or both to the DIMORA backend.
 * The backend is responsible for selecting the configured 3D provider.
 */
export async function create3DGeneration({ prompt = '', images = [] }) {
  if (!prompt.trim() && images.length === 0) {
    throw new DimoraApiError('צריך לכתוב תיאור או להעלות לפחות תמונה אחת.');
  }

  const body = new FormData();
  if (prompt.trim()) body.append('prompt', prompt.trim());
  images.forEach((image) => body.append('images', image));

  return request('/api/v1/generations', { method: 'POST', body });
}

export async function get3DGeneration(generationId) {
  if (!generationId) throw new DimoraApiError('לא התקבל מזהה יצירה מהשרת.');
  return request(`/api/v1/generations/${encodeURIComponent(generationId)}`);
}
