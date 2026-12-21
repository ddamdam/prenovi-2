"""Capture the saved Terrace level without modifying the level on disk."""
from pathlib import Path
import math
import os
import struct
import time
import unreal as u

root = Path(u.Paths.convert_relative_path_to_full(u.Paths.project_dir()))
no_deck=os.environ.get('PRENOVI_NO_DECK')=='1'
folder = root / 'Temp' / ('orbit-garden' if no_deck else 'orbit-v2')
folder.mkdir(exist_ok=True)
editor = u.get_editor_subsystem(u.UnrealEditorSubsystem)
level = u.get_editor_subsystem(u.LevelEditorSubsystem)
if 'Terrace' not in editor.get_editor_world().get_name():
    level.load_level('/Game/Terrace')
world = editor.get_editor_world()
actors = u.get_editor_subsystem(u.EditorActorSubsystem)
if no_deck:
    # Replace only the two batches that include the terrace in this transient scene.
    for key in ['Timber','diffuse']:
        obj=next(a for a in actors.get_all_level_actors() if a.get_actor_label()=='Master120 '+key)
        comp=obj.get_dynamic_mesh_component()
        material=comp.get_material(0)
        actors.destroy_actor(obj)
        comp=actors.spawn_actor_from_class(u.DynamicMeshActor,u.Vector()).get_dynamic_mesh_component()
        buf=u.GeometryScriptSimpleMeshBuffers()
        src=root/'Temp'/'no-deck'
        data=(src/(key+'.vertices')).read_bytes()
        def values(): return struct.iter_unpack('<11f',data)
        buf.vertices=[u.Vector(*v[:3]) for v in values()]
        buf.normals=[u.Vector(*v[3:6]) for v in values()]
        buf.uv0=[u.Vector2D(*v[6:8]) for v in values()]
        buf.vertex_colors=[u.LinearColor(*v[8:],1) for v in values()]
        buf.triangles=[u.IntVector(*t) for t in struct.iter_unpack('<3I',(src/(key+'.indices')).read_bytes())]
        comp.get_dynamic_mesh().append_buffers_to_mesh(buf)
        comp.set_material(0,material)
        comp.set_visible_in_ray_tracing(True)
cam = next(a for a in actors.get_all_level_actors() if a.get_actor_label() == 'Master120 Camera')
actors.select_nothing()
cc = cam.get_component_by_class(u.CameraComponent)
cc.set_aspect_ratio(1.6)
cc.set_field_of_view(62)
for cmd in ['t.MaxFPS 45', 'r.PathTracing.SamplesPerPixel 48','r.PathTracing.Denoiser 1',
            'r.PathTracing.MaxBounces 5','r.HighResScreenshotDelay 51','r.RayTracing.Enable 1',
            'ShowFlag.PathTracing 1','r.PathTracing.ProgressDisplay 0']:
    u.SystemLibrary.execute_console_command(world,cmd)
count = 120
def filename(i):
    return folder / ('view-%03d.png'%i)
order = sorted(range(count), key=lambda i:(i%15, i%30, i))
queue = [i for i in [120,*order] if not filename(i).exists()]
if no_deck:
    queue=[i for i in queue if i<78 or i>104]
    for cmd in ['r.PathTracing.SamplesPerPixel 26','r.HighResScreenshotDelay 29']:
        u.SystemLibrary.execute_console_command(world,cmd)
ready = time.monotonic() + 6
deadline = ready + 150
task = None
def stop():
    u.unregister_slate_post_tick_callback(handle)
    u.EditorPythonScripting.set_keep_python_script_alive(False)
def tick(dt):
    global ready,deadline,task
    now=time.monotonic()
    if now<ready: return
    if not queue: return stop()
    if now>deadline:
        u.log_error("Orbit timeout at frame %d"%queue[0])
        return stop()
    if task is not None:
        if filename(queue[0]).exists() and task.is_task_done():
            u.log('PRENOVI orbit saved %d'%queue[0])
            queue.pop(0)
            task=None
            ready=now+0.07
        return
    a = math.tau * queue[0]/count
    pos = u.Vector(2340*math.sin(a),2340*math.cos(a),420)
    rot = u.MathLibrary.find_look_at_rotation(pos,u.Vector(74,0,254))
    cam.set_actor_location_and_rotation(pos,rot,False,True)
    level.set_level_viewport_camera_info(pos,rot,level.get_active_viewport_config_key())
    task=u.AutomationLibrary.take_high_res_screenshot(1440,900,str(filename(queue[0])),camera=cam,delay=0.1)
    deadline=now+90

u.EditorPythonScripting.set_keep_python_script_alive(True)
handle=u.register_slate_post_tick_callback(tick)
