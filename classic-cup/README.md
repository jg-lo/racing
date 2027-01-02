# Classic Cup

Old-school circuit racing. Three laps of one hilly circuit, eight identical cars, and you start at the back. A race takes a little over two minutes.

Open `index.html` in a browser. There is nothing to install or build.

| Key | Action |
| --- | --- |
| Up or W | Gas |
| Down, S or Space | Brake, then reverse |
| Left, right or A, D | Steer |
| C | Camera: behind the car or on the bonnet |
| R | Restart |
| Esc, M, N | Pause, sound, music |

Gamepad and touch work too. Your best lap and wins are saved in your own browser.

Every car runs on the same numbers. Rivals work the same pedals and wheel as you, and differ only in how much of the tyres' grip they dare to use. They never speed up or slow down because of where you are. Sitting behind another car on a straight gives anyone a small tow.

## Files

- `track.js`: the circuit as a list of points, the racing line and the barriers
- `race.js`: driving, rivals, contact and laps, with the tuning numbers at the top. No drawing
- `paint.js`, `cars.js`, `scene.js`: textures, cars and the world, all made in code
- `sound.js`: synthesised engine, effects and menu tune
- `main.js`: input, menus, dashboard, saving and the loop
- `lib/`: three.js r160 (MIT licence). `fonts/`: Racing Sans One (SIL Open Font License)
