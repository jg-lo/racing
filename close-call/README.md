# Close Call

An arcade road race seen from low behind the car. One road, about 90 seconds, from a village fete to a floodlit city, through traffic going both ways. You start last of twelve. The top three go through to the next of eight races.

Open `index.html` in a browser. There is nothing to install or build.

| Key | Action |
| --- | --- |
| A D or left, right | Steer |
| Space | Hold to boost |
| S or down | Brake, if you ever want it |
| R | Restart |
| Esc, M, N | Pause, sound, music |

Gamepad and touch work too. Progress is saved in your own browser.

## How it plays

- Shave past traffic and your boost fills. Keep a run going and each one is worth more.
- The wrong side of the road fills it by itself, and the cars there come at you much faster.
- Boosting throws you wide in bends, and pushes harder when you lean on a rival. Shove one into traffic for a big refill.
- A crash costs about two seconds.

Every car is identical and follows the same rules, and the traffic is laid out before the start. Rivals see what you would see from their seat. They never know your keys or your place, and never speed up because you're winning. In later races they are braver and there is more traffic.

## Files

- `road.js`: the road as a list of bends and hills
- `race.js`: driving, traffic, near misses, crashes and rivals, with the tuning numbers at the top. No drawing
- `gl.js`: a small WebGL2 renderer and the mesh builder
- `models.js`, `world.js`: cars and scenery, built in code
- `draw.js`: camera, particles and each frame
- `sound.js`: synthesised effects, engine and menu tune
- `main.js`: input, menus, saving and the loop
