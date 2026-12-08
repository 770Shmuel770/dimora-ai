# DIMORA AI provider requirements

The provider must support image-to-3D and return a downloadable mesh, preferably GLB.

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

The browser must never receive provider credentials. A public site must also have authentication, quotas, rate limits, upload limits, and abuse protection before it can trigger expensive GPU work.

## Important distinction

Blender post-processing can improve shading, normals, and presentation of an existing mesh. It cannot reliably infer a complete 3D object from one 2D image by itself. That step requires a separate image-to-3D model.
