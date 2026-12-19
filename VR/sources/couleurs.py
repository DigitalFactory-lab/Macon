import bpy as b, sys, os
s=b.context.scene
s.view_settings.look='AgX - Medium High Contrast'
s.render.image_settings.file_format='PNG'
s.render.image_settings.color_mode='RGB'
for path in sys.argv[sys.argv.index('--')+1:]:
    p=os.path.abspath(path[:-4])
    im=b.data.images.load(p+'.rgb.exr')
    im.save_render(p+'.png',scene=s)
