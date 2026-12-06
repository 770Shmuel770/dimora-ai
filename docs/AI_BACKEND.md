# DIMORA AI backend contract

The website is hosted as a static GitHub Pages app. It must call a separate backend for AI generation. Provider-specific code (TRELLIS first, another provider later) belongs on that backend, never in the browser.

## Frontend configuration

Set the public API base URL at build time:

`VITE_DIMORA_API_URL=https://your-api-host.example`

This URL is not a secret. Never put provider API keys, cloud credentials, or private tokens in a `VITE_*` variable or in this repository.

## Endpoints expected by the website

### Start a generation

`POST /api/v1/generations`

Content type: `multipart/form-data`

Fields:
- `prompt` — optional text description
- `images` — zero or more image files; at least one of prompt/images is required

Example successful response:
```json
{
  "id": "generation_123",
  "status": "queued"
}
```

### Check generation status

`GET /api/v1/generations/{id}`

Example while processing:
```json
{
  "id": "generation_123",
  "status": "processing"
}
```

Example when ready:
```json
{
  "id": "generation_123",
  "status": "completed",
  "modelUrl": "https://your-storage-host.example/models/model.glb"
}
```

Allowed statuses: `queued`, `processing`, `completed`, `failed`.

Failed responses may include an `error` string. The backend must validate uploads, enforce file-size/type limits, apply rate limits, and keep all provider credentials server-side.

## Provider adapter design

The backend should expose the API above regardless of which 3D engine is active. Implement TRELLIS as the first provider behind that interface. A future provider can replace it without changing the website's API or UI.

## Current status

The frontend API client is in `src/services/aiClient.js`. This is the connection layer only; no AI model is running and no backend URL is configured yet. Generation will not work until a backend is deployed and implements these endpoints.
