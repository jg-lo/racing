# Pocket Laps

A snappy top-down arcade racer, spun off from Pocket Fives. So far it is one track, one car and the clock: three laps of Mill Farm, about 90 seconds when you drive it well. You can see the same race through four eras of game consoles.

## Play

Open `index.html` in a browser. There is nothing to install or build. It works with a keyboard, a gamepad or touch.

| Key | Action |
| --- | --- |
| A D or left, right | Steer |
| Space or down | Hold and steer to slide, hold on a straight to brake |
| 1 to 4 | Era: 1980 arcade, 1989 handheld, 1992 16-bit, 1997 32-bit |
| C | Camera: angled or top-down (16-bit and 32-bit) |
| R | Restart |
| Esc, M, N | Pause, sound, music |

The engine is always on. Hold a slide until the dust turns gold, then let go for a kick of speed.

Best times are saved in your own browser.

## Files

- `track.js`: the track, and the distance map everything reads
- `sim.js`: the driving, with every tuning constant at the top
- `art.js`: pixel art, props and the ground for the 16-bit era
- `old.js`: the 1980 and 1989 eras, in plain 2D
- `solid.js`: the angled camera and the 32-bit era, in WebGL
- `main.js`: input, camera, drawing and menus
- `sound.js`: sound effects, engine and menu tune
- `index.html`, `style.css`, `fonts/`, `eras/`: page, layout and menu pictures. The fonts are under the SIL Open Font License.
