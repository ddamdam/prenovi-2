"""Temporary path-traced scene. Never save changes to the existing Terrace level."""
from pathlib import Path
import math, struct, time, json
import unreal as u
root=Path(u.Paths.convert_relative_path_to_full(u.Paths.project_dir()))
src=root/'Temp'/'tour'
settings=json.loads((src/'job.json').read_text())
plan=settings.get('plan',False)
folder=src/settings['folder']
if plan: src=src/'plan'
scene=json.loads((src/'scene.json').read_text())
folder.mkdir(exist_ok=True)
editor=u.get_editor_subsystem(u.UnrealEditorSubsystem)
level=u.get_editor_subsystem(u.LevelEditorSubsystem)
actors=u.get_editor_subsystem(u.EditorActorSubsystem)
assets=u.get_editor_subsystem(u.EditorAssetSubsystem)
tools=u.AssetToolsHelpers.get_asset_tools()
world=editor.get_editor_world()
if 'Terrace' not in world.get_name(): raise RuntimeError('Expected Terrace')
V=u.Vector
M=u.MaterialEditingLibrary
P=u.MaterialProperty
for a in actors.get_all_level_actors():
    if a.get_actor_label()=='Master120 Camera': cam=a
    elif a.get_actor_label()=='Master120 sky': pass
    elif a.get_actor_label().startswith('Master120 '): actors.destroy_actor(a)
def material(key):
    name='M_Room'+key
    mat=tools.create_asset(name,'/Game/Tour120',u.Material,u.MaterialFactoryNew())
    mat.set_editor_property('two_sided',True)
    def create(kind): return M.create_material_expression(mat,kind,0,0)
    def prop(node,key): M.connect_material_property(node,'',key)
    def scalar(n):
        node=create(u.MaterialExpressionConstant);node.set_editor_property('r',n);return node
    def mul(a,b):
        node=create(u.MaterialExpressionMultiply)
        M.connect_material_expressions(a,'',node,'A')
        M.connect_material_expressions(b,'',node,'B')
        return node
    base=create(u.MaterialExpressionVertexColor)
    if key in ['Mural','Monitor','Linen','Travertine']:
        sample=create(u.MaterialExpressionTextureSample)
        sample.set_editor_property('texture',assets.load_asset('/Game/Master120/'+('white_stucco_02_diff_1k' if key in ['Linen','Travertine'] else 'Meadow')))
        if key=='Monitor':
            base=sample
            prop(mul(base,scalar(.72)),P.MP_EMISSIVE_COLOR)
        elif key=='Mural':
            gray=create(u.MaterialExpressionDotProduct)
            weights=create(u.MaterialExpressionConstant3Vector)
            weights.set_editor_property('constant',u.LinearColor(.2126,.7152,.0722,1.0))
            if not (M.connect_material_expressions(sample,'',gray,'A') and M.connect_material_expressions(weights,'',gray,'B')):
                raise RuntimeError('Missing mural luminance input')
            paper=create(u.MaterialExpressionAdd)
            M.connect_material_expressions(mul(gray,scalar(.42)),'',paper,'A')
            M.connect_material_expressions(scalar(.69),'',paper,'B')
            base=mul(base,paper)
        else:
            base=mul(base,mul(sample,scalar(1.35)))
    if key in ['Wood','Boards','Grass']:
        sample=create(u.MaterialExpressionTextureSample)
        tex=assets.load_asset('/Game/Master120/'+('grass_ground' if key=='Grass' else 'oak_120'))
        sample.set_editor_property('texture',tex)
        if key=='Grass':base=mul(base,sample)
        else:
            power=create(u.MaterialExpressionPower)
            M.connect_material_expressions(sample,'',power,'Base')
            M.connect_material_expressions(scalar(.25),'',power,'Exp')
            base=mul(base,mul(power,scalar(2.12)))
    if key=='Glow':
        prop(mul(base,scalar(2.1)),P.MP_EMISSIVE_COLOR)
    if key in ['Veil','Glass']:
        mat.set_editor_property('blend_mode',u.BlendMode.BLEND_TRANSLUCENT)
        mat.set_editor_property('translucency_lighting_mode',u.TranslucencyLightingMode.TLM_SURFACE_PER_PIXEL_LIGHTING)
        prop(scalar(.63 if key=='Veil' else .23),P.MP_OPACITY)
        if key=='Veil':prop(mul(base,scalar(.55)),P.MP_EMISSIVE_COLOR)
    prop(base,P.MP_BASE_COLOR)
    prop(scalar({'Wood':.42,'Boards':.23,'Stone':.21,'Metal':.26,'Glass':.08,'Mirror':.025,'Glaze':.14,'Travertine':.46}.get(key,.81)),P.MP_ROUGHNESS)
    if key=='Mirror': prop(scalar(1),P.MP_METALLIC)
    if key=='Metal': prop(scalar(.68),P.MP_METALLIC)
    M.recompile_material(mat)
    return mat
