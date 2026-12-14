import { Client, handle_file } from '@gradio/client';

// This exact Space/API combination passed a live test using @gradio/client 2.8.0.
const SPACE_URL = 'https://upsampler-stable-fast-3d.hf.space';
const API_NAME = '/image_to_glb';

let clientPromise;

function explainConnectionError(error) {
  const message = String(error?.message || error || '');

  if (/not valid JSON|Unexpected end of JSON|Unexpected token|404|Not Found|Failed to fetch|NetworkError/i.test(message)) {
    return new Error('ממשק מנוע המידול אינו זמין כרגע או לא החזיר תשובת API תקינה. זו תקלה בחיבור לשרת, ולא בתמונה שבחרת.');
  }

  if (/GPU|quota|busy|queue|rate limit|too many/i.test(message)) {
    return new Error('מנוע המידול עמוס כרגע או שמכסת ההרצות הזמינה הסתיימה. אפשר לנסות שוב מאוחר יותר.');
  }

  return new Error('לא הצלחנו ליצור את המודל: ' + message.slice(0, 260));
}

async function getClient() {
  if (!clientPromise) {
    clientPromise = Client.connect(SPACE_URL).catch((error) => {
      clientPromise = null;
      throw explainConnectionError(error);
    });
  }
  return clientPromise;
}

/**
 * Sends the image to the public Stable Fast 3D Space.
 * Do not upload private or sensitive images to this community-hosted service.
 */
export async function createImageModel(imageFile) {
  if (!(imageFile instanceof File)) {
    throw new Error('צריך לבחור קובץ תמונה לפני יצירת המודל.');
  }

  if (!imageFile.type?.startsWith('image/')) {
    throw new Error('אפשר ליצור מודל מקובץ תמונה בלבד.');
  }

  try {
    const client = await getClient();
    const result = await client.predict(API_NAME, [
      handle_file(imageFile),
      0.85,
      'None',
      -1,
      1024
    ]);

    const output = result?.data?.[0];
    const url = typeof output === 'string' ? output : output?.url || output?.path;

    if (!url) {
      throw new Error('מנוע המידול לא החזיר קובץ GLB.');
    }

    return {
      url,
      name: output?.orig_name || 'dimora-model.glb'
    };
  } catch (error) {
    if (error?.message?.startsWith('ממשק מנוע') ||
        error?.message?.startsWith('מנוע המידול עמוס') ||
        error?.message?.startsWith('לא הצלחנו ליצור')) {
      throw error;
    }
    throw explainConnectionError(error);
  }
}
