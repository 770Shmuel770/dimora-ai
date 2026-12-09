import os
import subprocess
import sys
import tempfile
from pathlib import Path

import gradio as gr
import numpy as np
import rembg
import spaces
import torch
from PIL import Image

# Keep the upstream TripoSR source separate from this small deployment wrapper.
SOURCE_DIR = Path("/home/user/app/TripoSR")
if not (SOURCE_DIR / "tsr" / "system.py").exists():
    subprocess.run(
        ["git", "clone", "--depth", "1", "https://github.com/VAST-AI-Research/TripoSR.git", str(SOURCE_DIR)],
        check=True,
    )
sys.path.insert(0, str(SOURCE_DIR))

# The public demo currently fails while building torchmcubes because its
# scikit-build-core is too old. Upgrade it before installing torchmcubes.
subprocess.run(
    [sys.executable, "-m", "pip", "install", "--upgrade", "scikit-build-core>=1.0"],
    check=True,
)
subprocess.run(
    [
        sys.executable,
        "-m",
        "pip",
        "install",
        "--no-build-isolation",
        "git+https://github.com/tatsy/torchmcubes.git",
    ],
    env={**os.environ, "TORCH_CUDA_ARCH_LIST": "12.0+PTX"},
    check=True,
)

from tsr.system import TSR
from tsr.utils import remove_background, resize_foreground, to_gradio_3d_orientation

DEVICE = "cuda:0" if torch.cuda.is_available() else "cpu"
MODEL = TSR.from_pretrained(
    "stabilityai/TripoSR",
    config_name="config.yaml",
    weight_name="model.ckpt",
)
MODEL.renderer.set_chunk_size(8192)
MODEL.to(DEVICE)
REMBG_SESSION = rembg.new_session()


def preprocess(image, remove_bg, foreground_ratio):
    if image is None:
        raise gr.Error("צריך להעלות תמונה לפני יצירת המודל.")

    def fill_transparency(rgba):
        arr = np.asarray(rgba).astype(np.float32) / 255.0
        rgb = arr[:, :, :3] * arr[:, :, 3:4] + (1.0 - arr[:, :, 3:4]) * 0.5
        return Image.fromarray((rgb * 255.0).astype(np.uint8))

    if remove_bg:
        rgba = remove_background(image.convert("RGB"), REMBG_SESSION)
        rgba = resize_foreground(rgba, foreground_ratio)
        return fill_transparency(rgba)

    if image.mode == "RGBA":
        return fill_transparency(image)
    return image.convert("RGB")


@spaces.GPU(duration=120)
def generate(image, resolution):
    if image is None:
        raise gr.Error("לא נמצאה תמונה לעיבוד.")
    scene_codes = MODEL(image, device=DEVICE)
    mesh = MODEL.extract_mesh(scene_codes, resolution=int(resolution))[0]
    mesh = to_gradio_3d_orientation(mesh)

    glb_file = tempfile.NamedTemporaryFile(suffix=".glb", delete=False)
    mesh.export(glb_file.name)
    obj_file = tempfile.NamedTemporaryFile(suffix=".obj", delete=False)
    mesh.export(obj_file.name)
    return obj_file.name, glb_file.name


def run_generation(image, remove_bg, foreground_ratio, resolution):
    processed = preprocess(image, remove_bg, foreground_ratio)
    obj_path, glb_path = generate(processed, resolution)
    return processed, obj_path, glb_path


with gr.Blocks(title="DIMORA AI — יצירת מודל תלת־ממדי") as demo:
    gr.Markdown(
        """
        # DIMORA AI
        ### יצירת מודל תלת־ממדי מתמונה

        מעלים תמונה של חפץ אחד, והמנוע מנסה לשחזר ממנו מודל תלת־ממדי.
        """
    )
    with gr.Row():
        with gr.Column():
            input_image = gr.Image(label="תמונה להמרה", sources=["upload"], type="pil")
            remove_bg = gr.Checkbox(label="הסרת רקע אוטומטית", value=True)
            foreground_ratio = gr.Slider(
                label="גודל האובייקט בתמונה", minimum=0.5, maximum=1.0,
                value=0.85, step=0.05
            )
            resolution = gr.Slider(
                label="רמת פירוט", minimum=64, maximum=256,
                value=128, step=32
            )
            generate_button = gr.Button("צור מודל תלת־ממדי", variant="primary")
        with gr.Column():
            processed_image = gr.Image(label="תמונה לאחר עיבוד", interactive=False)
            with gr.Tab("GLB — מומלץ"):
                output_glb = gr.Model3D(label="המודל שנוצר", interactive=False)
            with gr.Tab("OBJ"):
                output_obj = gr.Model3D(label="ייצוא OBJ", interactive=False)

    generate_button.click(
        fn=run_generation,
        inputs=[input_image, remove_bg, foreground_ratio, resolution],
        outputs=[processed_image, output_obj, output_glb],
    )
    gr.Markdown(
        "הערה: התוצאה היא שחזור משוער מתמונה אחת. ייתכן שהחלקים שאינם נראים בתמונה יהיו שונים מהחפץ המקורי."
    )

demo.queue(max_size=3).launch()
