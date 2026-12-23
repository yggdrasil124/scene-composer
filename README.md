# Stillroom

A local only 3D scene composer. Vite, TypeScript, vanilla Three.js. No server, account, telemetry, or runtime network requests. Imported models, HDR files, and saved scenes remain on your device. The typefaces use local system fallbacks.

## Run

```sh
npm install
npm run dev
```

Open the localhost URL printed by Vite. `npm run build` creates a static production build. The dev server binds to `127.0.0.1` only.

## Use

Drop `.glb` or `.gltf` files into the viewport, or use the plus button. Drop an `.hdr` file in the viewport or add it in the Environment panel. Save/Open stores scene JSON; browsers may prompt to select local asset files again when opening a scene.

| Key | Action |
| --- | --- |
| D | Toggle 3D drawing mode |
| B | Freehand brush (while drawing) |
| E | Eraser (while drawing) |
| L | Straight line (while drawing) |
| I | Sample a stroke brush (while drawing) |
| Ctrl+S | Save scene JSON |
| Escape | Leave 3D drawing mode |
| W | Translate |
| E | Rotate |
| R | Scale |
| X | Toggle world/local gizmo space |
| Delete / Backspace | Remove selected object |
| Ctrl+Z | Undo |
| Ctrl+Shift+Z | Redo |
| Left click | Select object / draw with active tool |
| Middle drag | Orbit (Blender-style) |
| Shift + middle drag | Pan |
| Right drag | Pan |
| Wheel | Zoom |

Press **D** or click **DRAW** to sketch. Brush strokes create 3D curves on model surfaces or on the view-aligned 3D guide; switch to Eraser to remove strokes. Brush color, size, and opacity live in the 3D Sketch panel. Strokes are scene objects, undoable, saved in scene JSON, and included in glTF export. Press **Escape** or click DRAW again to return to object editing.

The workspace is canvas first, with a compact top toolbar. View-facing, XY, XZ, and YZ guide planes let you choose where a new 3D stroke lands; model mode still raycasts directly onto visible models. The animation panel assigns new strokes to the selected frame, supports scrubbing and playback, and records a WebM from the viewport. Brush engine presets include standard, ink, pencil, marker, and airbrush-style variants. **Brush** and **Eraser** open the brush controls, **Layers** opens the scene and sketch layer list, and **Color** jumps to the brush color. These panels float over the canvas and adapt for narrower screens.

The Export glTF button exports the scene. Render PNG captures the current view at 1× through 4× canvas resolution. The renderer caps the requested output at 8192 pixels per side to avoid oversized allocations.

## Files

- `src/state.ts` owns scene objects, lighting, transforms, and the small undo/redo command stack.
- `src/main.ts` wires the editor UI, file operations, and Three.js controls.
- `src/style.css` contains the compact, dark editor UI.

## Drawing workspace

Stillroom is a 3D sketching tool rather than a raster painting program. Sketches are real 3D tube geometry on imported surfaces or the view-aligned guide. The sketch panel includes freehand, line, rectangle, and ellipse strokes; live stroke preview; pressure-sensitive width when a pen pointer is available; size, spacing, flow, opacity and stabilization controls; selectable standard/ink/pencil/marker/airbrush-style behavior; frame-assigned strokes with playback and WebM viewport recording; guide snapping; filled shapes; mirror drawing; local brush presets; a stroke sampler; and normal, multiply, and additive (screen-like) sketch-layer compositing. The eraser removes a short section of a stroke; double-click Eraser to switch to Vacuum, which removes a whole stroke. A mirrored pair is one undoable action. Sketch layers can be renamed, hidden, locked, and adjusted for opacity. The horizontal and vertical viewport mirrors affect display and PNG/JPEG captures. PNG/JPEG are image renders; scene JSON and glTF are the editable 3D formats.

### Feature fit

| Requested area | Stillroom support | Fit |
| --- | --- | --- |
| Smooth viewport, orbit, pan, zoom | OrbitControls with damping; MMB orbit, Shift+MMB or RMB pan, wheel zoom | Blender-style mouse map |
| Canvas mirror | Horizontal and vertical viewport mirrors | Useful for drawing checks |
| Wrap-around tiling | Not implemented | Needs a UV texture canvas, which this scene editor does not have |
| Grid and snapping | 3D guide grid and guide-plane snapping | Snapping onto arbitrary model features needs geometry-aware guides |
| Brush engines | Standard, ink, pencil, marker and airbrush-style 3D strokes; partial eraser, vacuum, sampler, line and shapes | Not Krita’s complete raster engine library |
| Brush controls | Size, pen pressure, spacing, opacity, flow, stabilization, saved presets | Round 3D strokes; pressure tilt, angle and scatter need a surface-imprint brush |
| Tablet support | Pointer Events pressure; mouse fallback | Pen tilt and rotation are not consumed yet |
| Sketch layers | Rename, visibility, lock, opacity, normal/multiply/additive blend | Layers contain 3D strokes |
| Stroke animation | Frame assignment, timeline scrub, playback, WebM viewport recording | Frame-by-frame 3D stroke exposure; no onion skinning or transform keyframes |
| Selections and masks | Whole-stroke selection and transform gizmo | Pixel selections/masks and per-point editing remain future work |
| Vector tools | Editable 3D line and geometric curve strokes | SVG text/shapes are not included |
| Color | sRGB picker, recent colors, stroke sampler | No CMYK or high-bit-depth paint channels |
| Files | Scene JSON, glTF, PNG, JPEG | `.kra` is a paint-document format; PSD needs raster-layer interchange |
| Docking | Fixed compact side panels | No floating dock system |

Scene JSON stores sketch-layer settings, stroke point/pressure/frame data, and timeline length and frame rate. Brush presets are stored in this browser profile on this device. glTF exports the rendered 3D strokes with the scene.

## Design references

These are feature references, not code or asset sources: [Feather drawing on guides and models](https://support.feather.art/docs/brushes/drawanderase), [Feather shape drawing and brush sampling](https://support.feather.art/docs/assistance/drawshape), [Krita brush engines](https://docs.krita.org/en/reference_manual/brushes/brush_engines.html), [Procreate 3D painting and texture maps](https://help.procreate.com/procreate/handbook/actions/3d), and [Blender Grease Pencil materials](https://docs.blender.org/manual/en/latest/grease_pencil/materials/index.html). Stillroom keeps these interactions in a smaller 3D sketch workflow. It does not yet paint into UV textures like Procreate, or provide Krita’s 2D raster canvas and brush-engine system.

## Feature scope

This remains a lightweight local 3D sketcher, not a full Krita replacement. It does not implement Krita's complete collection of brush engines, raster pixel layers, full cel animation/onion skinning, PSD/KRA documents, masks, or the full vector and selection toolsets. Feather-inspired capabilities currently include view/model/guide drawing, planar guides, brush sampling, shape strokes, mirrored drawing, and per-layer sketch management; advanced Feather features such as guide bending/lofting and its full material/resource system are not present.
