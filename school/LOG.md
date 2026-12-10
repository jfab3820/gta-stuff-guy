# School log

Newest first. Each entry: who, the question, what we learned (with sources), and what changed.

## Dec 10, 2026 (Cade)

**3D lessons 1 and 2 (Blender).**
- **Setup:** Blender 5.3.1 installs as `pip install bpy` and renders headless.
- **Speed:** Cycles on CPU takes 3.5 s a frame at 540x960 with 16 samples and denoise, and about 25 s at full size. EEVEE needs software OpenGL here (`apt-get install libegl1 libgl1-mesa-dri libegl-mesa0`) and was slower than Cycles.
- **Host:** built in `stick/blender/host.py` from fused primitives (voxel remesh, then smooth, then subdivide).
  - Skin uses subsurface scattering, and the eyes are a shader (pupil, iris, white) on a glossy sphere.
  - The upper lids are a cap of a slightly bigger sphere. They add more personality than anything else so far.
- **Bugs found:**
  - Scaling a curve object flattens it toward the world origin, which moved the brows below the mouth. Never scale curve objects; set the bevel instead.
  - Tilting the lid with a negative X rotation moves it backward. Use a positive rotation.
- **Compare:** `3d/2026-12-10_compare.jpg`. The materials and lighting beat three.js already. The body, hands and hair still don't.

**Next 3D lesson:** 3 (hair, hands, clothes).

**Craft lesson:** this starts on the Dec 11 run (rotation item 1). Already known from Dec 9 research: the first 1 to 3 seconds decide; open on the most dramatic image; change the picture every 1.5 to 2 seconds ([OpusClip](https://www.opus.pro/blog/youtube-shorts-hook-formulas), [vidIQ](https://vidiq.com/blog/post/viral-video-hooks-youtube-shorts/)).