def mesh(key):
    u.log('TOUR baking '+key)
    mat=material(key)
    a=actors.spawn_actor_from_class(u.DynamicMeshActor,V())
    comp=a.get_dynamic_mesh_component()
    buf=u.GeometryScriptSimpleMeshBuffers()
    data=(src/(key+'.vertices')).read_bytes()
    def values(): return struct.iter_unpack('<11f',data)
    buf.vertices=[V(*v[:3]) for v in values()]
    buf.normals=[V(*v[3:6]) for v in values()]
    buf.uv0=[u.Vector2D(*v[6:8]) for v in values()]
    buf.vertex_colors=[u.LinearColor(*v[8:],1) for v in values()]
    buf.triangles=[u.IntVector(*t) for t in struct.iter_unpack('<3I',(src/(key+'.indices')).read_bytes())]
    comp.get_dynamic_mesh().append_buffers_to_mesh(buf)
    comp.set_material(0,mat)
    comp.set_visible_in_ray_tracing(True)
    if key=='Veil':comp.set_cast_shadow(False)
for key in scene['parts']:
    # Keep the meadow continuous all the way to the treeline.
    if key != 'Grass':mesh(key)
sun=actors.spawn_actor_from_class(u.DirectionalLight,V(600,0,1100),u.Rotator(roll=0,pitch=-28,yaw=153))
light=sun.get_component_by_class(u.DirectionalLightComponent)
light.set_mobility(u.ComponentMobility.MOVABLE)
light.set_intensity(1.65 if plan else 2.8)
light.set_light_color(u.LinearColor(1,.91,.8,1))
light.set_editor_property('light_source_angle',6)
sky=actors.spawn_actor_from_class(u.SkyLight,V(0,0,900))
skylight=sky.get_component_by_class(u.SkyLightComponent)
skylight.set_mobility(u.ComponentMobility.MOVABLE)
skylight.set_editor_property('sky_distance_threshold',4200)
skylight.set_intensity(.47 if plan else 1.93)
skylight.recapture_sky()
def point(x,z,h,intensity,r):
    a=actors.spawn_actor_from_class(u.PointLight,V((x-1162)/1.2126,(z-806)/1.2126,h))
    comp=a.get_component_by_class(u.PointLightComponent)
    comp.set_mobility(u.ComponentMobility.MOVABLE)
    comp.set_light_color(u.LinearColor(1,.93,.84,1))
    comp.set_intensity(intensity)
    comp.set_editor_property('source_radius',r)
    comp.set_editor_property('attenuation_radius',490)
for i,(x,y,z) in enumerate(scene['positions']):
    point(x*1.2126+1162,y*1.2126+806,249,[1.6,2.2,2.1,1.6,1.6,1.6,2.4,2.6,2.9,4,2.2,2.45][i],26)
point(1942,544,154,.5,11)
point(2057,1097,148,.63,7)
point(1700,586,341,2.1,42)
point(570,812,252,1.7,11)
for x in [453,808,1151]:
    point(x,352,166,2.4,47)
