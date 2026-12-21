import unreal as u, struct, time
from pathlib import Path
root=Path(u.Paths.convert_relative_path_to_full(u.Paths.project_dir()))
level=u.get_editor_subsystem(u.LevelEditorSubsystem)
actors=u.get_editor_subsystem(u.EditorActorSubsystem)
editor=u.get_editor_subsystem(u.UnrealEditorSubsystem)
tools=u.AssetToolsHelpers.get_asset_tools()
assets=u.get_editor_subsystem(u.EditorAssetSubsystem)
V=u.Vector
M=u.MaterialEditingLibrary
MP=u.MaterialProperty
target='/Game/Master120'
def tex(path):
    name=path.stem.replace('-','_')
    if not assets.does_asset_exist(target+'/'+name):
        task=u.AssetImportTask()
        task.set_editor_properties(dict(automated=True,save=True,filename=str(path),destination_name=name,destination_path=target))
        tools.import_asset_tasks([task])
    return assets.load_asset(target+'/'+name)
def material(key):
    name="M_"+key
    if assets.does_asset_exist(target+'/'+name):
        mat=assets.load_asset(target+'/'+name)
        M.delete_all_material_expressions(mat)
    else:
        mat=tools.create_asset(name,target,u.Material,u.MaterialFactoryNew())
    mat.set_editor_property('two_sided',True)
    def create(kind,x,y):
        return M.create_material_expression(mat,kind,x,y)
    def constant(val,y):
        node=create(u.MaterialExpressionConstant,-320,y)
        node.set_editor_property('r',val)
        return node
    def prop(node,key):
        M.connect_material_property(node,'',key)
    def multiply(a,b):
        node=create(u.MaterialExpressionMultiply,-130,100)
        M.connect_material_expressions(a,'',node,'A')
        M.connect_material_expressions(b,'',node,'B')
        return node
    data=root.parent/'public'/'landscape'
    maps={'sky':root/'Temp'/'Meadow.png','grass':data/'grass_ground.jpg','Timber':data/'oak-120.jpg','plaster':data/'white_stucco_02_diff_1k.jpg'}
    base=create(u.MaterialExpressionVertexColor,-690,0)
    if key in maps:
        sample=create(u.MaterialExpressionTextureSample,-670,220)
        sample.set_editor_property('texture',tex(maps[key]))
        if key=='sky':
            mat.set_editor_property('shading_model',u.MaterialShadingModel.MSM_UNLIT)
            prop(multiply(sample,constant(1.0,170)),MP.MP_EMISSIVE_COLOR)
        else:
            amount={'Timber':5.0,'grass':1.05,'plaster':.92}[key]
            base=multiply(multiply(sample,constant(amount,210)),base)
    if key!='sky':
        prop(base,MP.MP_BASE_COLOR)
        prop(constant({'Metal':.39,'pane':.055,'Timber':.54}.get(key,.84),490),MP.MP_ROUGHNESS)
        if key=='Metal': prop(constant(.47,600),MP.MP_METALLIC)
        if key=='pane':
            mat.set_editor_property('blend_mode',u.BlendMode.BLEND_TRANSLUCENT)
            mat.set_editor_property('translucency_lighting_mode',u.TranslucencyLightingMode.TLM_SURFACE_PER_PIXEL_LIGHTING)
            prop(constant(.18,680), MP.MP_OPACITY)
            prop(constant(1.50,730), MP.MP_REFRACTION)
    M.recompile_material(mat)
    assets.save_loaded_asset(mat,False)
    return mat
def mesh(key):
    u.log('PRENOVI loading '+key)
    mat=material(key)
    a=actors.spawn_actor_from_class(u.DynamicMeshActor,V())
    a.set_actor_label('Master120 '+key)
    comp=a.get_dynamic_mesh_component()
    buf=u.GeometryScriptSimpleMeshBuffers()
    data=(root/'Temp'/(key+'.vertices')).read_bytes()
    def values(): return struct.iter_unpack('<11f',data)
    buf.vertices=[V(*v[:3]) for v in values()]
    buf.normals=[V(*v[3:6]) for v in values()]
    buf.uv0=[u.Vector2D(*v[6:8]) for v in values()]
    buf.vertex_colors=[u.LinearColor(*v[8:],1) for v in values()]
    buf.triangles=[u.IntVector(*t) for t in struct.iter_unpack('<3I',(root/'Temp'/(key+'.indices')).read_bytes())]
    comp.get_dynamic_mesh().append_buffers_to_mesh(buf)
    comp.set_material(0,mat)
    comp.set_visible_in_ray_tracing(True)
    if key=='sky': comp.set_cast_shadow(False)
