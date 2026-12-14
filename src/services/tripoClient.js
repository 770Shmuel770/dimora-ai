import { Client, handle_file } from '@gradio/client';

// Connect directly to the public Gradio Space URL.
const SPACE_URL = 'https://jose16062007-triposr.hf.space';

let clientPromise;

function explainConnectionError(error) {
  const message = String(error?.message || error || '');
  if (/Unexpected token\s*'?</i.test(message) || /not valid JSON|Unexpected end of JSON/i.test(message)) {
    return new Error(
      'שרת המידול החזיר דף HTML במקום תשובת API. ייתכן שה־Space התעורר מחדש או שכתובת ה־API שלו אינה זמינה. נסה שוב בעוד דקה; אם זה חוזר, נחליף את נקודת החיבור למנוע.'
    );
  }
  return new Error('לא הצלחנו להתחבר למנוע TripoSR: ' + message.slice(0, 300));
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
 * Experimental image-to-3D adapter.
 * The image is sent to a public community Space, not stored privately by DIMORA.
 */
export async function createImageModel(imageFile) {
  if (!(imageFile instanceof File)) {
    throw new Error('צריך לבחור קובץ תמונה לפני יצירת המודל.');
  }

  try {
    const client = await getClient();
    const result = await client.predict('/professor', [
      handle_file(imageFile),
      256,
      0.85
    ]);

    const output = result?.data?.[0];
    const url = typeof output === 'string' ? output : output?.url || output?.path;
    if (!url) {
      throw new Error('המנוע לא החזיר קובץ GLB.');
    }
    return {
      url,
      name: output?.orig_name || 'dimora-model.glb'
    };
  } catch (error) {
    if (error?.message?.startsWith('שרת המידול') || error?.message?.startsWith('לא הצלחנו להתחבר')) {
      throw error;
    }
    throw explainConnectionError(error);
  }
}