point(2058,605,168,2.2,62)
point(426,1256,156,2.5,53)
point(1060,1166,150,.52,16)
point(1190,1260,127,.53,19)
for z in [949,1241]:
    point(1621,z,117,.115,12)
    point(1621,z,165,.085,14)
cc=cam.get_component_by_class(u.CameraComponent)
cc.set_aspect_ratio(2040/1100 if plan else 1.0)
cc.set_field_of_view(math.degrees(2*math.atan(8.6/21.2)) if plan else 90)
actors.select_nothing()
spp=settings['spp']
# The camera moves between captures, but all materials are static during a
# capture. Avoid repeatedly resetting path tracing on streaming pool changes.
if settings.get('staticCapture'):
    for cmd in ['r.Streaming.FullyLoadUsedTextures 1','r.PathTracing.InvalidateOnMaterialParameterChange 0']:
        u.SystemLibrary.execute_console_command(world,cmd)
for cmd in ['r.EyeAdaptationQuality 0','r.Tonemapper.Quality 0','r.SceneColorFringeQuality 0','r.BloomQuality 0','t.MaxFPS 60','r.PathTracing.SamplesPerPixel '+str(spp),'r.PathTracing.Denoiser 1',
            'r.PathTracing.MaxBounces 5','r.PathTracing.TemporalDenoiser 0','r.PathTracing.SpatialDenoiser.Type 0',
            'r.PathTracing.TemporalDenoiser.Name NNEDenoiser','r.PathTracing.Denoiser.Name NNEDenoiser','r.HighResScreenshotDelay '+str(spp+3),'r.RayTracing.Enable 1',
            'ShowFlag.PathTracing 1','r.PathTracing.ProgressDisplay 0']:
    u.SystemLibrary.execute_console_command(world,cmd)
def filename(item): return folder/('%d-%d.png'%item)
queue=[(-1,0)]+[(r,f) for r in settings['rooms'] for f in settings['faces'] if not filename((r,f)).exists()]
ready=time.monotonic()+8
deadline=ready+150
task=None
def stop():
    u.unregister_slate_post_tick_callback(handle)
    u.EditorPythonScripting.set_keep_python_script_alive(False)
def tick(dt):
    global ready,deadline,task
    now=time.monotonic()
    if now<ready:return
    if not queue:return stop()
    if now>deadline:
        u.log_error("TOUR timeout")
        return stop()
    if task is not None:
        if filename(queue[0]).exists() and task.is_task_done():
            u.log('TOUR saved '+str(queue[0]))
            queue.pop(0)
            task=None
            ready=now+0.07
        return
    room,face=queue[0]
    pos=V(*scene['positions'][max(room,0)])
    yaw,pitch=[(0,0),(90,0),(180,0),(-90,0),(0,90),(0,-90)][face]
    if plan:
        pos=V(0,0,2400)
        yaw,pitch=-90,-90
    rot=u.Rotator(roll=0,pitch=pitch,yaw=yaw)
    cam.set_actor_location_and_rotation(pos,rot,False,True)
    level.set_level_viewport_camera_info(pos,rot,level.get_active_viewport_config_key())
    preset=settings.get('dayZone',settings) if room <= 1 else settings
    preset=settings.get('presets',{}).get(str(room),preset)
    size=preset['size']
    samples=preset['spp']
    u.SystemLibrary.execute_console_command(world,'r.PathTracing.SamplesPerPixel '+str(samples))
    # Allow for camera invalidation and denoising even when the GPU is busy.
    u.SystemLibrary.execute_console_command(world,'r.HighResScreenshotDelay '+str(samples+15))
    height=round(size*1100/2040) if plan else size
    task=u.AutomationLibrary.take_high_res_screenshot(size,height,str(filename(queue[0])),camera=cam,delay=0.1)
    deadline=now+settings.get('timeout',90)
u.EditorPythonScripting.set_keep_python_script_alive(True)
handle=u.register_slate_post_tick_callback(tick)
