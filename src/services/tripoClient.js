import { Client, handle_file } from '@gradio/client';

// Stable Fast 3D is hosted as a public community Space.
// Its runtime may restart or return a transient HTML/error page instead of API JSON.
const SPACE_URL = 'https://upsampler-stable-fast-3d.hf.space';
const API_NAME = '/image_to_glb';
const MODAL_API_URL = (import.meta.env.VITE_DIMORA_MODEL_API_URL || '').replace(/\/+$/, '');

let clientPromise;

function getErrorText(error) {
  return String(error?.message || error || 'Unknown server error');
}

function isQuotaError(message) {
  return /GPU|quota|busy|queue|rate.?limit|too many|exceeded.*limit/i.test(message);
}

function isFilterRedirect(message) {
  const text = String(message || '').toLowerCase();
  return ['text/html', '<html', 'parent.document.location', 'window.location', 'access denied', 'blocked by'].some(part => text.includes(part));
}

function isConnectionError(message) {
  return /not valid JSON|Unexpected end of JSON|Unexpected token|404|Not Found|Failed to fetch|NetworkError|502|503|504|500|server error|html/i.test(message);
}

function resetClient() {
  clientPromise = null;
}

function explainError(error) {
  const message = getErrorText(error);

  if (isQuotaError(message)) {
    return new Error('שרת המידול פעיל, אבל כרגע אין לו משאבי GPU פנויים או שמכסת ההרצות הסתיימה. נסה שוב מאוחר יותר.');
  }

  if (isConnectionError(message)) {
    const detail = message.replace(/\s+/g, ' ').slice(0, 180);
    return new Error('החיבור לשרת Stable Fast 3D נכשל גם לאחר ניסיון התחברות מחדש. ייתכן שהרשת או הסינון חוסמים את כתובת המנוע, או שהשרת החזיר שגיאת API. פרטי התקלה: ' + detail);
  }

  return new Error('שרת המידול החזיר שגיאה: ' + message.slice(0, 260));
}

async function createWithModal(imageFile, credentials) {
  if (!credentials?.accessToken || !credentials?.eventId) {
    throw new Error('לא ניתן לאמת את החשבון או את הזמנת היצירה. התחבר מחדש ונסה שוב.');
  }
  const form = new FormData();
  form.append('image', imageFile, imageFile.name || 'image.png');
  form.append('event_id', credentials.eventId);
  const response = await fetch(`${MODAL_API_URL}/generate`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${credentials.accessToken}` },
    body: form
  });
  if (!response.ok) {
    let detail = '';
    try { detail = (await response.json())?.detail || ''; }
    catch { detail = (await response.text().catch(() => '')).slice(0, 160); }
    const quotaText = String(detail).toLowerCase();
    if ([402, 429].includes(response.status) || /spend limit|usage limit|insufficient.*credit|credit.*exhaust|quota.*exceed|billing limit/.test(quotaText)) {
      throw new Error('DIMORA_FREE_CREDIT_EXHAUSTED: הקרדיט החינמי של שרת DIMORA הסתיים או שמגבלת השימוש הופעלה. יצירת המודלים הושהתה עד לחידוש הקרדיט.');
    }
    throw new Error(detail || `שרת המידול החזיר שגיאת HTTP ${response.status}.`);
  }
  const type = (response.headers.get('content-type') || '').toLowerCase();
  if (!type.includes('model/gltf-binary') && !type.includes('application/octet-stream')) {
    throw new Error('שרת המידול החזיר תשובה שאינה קובץ GLB.');
  }
  const blob = await response.blob();
  if (!blob.size) throw new Error('שרת המידול החזיר קובץ GLB ריק.');
  return { url: URL.createObjectURL(blob), name: 'dimora-model.glb', objectUrl: true };
}

async function inspectSpaceConfig() {
  const response = await fetch(`${SPACE_URL}/config`, { cache: 'no-store' });
  const contentType = response.headers.get('content-type') || 'unknown';
  const body = await response.text();

  if (!response.ok || !contentType.toLowerCase().includes('json') || body.trimStart().startsWith('<')) {
    const preview = body.slice(0, 180).replaceAll('\n', ' ').replaceAll('\r', ' ');
    throw new Error(`בדיקת כתובת השרת נכשלה: HTTP ${response.status}; סוג תוכן: ${contentType}; ${preview}`);
  }
}

async function getClient() {
  if (!clientPromise) {
    clientPromise = inspectSpaceConfig()
      .then(() => Client.connect(SPACE_URL))
      .catch((error) => {
        resetClient();
        throw error;
      });
  }
  return clientPromise;
}

async function callModelApi(imageFile) {
  const client = await getClient();
  return client.predict(API_NAME, [
    handle_file(imageFile),
    0.85,
    'None',
    -1,
    1024
  ]);
}

/**
 * Sends the image to the public Stable Fast 3D Space.
 * Do not upload private or sensitive images to this community-hosted service.
 */
export async function createImageModel(imageFile, credentials = {}) {
  if (!(imageFile instanceof File)) {
    throw new Error('צריך לבחור קובץ תמונה לפני יצירת המודל.');
  }

  if (!imageFile.type?.startsWith('image/')) {
    throw new Error('אפשר ליצור מודל מקובץ תמונה בלבד.');
  }

  if (MODAL_API_URL) return createWithModal(imageFile, credentials);

  let result;
  try {
    result = await callModelApi(imageFile);
  } catch (firstError) {
    const firstMessage = getErrorText(firstError);

    // A network-filter redirect is not a transient Space restart; do not retry it.
    if (isFilterRedirect(firstMessage)) {
      throw explainError(firstError);
    }

    // A stale Gradio client can survive a Space restart. Discard it and reconnect once.
    if (!isConnectionError(firstMessage) || isQuotaError(firstMessage)) {
      throw explainError(firstError);
    }

    resetClient();
    try {
      result = await callModelApi(imageFile);
    } catch (retryError) {
      resetClient();
      throw explainError(retryError);
    }
  }

  const output = result?.data?.[0];
  const url = typeof output === 'string' ? output : output?.url || output?.path;

  if (!url) {
    throw new Error('שרת Stable Fast 3D הגיב, אבל לא החזיר קובץ GLB תקין.');
  }

  return {
    url,
    name: output?.orig_name || 'dimora-model.glb',
    objectUrl: false
  };
}
