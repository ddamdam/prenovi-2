import time
from pathlib import Path
import unreal as u

root = Path(u.Paths.convert_relative_path_to_full(u.Paths.project_dir()))
output_image = root.parent / 'audyt' / 'master120-unreal-112.png'
old_stamp = output_image.stat().st_mtime_ns if output_image.exists() else None
deadline = time.monotonic() + 600
u.SystemLibrary.execute_console_command(
    u.get_editor_subsystem(u.UnrealEditorSubsystem).get_editor_world(), "t.MaxFPS 12"
)
script = root / 'render.py'
exec(compile(script.read_text('utf-8'), str(script), 'exec'), globals())
u.EditorPythonScripting.set_keep_python_script_alive(True)

def check_render(dt):
    complete = output_image.exists() and output_image.stat().st_mtime_ns != old_stamp
    if complete or time.monotonic() > deadline:
        if not complete:
            u.log_error("MASTER 120 render timeout")
        u.unregister_slate_post_tick_callback(handle)
        u.EditorPythonScripting.set_keep_python_script_alive(False)

handle = u.register_slate_post_tick_callback(check_render)