def setup():
    if not assets.does_asset_exist('/Game/Terrace'):
        if not level.new_level('/Game/Terrace'): raise RuntimeError("Cannot create level")
    elif 'Terrace' not in editor.get_editor_world().get_name(): level.load_level('/Game/Terrace')
    world=editor.get_editor_world()
    for a in actors.get_all_level_actors():
        if a.get_actor_label().startswith('Master120 '): actors.destroy_actor(a)
    for key in ['sky','grass','plaster','Metal','Timber','pane','diffuse']: mesh(key)
    sun=actors.spawn_actor_from_class(u.DirectionalLight,V(600,0,1100),u.Rotator(roll=0,pitch=-30,yaw=-149))
    sun.set_actor_label("Master120 Sun")
    light=sun.get_component_by_class(u.DirectionalLightComponent)
    light.set_mobility(u.ComponentMobility.MOVABLE)
    light.set_intensity(4.0)
    light.set_light_color(u.LinearColor(1,.78,.55,1))
    light.set_editor_property('light_source_angle',1.4)
    sky=actors.spawn_actor_from_class(u.SkyLight,V(0,0,900))
    sky.set_actor_label("Master120 Sky")
    skylight=sky.get_component_by_class(u.SkyLightComponent)
    skylight.set_mobility(u.ComponentMobility.MOVABLE)
    skylight.set_editor_property('sky_distance_threshold',4200)
    skylight.set_intensity(1.1)
    skylight.recapture_sky()
    bulb=actors.spawn_actor_from_class(u.PointLight,V(600,-140,225))
    bulb.set_actor_label('Master120 Interior')
    glow=bulb.get_component_by_class(u.PointLightComponent)
    glow.set_mobility(u.ComponentMobility.MOVABLE)
    glow.set_light_color(u.LinearColor(1,.54,.24,1))
    glow.set_intensity(13)
    glow.set_editor_property('source_radius',28)
    pos=V(2090,-843,315)
    rot=u.MathLibrary.find_look_at_rotation(pos,V(365,87,209))
    cam=actors.spawn_actor_from_class(u.CameraActor,pos,rot)
    cam.set_actor_label('Master120 Camera')
    cc=cam.get_component_by_class(u.CameraComponent)
    cc.set_field_of_view(62)
    cc.set_aspect_ratio(1.6)
    actors.select_nothing()
    level.set_level_viewport_camera_info(pos,rot,level.get_active_viewport_config_key())
    level.save_current_level()
    return cam
def shoot(label, spp, width=1280):
    world=editor.get_editor_world()
    cam=next(a for a in actors.get_all_level_actors() if a.get_actor_label()=='Master120 Camera')
    for cmd in ['r.PathTracing.SamplesPerPixel '+str(spp),'r.PathTracing.Denoiser 1','r.PathTracing.MaxBounces 5','r.HighResScreenshotDelay '+str(spp+3),'r.RayTracing.Enable 1','ShowFlag.PathTracing 1','r.PathTracing.ProgressDisplay 0']:
        u.SystemLibrary.execute_console_command(world,cmd)
    return u.AutomationLibrary.take_high_res_screenshot(width,int(width/1.6),str(root.parent/'audyt'/(label+'.png')),camera=cam,delay=3)

cam=setup()
capture_at=time.time()+9
def capture(dt):
    if time.time()>capture_at:
        u.unregister_slate_post_tick_callback(delayed)
        global task
        task=shoot("master120-unreal-112",160,1920)
delayed=u.register_slate_post_tick_callback(capture)
