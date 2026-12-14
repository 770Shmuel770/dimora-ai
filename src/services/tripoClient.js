import { Client, handle_file } from '@gradio/client';

// Use the active Image-to-3D Studio Space instead of the blank TripoSR Space.
const SPACE_URL = 'https://mrboost-image-to-3d-studio.hf.space';
const API_NAME = '/generate_3d_glb';
const ENGINE = 'Hunyuan3D-2 / TRELLIS (Full 360° Mesh · ZeroGPU Cluster)';

let clientPromise;

function explainConnectionError(error) {
  const message = String(error?.message || error || '');
  if (/Unexpected token\s*'?</i.test(message) || /not valid JSON|Unexpected end of JSON/i.test(message)) {
    return new Error('החיבור לשרת המידול נכשל: התקבלה תשובת HTML במקום נתוני API. השרת מסומן כפעיל, אך ממשק Gradio אינו מחזיר כרגע את נתוני החיבור הדרושים. זו תקלה בצד השרת או בממשק שלו, ולא בתמונה שבחרת.');
  }
  return new Error('לא הצלחנו להתחבר למנוע המידול: ' + message.slice(0, 300));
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
 * Sends the image to a public community Space. Do not upload private images.
 * The full 360-degree engine is selected; a fallback depth-relief result is rejected.
 */
export async function createImageModel(imageFile) {
  if (!(imageFile instanceof File)) {
    throw new Error('צריך לבחור קובץ תמונה לפני יצירת המודל.');
  }

  try {
    const client = await getClient();
    const result = await client.predict(API_NAME, [
      handle_file(imageFile),
      ENGINE,
      0.35,
      192
    ]);

    const output = result?.data?.[0];
    const details = String(result?.data?.[1] || '');
    if (/Depth-Anything|Relief Mesh/i.test(details)) {
      throw new Error('השרת הצליח ליצור רק תבליט תלת־ממדי, ולא מודל מלא מכל הצדדים. לכן לא הצגנו אותו כתוצאה תקינה.');
    }

    const url = typeof output === 'string' ? output : output?.url || output?.path;
    if (!url) {
      throw new Error('המנוע לא החזיר קובץ GLB.');
    }

    return {
      url,
      name: output?.orig_name || 'dimora-model.glb'
    };
  } catch (error) {
    if (/תבליט תלת־ממדי/.test(error?.message || '')) throw error;
    if (error?.message?.startsWith('לא הצלחנו להתחבר') || error?.message?.startsWith('שרת המידול')) throw error;
    throw explainConnectionError(error);
  }
}
