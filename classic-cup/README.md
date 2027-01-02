# Classic Cup

An old-school road race in the browser. Two laps of a European lake road, eight identical sixties coupes, and you start at the back. Open `index.html`, no build step.

Gas, brake and steer with the arrow keys or WASD, a gamepad, or touch. C changes camera, L shows the racing line (on by default on Easy), R restarts at once, P pauses, M mutes, N stops the music.

| File | What is in it |
| --- | --- |
| `track.js` | The road (`PTS`, with the name of each stretch), its width and grip, the racing line, the walls |
| `race.js` | How the car drives (`CAR`, `GEARS`), the rivals (`think`), contact, laps and splits |
| `paint.js` | Every texture, drawn in code |
| `cars.js` | The coupe and its eight colours |
| `scene.js` | Light, haze, sky, alps, lake and the road surface |
| `places.js` | Town, hotels, gallery, viaduct, trees, boats, people |
| `post.js` | Glow, film curve, colour grade, speed blur |
| `view.js` | Tyre marks, smoke, suspension, and the cameras |
| `sound.js` | Engine, effects and menu music, all synthesised |
| `main.js` | Input, race flow, dashboard, saving, the loop |

Rivals drive the same car with the same pedals. Difficulty only changes how much of the grip they dare to use (`CLASS` in `race.js`). Nobody is sped up or slowed down to keep the race close.

Uses [three.js](https://threejs.org) r160 (MIT) in `lib/` and the Archivo typeface (SIL Open Font License) in `fonts/`.
