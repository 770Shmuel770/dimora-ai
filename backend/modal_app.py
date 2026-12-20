import io
import os
from uuid import UUID

import modal

APP_NAME = "dimora-stable-fast-3d"
MODEL_REPO = "https://github.com/Stability-AI/stable-fast-3d"

# Stable Fast 3D's CUDA extensions are compiled inside a CUDA development image.
image = (
    modal.Image.from_registry(
        "nvidia/cuda:12.1.1-cudnn8-devel-ubuntu22.04",
        add_python="3.11",
    )
    .apt_install(
        "git",
        "build-essential",
        "clang",
        "cmake",
        "ninja-build",
        "libgl1",
        "libglib2.0-0",
    )
    .run_commands(f"git clone --depth 1 {MODEL_REPO} /opt/stable-fast-3d")
    .pip_install(
        "torch==2.4.0",
        "torchvision==0.19.0",
        index_url="https://download.pytorch.org/whl/cu121",
    )
    .pip_install("setuptools==69.5.1", "wheel", "ninja")
    .run_commands(
        "cd /opt/stable-fast-3d && python -m pip install --no-build-isolation -r requirements.txt"
    )
    .pip_install(
        "fastapi==0.115.6",
        "python-multipart==0.0.20",
        "httpx==0.28.1",
    )
    .env({"HF_HOME": "/root/.cache/huggingface"})
)

app = modal.App(APP_NAME)
model_cache = modal.Volume.from_name("dimora-sf3d-cache", create_if_missing=True)
backend_secret = modal.Secret.from_name("dimora-backend")


@app.function(
    image=image,
    gpu="A10",
    memory=16384,
    timeout=900,
    startup_timeout=900,
    scaledown_window=120,
    max_containers=1,
    secrets=[backend_secret],
    volumes={"/root/.cache/huggingface": model_cache},
)
@modal.asgi_app()
def api():
    import httpx
    import numpy as np
    import rembg
    import torch
    from fastapi import FastAPI, File, Form, Header, HTTPException, UploadFile
    from fastapi.middleware.cors import CORSMiddleware
    from fastapi.responses import Response
    from PIL import Image

    from huggingface_hub import login, logout
    from sf3d.system import SF3D
    from sf3d.utils import remove_background, resize_foreground

    required = [
        "HF_TOKEN",
        "SUPABASE_URL",
        "SUPABASE_ANON_KEY",
        "SUPABASE_SERVICE_ROLE_KEY",
    ]
    missing = [key for key in required if not os.environ.get(key)]
    if missing:
        raise RuntimeError("Missing Modal secret values: " + ", ".join(missing))

    supabase_url = os.environ["SUPABASE_URL"].rstrip("/")
    anon_key = os.environ["SUPABASE_ANON_KEY"]
    service_key = os.environ["SUPABASE_SERVICE_ROLE_KEY"]

    # Authenticate only while downloading the gated weights; remove the cached
    # token immediately so it is not left on the persistent model-cache volume.
    login(token=os.environ["HF_TOKEN"], add_to_git_credential=False)
    try:
        model = SF3D.from_pretrained(
            "stabilityai/stable-fast-3d",
            config_name="config.yaml",
            weight_name="model.safetensors",
        )
    finally:
        logout()

    model.eval()
    model = model.to("cuda")
    rembg_session = rembg.new_session()
    model_cache.commit()

    web = FastAPI(title="DIMORA AI model API", version="0.1.0")
    web.add_middleware(
        CORSMiddleware,
        allow_origins=["https://770shmuel770.github.io"],
        allow_credentials=False,
        allow_methods=["POST", "OPTIONS"],
        allow_headers=["Authorization", "Content-Type"],
    )

    async def authenticate(authorization: str | None) -> str:
        if not authorization or not authorization.lower().startswith("bearer "):
            raise HTTPException(status_code=401, detail="יש להתחבר לחשבון DIMORA.")
        async with httpx.AsyncClient(timeout=15) as client:
            response = await client.get(
                f"{supabase_url}/auth/v1/user",
                headers={"apikey": anon_key, "Authorization": authorization},
            )
        if response.status_code != 200:
            raise HTTPException(status_code=401, detail="פג תוקף החיבור. התחבר מחדש.")
        try:
            return str(response.json()["id"])
        except (ValueError, KeyError, TypeError):
            raise HTTPException(status_code=401, detail="לא ניתן לאמת את החשבון.")

    async def verify_reservation(user_id: str, event_id: str) -> None:
        try:
            safe_event_id = str(UUID(event_id))
        except (ValueError, TypeError, AttributeError):
            raise HTTPException(status_code=400, detail="מזהה יצירה לא תקין.")

        async with httpx.AsyncClient(timeout=15) as client:
            response = await client.get(
                f"{supabase_url}/rest/v1/generation_events",
                params={
                    "id": f"eq.{safe_event_id}",
                    "user_id": f"eq.{user_id}",
                    "status": "eq.processing",
                    "select": "id",
                    "limit": "1",
                },
                headers={
                    "apikey": service_key,
                    "Authorization": f"Bearer {service_key}",
                },
            )
        if response.status_code != 200 or not response.json():
            raise HTTPException(
                status_code=403,
                detail="לא נמצאה הזמנת יצירה פעילה לחשבון. בדוק קרדיטים ונסה שוב.",
            )

    @web.get("/health")
    async def health():
        return {"ok": True, "model": "stabilityai/stable-fast-3d"}

    @web.post("/generate")
    async def generate(
        image: UploadFile = File(...),
        event_id: str = Form(...),
        authorization: str | None = Header(default=None),
    ):
        user_id = await authenticate(authorization)
        await verify_reservation(user_id, event_id)

        if not image.content_type or not image.content_type.startswith("image/"):
            raise HTTPException(status_code=415, detail="יש להעלות קובץ תמונה.")
        raw = await image.read()
        if not raw or len(raw) > 10 * 1024 * 1024:
            raise HTTPException(status_code=413, detail="התמונה ריקה או גדולה מ-10MB.")

        try:
            input_image = Image.open(io.BytesIO(raw)).convert("RGBA")
            input_image.load()
        except Exception:
            raise HTTPException(status_code=400, detail="קובץ התמונה אינו תקין.")

        try:
            processed = remove_background(input_image, rembg_session)
            processed = resize_foreground(processed, 0.85)
            with torch.no_grad():
                with torch.autocast(device_type="cuda", dtype=torch.bfloat16):
                    mesh, _ = model.run_image(
                        processed,
                        bake_resolution=1024,
                        remesh="none",
                        vertex_count=-1,
                    )
            if mesh is None or getattr(mesh, "is_empty", True):
                raise RuntimeError("SF3D returned no mesh.")
            glb_bytes = mesh.export(file_type="glb", include_normals=True)
            if not isinstance(glb_bytes, bytes) or not glb_bytes:
                raise RuntimeError("SF3D returned an empty GLB.")
        except HTTPException:
            raise
        except Exception as exc:
            # Keep private exception details in Modal logs; do not return secrets to clients.
            print(f"SF3D generation failed: {type(exc).__name__}: {exc}")
            raise HTTPException(
                status_code=503,
                detail="מנוע התלת־ממד לא הצליח ליצור מודל כרגע. אפשר לנסות שוב מאוחר יותר.",
            )

        return Response(
            content=glb_bytes,
            media_type="model/gltf-binary",
            headers={"Content-Disposition": 'attachment; filename="dimora-model.glb"'},
        )

    return web
