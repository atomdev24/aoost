# roughness + normal maps from the de-lit colour textures (numpy, uint8 out)
import sys, numpy as np
from PIL import Image, ImageFilter
def rough_plant(col, out):
    a = np.asarray(Image.open(col).convert('RGB').resize((2048, 2048)), dtype=np.float32) / 255
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    leaf = np.clip((g - b) * 4 - 0.2, 0, 1) * np.clip((g - r * 0.85) * 6 + 0.5, 0, 1)   # yellow-green = leaf
    rough = 0.74 - 0.36 * leaf
    m = np.zeros(a.shape, np.uint8); m[..., 1] = (rough * 255).astype(np.uint8); m[..., 0] = 255
    Image.fromarray(m).save(out)
def rough_pot(col, out):
    a = np.asarray(Image.open(col).convert('L'), dtype=np.float32) / 255
    paper = np.clip((a - 0.45) * 4, 0, 1)
    rough = 0.5 + 0.4 * paper
    im = Image.fromarray((rough * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1))
    rgb = Image.merge('RGB', (Image.new('L', im.size, 255), im, Image.new('L', im.size, 0))); rgb.save(out)
def normal_from(col, out, strength=2.0):
    L = np.asarray(Image.open(col).convert('L').resize((2048, 2048)), dtype=np.float32) / 255
    lo = np.asarray(Image.fromarray((L*255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(6)), dtype=np.float32) / 255
    h = L - lo                                # fine detail only
    dx = np.roll(h, -1, 1) - np.roll(h, 1, 1); dy = np.roll(h, -1, 0) - np.roll(h, 1, 0)
    n = np.dstack([-dx * strength, dy * strength, np.ones_like(h)]); n /= np.linalg.norm(n, axis=2, keepdims=True)
    Image.fromarray(((n * 0.5 + 0.5) * 255).astype(np.uint8)).save(out)
kind, col, out = sys.argv[1:4]
{'plant': rough_plant, 'pot': rough_pot, 'normal': normal_from}[kind](col, out)
