# DIMORA AI 3D Engine

This folder is the independent engine subsystem for DIMORA AI. It is kept separate from the React website so it can later be moved into its own repository or deployed as a backend service.

## Target pipeline

1. Accept a reference image and optional text instructions.
2. Send the request to a replaceable image-to-3D provider adapter.
3. Receive a generated GLB model.
4. Send the GLB to the user's local Blender bridge for safe post-processing.
5. Return a preview and downloadable model.

## Current status

This is the **foundation**, not a working image-to-3D generator yet.

- The existing computer (Intel UHD 630, about 8 GB RAM) is not suitable for running a large image-to-3D AI model locally.
- GitHub Pages only hosts the website; it cannot run Python services or keep private API keys.
- The generation provider is intentionally not selected or enabled yet. A truly free option must be verified for ongoing use, not just a temporary demo.
- Do not put provider keys, bridge tokens, or passwords in this repository.

## Components

- `blender_worker.py`: safe post-processing for a GLB that has already been generated. It does not create a model from an image.
- `PROVIDER_PLAN.md`: requirements for choosing and connecting a free/open-source generator.

## Next milestones

1. Verify an image-to-3D model that is genuinely free to run and compatible with a cloud GPU or a suitable remote service.
2. Implement a private backend and job queue. Do not expose a user's PC or Blender port to the public internet.
3. Connect the backend to the local Blender bridge using an authenticated, outbound-only agent.
4. Connect the website's creation center to the backend.
5. Add limits, file validation, task status, and cleanup before allowing other users to submit jobs.
