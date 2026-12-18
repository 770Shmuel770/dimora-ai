# DIMORA AI — Modal GPU backend

This folder contains the separate GPU inference service. It does not replace the GitHub Pages website or Supabase project storage.

## Before deployment

1. A parent/guardian must own and manage the Modal account and its billing settings. Modal currently requires a valid payment method to run GPU workloads. Set a strict workspace budget before deployment.
2. The Hugging Face account owner must have accepted the gated access terms for `stabilityai/stable-fast-3d`.
3. Create a Modal Secret named `dimora-backend` with these values:
   - `HF_TOKEN`: a read token from the Hugging Face account that has model access.
   - `SUPABASE_URL`: the existing project URL.
   - `SUPABASE_ANON_KEY`: the Supabase publishable/anon key.
   - `SUPABASE_SERVICE_ROLE_KEY`: the service-role secret for this project. Store it only in Modal Secrets; never put it in GitHub frontend code.
4. Install the Modal CLI in a trusted environment and authenticate the account owner:
   ```bash
   python -m pip install modal
   modal setup
   ```
5. From the repository root, deploy:
   ```bash
   modal deploy backend/modal_app.py
   ```
6. Copy the generated web URL. Test `GET <URL>/health`. Do not enable the frontend until the endpoint returns `{"ok":true,...}`.

## API

- `GET /health` — simple readiness check.
- `POST /generate` — multipart form with `image` (image file) and `event_id` (UUID returned by the existing credit-reservation function). Include `Authorization: Bearer <Supabase user access token>`.
- Successful response: binary GLB (`model/gltf-binary`).

The endpoint verifies the Supabase user and confirms that the supplied event belongs to that user and is still in `processing` status. The service-role key is used only inside the server to perform that check.

## Cost and limits

The app requests one A10 GPU and scales to zero after 120 seconds without requests. The model needs about 6 GB of VRAM for a single image according to the upstream project; the A10 has more headroom. Modal's included monthly compute credits are limited, and GPU use requires a valid payment method. This is not an unlimited free GPU service.

## Notes

- The model repository is gated. Deployment will fail until Hugging Face access is approved and `HF_TOKEN` is valid.
- First deployment/build may take a long time because CUDA extensions and Python dependencies are compiled.
- The backend is intentionally not deployed or connected to the live frontend by this commit. After a real deployment, add its public URL to the frontend configuration and test a complete generation before removing the old fallback.
