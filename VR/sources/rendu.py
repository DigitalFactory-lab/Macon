"""Rendu Cycles des panoramas à 360° et des vues de détail."""
import bpy as b, sys, os, math
s=b.context.scene
s.render.image_settings.file_format='OPEN_EXR_MULTILAYER'
s.render.image_settings.color_mode='RGBA'
s.render.image_settings.color_depth='16'
s.render.image_settings.exr_codec='ZIP'
s.view_layers[0].cycles.denoising_store_passes=True
s.render.resolution_percentage=100
s.cycles.samples=16
name=sys.argv[-1]
pano={'jardin':((10.75,13.14,1.535),2.42),'seuil':((9.99,6.53,1.65),.534),'rue':((7.8,-14.36,1.56),.04)}
if name in pano:
    s.timeline_markers.clear()
    s.render.resolution_x=4096;s.render.resolution_y=2048;s.cycles.samples=12
    s.camera.data.type='PANO';s.camera.data.panorama_type='EQUIRECTANGULAR'
    s.camera.location,heading=pano[name];s.camera.rotation_euler=(math.pi/2,0,heading)
else:
    cam={'baie':10,'cuve':20,'interieur':30,'joints':50,'portail':80}
    s.frame_set(cam[name]);s.camera=next(m.camera for m in s.timeline_markers if m.frame==cam[name])
    if name=='interieur':s.render.resolution_percentage=90
s.render.filepath=os.path.abspath('work/'+name+'.exr')
b.ops.render.render(write_still=True)
