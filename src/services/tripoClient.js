import { Client, handle_file } from '@gradio/client';

const SPACE_ID = 'Jose16062007/TripoSR';

let clientPromise;

async function getClient() {
  if (!clientPromise) {
    clientPromise = Client.connect(SPACE_ID).catch((error) => {
      clientPromise = null;
      throw error;
    });
  }
  return clientPromise;
}

/**
 * Experimental image-to-3D adapter.
 * The selected image is uploaded directly to the public community Space above.
 */
export async function createImageModel(imageFile) {
  if (!(imageFile instanceof File)) {
    throw new Error('צריך לבחור קובץ תמונה לפני יצירת המודל.');
  }

  const client = await getClient();
  const result = await client.predict('/professor', [
    handle_file(imageFile),
    256,
    0.85
  ]);

  const output = result?.data?.[0];
  const url = typeof output === 'string' ? output : output?.url || output?.path;

  if (!url) {
    throw new Error('המנוע סיים לפעול, אבל לא התקבל קישור לקובץ GLB.');
  }

  return {
    url,
    name: output?.orig_name || 'dimora-model.glb'
  };
}
