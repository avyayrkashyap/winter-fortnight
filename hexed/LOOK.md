# Hexed Hands

Baseline look comes from the reference stills: a ball of glowing threads hovering above the palm. It has a white-hot core, a coral body and a deep red halo, with sparkles around it. When the hands face each other, threads stream between them.

## Run
```bash
python3 -m http.server 8000
```
Open http://localhost:8000 in Chrome or Safari. The Claude app's preview pane blocks the camera.

## Pipeline
- `hands.js`: ml5 handPose → per-hand palm, fingertips, open, pinch, palm normal, and the gestures (palms facing, index fingers pointing at each other).
- `magic.js`: the particle ball (CPU). Particles orbit great circles around each ball's center and are drawn with trails, so they read as threads. Also: wisps, sparks, palm-to-palm bridge, fingertip arc, nova, hand embers and hand sparks. Draws only heat: red channel = ball, green channel = hand effects.
- `magic.frag`: each heat → its own edge/glow/core colors (ball: **Look**, hand: **Hand embers → handColor**), bloom, hot core per ball, nova ring, composited over the webcam.
- `controls.js`: every knob, with a tooltip on each. **The panel only shows on localhost or with `?dev` in the URL**; the published page runs on the defaults in this file. In dev, settings autosave in the browser, and **copy preset** / **paste preset** share settings as JSON.

## Gestures
| gesture | effect (knob) |
|---|---|
| hands idle | embers flicker on the fingers and the palm glows (**Hand embers**), sparks fly off (**Hand sparks**: source, direction, bursts, motion, shape, definition, life, physics) |
| pinch | a ball forms on the pinch point (`pinchRadius`, `pinchLift`); release can fire a nova (`novaTrigger`) |
| palms facing each other | a ball forms between the hands, threads stream palm to palm (`facingAction`, `mergeGrow`) |
| index fingers pointing at each other | spark lines connect the fingertips (`pointAction`, `arcStrands`, `arcJitter`) |
| fist → open quickly | a glow ball shoots the way your palm faces (along the fingers if it faces the camera), hits the frame edge and is absorbed; not while palms face each other (**Shoot** folder; `openAction` can fire a nova instead) |
| hand height / left-right | intensity, size, speed or hue (`heightTo`, `xTo`) |
| fingers wiggling near the ball | spins it faster (`stir`) |

**Palm direction calibration:** press `d` and show your palm to the camera. The palm disc should be filled and the arrow should point out of your palm. If not, turn on **Gestures → flipNormal**.

## Keys
`n` nova · `h` hide panel · `d` debug · `m` mouse mode. In mouse mode: `2` cycles one hand / two facing / two palms-up, `f` points the index fingers, hold `x` for a fist, click to pinch.
