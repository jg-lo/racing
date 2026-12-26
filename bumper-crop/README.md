# Bumper Crop

A pixel art knockout race, spun off from Pocket Fives. Eight cars on a tiny farm track that fits on one screen. The last car over the line each lap is out, so a race is seven laps and about 90 seconds.

Open `index.html` in a browser. There is nothing to install or build.

| Key | Action |
| --- | --- |
| A D or left, right | Steer |
| Space | Boost |
| R | Restart |
| Esc, M, N | Pause, sound, music |

The car drives itself forward. The menu can switch steering to "point the way", where you hold the direction you want to go. Gamepad and touch work too. Progress is saved in your own browser.

## How it plays

- Steer hard and the tail lets go. Sliding earns boosts, up to three.
- A boost gets you past, or hits twice as hard. Bump someone onto the grass and they lose speed.
- Right behind another car you get a small tow.
- Win to reach the next of eight races. Win by a mile and you skip one.

Every car is identical and follows the same rules. Rivals see where cars are, never which keys you press, and never speed up because you're winning. In later races they drive more neatly, and you start further back.

## Files

- `race.js`: track, driving, bumps, rivals and the knockout, with the tuning numbers at the top. No drawing
- `art.js`: every sprite, drawn in code
- `draw.js`: the field, camera, particles and each frame
- `sound.js`: synthesised effects, engine and menu tune
- `main.js`: input, menus, saving and the loop
