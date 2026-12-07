bl_info = {
    "name": "DIMORA Bridge",
    "author": "DIMORA AI",
    "version": (0, 1, 0),
    "blender": (3, 6, 0),
    "location": "View3D > Sidebar > DIMORA",
    "description": "A local, restricted connection between DIMORA AI and Blender",
    "category": "3D View",
}

import bpy
import json
import queue
import secrets
import threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

HOST = "127.0.0.1"
PORT = 8765
BLENDER_VERSION = bpy.app.version_string
ALLOWED_ORIGINS = {
    "https://770shmuel770.github.io",
    "http://localhost:5173",
}
_requests = queue.Queue()
_server = None
_server_thread = None
_token = secrets.token_urlsafe(24)
_addon_state = {"running": False}


def _process_requests():
    try:
        while True:
            item = _requests.get_nowait()
            try:
                action = item.get("action")
                if action == "add_object":
                    kind = item.get("kind")
                    if kind == "cube":
                        bpy.ops.mesh.primitive_cube_add()
                    elif kind == "sphere":
                        bpy.ops.mesh.primitive_uv_sphere_add()
                    else:
                        item["result"] = {"ok": False, "error": "Unsupported object type"}
                        item["event"].set()
                        continue
                    obj = bpy.context.object
                    item["result"] = {"ok": True, "name": obj.name, "type": kind}
                else:
                    item["result"] = {"ok": False, "error": "Unsupported command"}
            except Exception as exc:
                item["result"] = {"ok": False, "error": str(exc)}
            finally:
                item["event"].set()
    except queue.Empty:
        pass
    return 0.1 if _addon_state["running"] else None


class _Handler(BaseHTTPRequestHandler):
    server_version = "DIMORA-Bridge/0.1"

    def log_message(self, *_args):
        pass

    def _origin(self):
        origin = self.headers.get("Origin", "")
        return origin if origin in ALLOWED_ORIGINS else None

    def _send(self, status, payload, origin=None):
        body = json.dumps(payload).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        if origin:
            self.send_header("Access-Control-Allow-Origin", origin)
            self.send_header("Vary", "Origin")
            self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
            self.send_header("Access-Control-Allow-Headers", "Content-Type, Authorization")
            self.send_header("Access-Control-Allow-Private-Network", "true")
        self.end_headers()
        self.wfile.write(body)

    def do_OPTIONS(self):
        origin = self._origin()
        if not origin:
            self._send(403, {"ok": False, "error": "Origin not allowed"})
            return
        self._send(204, {}, origin)

    def do_GET(self):
        origin = self._origin()
        if self.path != "/health":
            self._send(404, {"ok": False, "error": "Not found"}, origin)
            return
        if self.headers.get("Origin") and not origin:
            self._send(403, {"ok": False, "error": "Origin not allowed"})
            return
        self._send(200, {
            "ok": True,
            "service": "DIMORA Bridge",
            "blender": BLENDER_VERSION,
            "message": "Blender is connected locally",
        }, origin)

    def do_POST(self):
        origin = self._origin()
        if not origin:
            self._send(403, {"ok": False, "error": "Origin not allowed"})
            return
        if self.path != "/v1/objects":
            self._send(404, {"ok": False, "error": "Not found"}, origin)
            return
        if self.headers.get("Authorization") != "Bearer " + _token:
            self._send(401, {"ok": False, "error": "Invalid local bridge token"}, origin)
            return
        try:
            length = int(self.headers.get("Content-Length", "0"))
            if length < 1 or length > 2048:
                raise ValueError("Invalid request size")
            data = json.loads(self.rfile.read(length).decode("utf-8"))
            kind = data.get("type")
            if kind not in {"cube", "sphere"}:
                raise ValueError("Only cube and sphere are currently supported")
            event = threading.Event()
            task = {"action": "add_object", "kind": kind, "event": event}
            _requests.put(task)
            if not event.wait(10):
                self._send(504, {"ok": False, "error": "Blender did not respond in time"}, origin)
                return
            result = task.get("result", {"ok": False, "error": "No result"})
            self._send(200 if result.get("ok") else 400, result, origin)
        except Exception as exc:
            self._send(400, {"ok": False, "error": str(exc)}, origin)


class DIMORA_OT_bridge_start(bpy.types.Operator):
    bl_idname = "dimora.bridge_start"
    bl_label = "הפעל חיבור מקומי"

    def execute(self, context):
        global _server, _server_thread
        if _server:
            self.report({"INFO"}, "DIMORA Bridge כבר פועל")
            return {"FINISHED"}
        try:
            _server = ThreadingHTTPServer((HOST, PORT), _Handler)
            _server.daemon_threads = True
            _server_thread = threading.Thread(target=_server.serve_forever, daemon=True)
            _server_thread.start()
            _addon_state["running"] = True
            bpy.app.timers.register(_process_requests, first_interval=0.1)
            self.report({"INFO"}, "DIMORA Bridge פועל בכתובת המקומית")
        except OSError as exc:
            _server = None
            self.report({"ERROR"}, "לא ניתן להפעיל את החיבור: " + str(exc))
            return {"CANCELLED"}
        return {"FINISHED"}


class DIMORA_OT_bridge_copy_token(bpy.types.Operator):
    bl_idname = "dimora.bridge_copy_token"
    bl_label = "העתק מפתח"

    def execute(self, context):
        context.window_manager.clipboard = _token
        self.report({"INFO"}, "המפתח הועתק ללוח")
        return {"FINISHED"}


class DIMORA_OT_bridge_stop(bpy.types.Operator):
    bl_idname = "dimora.bridge_stop"
    bl_label = "עצור חיבור מקומי"

    def execute(self, context):
        global _server, _server_thread
        if _server:
            _server.shutdown()
            _server.server_close()
            _server = None
            _server_thread = None
        _addon_state["running"] = False
        self.report({"INFO"}, "DIMORA Bridge נעצר")
        return {"FINISHED"}


class DIMORA_PT_bridge_panel(bpy.types.Panel):
    bl_label = "DIMORA AI"
    bl_idname = "DIMORA_PT_bridge_panel"
    bl_space_type = "VIEW_3D"
    bl_region_type = "UI"
    bl_category = "DIMORA"

    def draw(self, context):
        layout = self.layout
        layout.label(text="חיבור מקומי לאתר DIMORA AI")
        layout.label(text="כתובת: http://127.0.0.1:8765")
        layout.label(text="בדיקת חיבור: /health")
        layout.separator()
        if _server:
            layout.label(text="מצב: פועל", icon="CHECKMARK")
            layout.operator("dimora.bridge_stop", icon="PAUSE")
        else:
            layout.label(text="מצב: כבוי", icon="RADIOBUT_OFF")
            layout.operator("dimora.bridge_start", icon="PLAY")
        layout.separator()
        layout.label(text="מפתח מקומי (לשמירה פרטית):")
        layout.operator("dimora.bridge_copy_token", icon="COPYDOWN")
        layout.label(text="אין לשתף את המפתח או לפרסם אותו.")


_classes = (
    DIMORA_OT_bridge_start,
    DIMORA_OT_bridge_stop,
    DIMORA_OT_bridge_copy_token,
    DIMORA_PT_bridge_panel,
)


def register():
    for cls in _classes:
        bpy.utils.register_class(cls)


def unregister():
    global _server
    if _server:
        _server.shutdown()
        _server.server_close()
        _server = None
    _addon_state["running"] = False
    for cls in reversed(_classes):
        bpy.utils.unregister_class(cls)


if __name__ == "__main__":
    register()
