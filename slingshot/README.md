# Slingshot

A pixel art pack racing game, spun off from Pocket Fives. Twelve cars, one country lane, about 90 seconds, and you start last.

Open `index.html` in a browser. There is nothing to install or build.

| Key | Action |
| --- | --- |
| A D or left, right | Change lane |
| Space or up | Fire the slingshot |
| R | Restart |
| Esc, M, N | Pause, sound, music |

Gamepad and touch work too. Progress is saved in your own browser.

## How it plays

- Behind another car you get a tow. It pulls you along and fills your slingshot.
- Pull out into a gap and fire. A full slingshot is worth far more than two halves.
- Fire in a bend and you run wide. The inside of a bend is shorter.
- The leader has no tow, so leading is hard for everyone.

Rivals follow the same rules as you and see only cars, never your keys. They never speed up because you're winning.

## Files

- `race.js`: the race and the rivals, with every tuning number at the top. No drawing
- `art.js`: every sprite, drawn in code
- `draw.js`: scenery, ground, camera and each frame
- `sound.js`: synthesised effects, engine and menu tune
- `main.js`: input, menus, saving and the loop
