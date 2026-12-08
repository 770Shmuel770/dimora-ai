# DIMORA AI provider requirements

The provider must support image-to-3D and return a downloadable mesh, preferably GLB.

## Candidate selected for first prototype: TripoSR

- Official repository: https://github.com/VAST-AI-Research/TripoSR
- The project states that its code and pretrained weights are released under the MIT license.
- The official inference script supports GLB export and background removal.
- The default single-image inference path is documented at about 6GB VRAM, so it should not run on the user's local computer.
- One image can only provide an estimated reconstruction; unseen sides are inferred.

## Hosting research: Hugging Face ZeroGPU

- The official TripoSR demo has a ZeroGPU migration in its history and uses the `spaces.GPU` decorator.
- Hugging Face documents ZeroGPU as shared, dynamically allocated GPU access.
- Current documented daily quota: 5 minutes for a free logged-in visitor and 2 minutes for an unauthenticated visitor. Queue priority and availability vary. The quota is associated with the visitor using the GPU, not a shared unlimited pool for DIMORA users.
- Free personal accounts in good standing can host up to 2 ZeroGPU Spaces; hosting also has account eligibility requirements.
- This may be useful for a proof of concept, but it is not a reliable unlimited production backend. A public DIMORA service would need a separate capacity plan and must not silently incur charges.

References:
- https://huggingface.co/docs/hub/main/spaces-zerogpu
- https://huggingface.co/spaces/stabilityai/TripoSR/blob/main/app.py
- https://github.com/VAST-AI-Research/TripoSR

## Required checks before adoption

- License permits the intended use.
- Model weights and inference code are actually available.
- No mandatory paid API or hidden credit requirement for the planned workflow.
- Hosting/GPU requirements are documented and affordable.
- Input image and generated output handling are understood.
- The service does not require publishing private user images.
- Output can be passed to Blender without proprietary tooling.

## Architecture

Keep provider-specific code behind one backend interface:

```text
POST /api/v1/generations
  -> validate image and prompt
  -> enqueue job
  -> provider adapter creates 3D asset
  -> store GLB temporarily
  -> optional Blender post-processing
  -> expose task status and result
```

The browser must never receive provider credentials. A public site must also have authentication, quotas, rate limits, upload limits, and abuse protection before it can trigger GPU work.

## Important distinction

Blender post-processing can improve shading, normals, and presentation of an existing mesh. It cannot reliably infer a complete 3D object from one 2D image by itself. That step requires a separate image-to-3D model.

## Current status

TripoSR is the selected first experiment, not yet a connected or verified production engine. The next milestone is a successful test generation and GLB export in a hosted environment. Only after that should we connect a backend to the DIMORA website.
