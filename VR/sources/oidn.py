import sys, OpenEXR as ex, numpy as np, pyoidn
for src in sys.argv[1:]:
    f=ex.File(src,separate_channels=True)
    def layer(k,letters='RGB'):
        return np.stack([f.channels()['ViewLayer.'+k+'.'+c].pixels for c in letters],2).astype('f')
    result=pyoidn.denoise(layer('Combined'),albedo=layer('Denoising Albedo'),normal=layer('Denoising Normal','XYZ'),hdr=True)
    ex.File({},{'RGB':np.ascontiguousarray(result)}).write(src[:-4]+'.rgb.exr')
