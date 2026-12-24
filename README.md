# Rosso · Ice Pass

**[Play Rosso · Ice Pass](https://andreysuperiorgit.github.io/rosso-ice-pass/)**

Drive a snowy mountain pass from the cockpit or switch to the chase camera with **C**. Pick Drift to link slides through the bends, or Rally to race the clock.

## Play

Use a browser with WebGL 2. You can also download the project and open `index.html` locally. On your first visit, open [@andreysuperior on X](https://x.com/andreysuperior), follow the account, then return to the game and select **Confirm follow**. The game saves your confirmation in this browser.

For your first drift, get up to about 60 km/h, steer into the bend and tap **Space**. Release the handbrake as the rear swings out. Steer into the slide and use short bursts of throttle to hold it.

| Key | Action |
| --- | --- |
| 1 / 2 / D | Choose Drift, Rally or a demo from the menu |
| ↑ / ↓ | Accelerate or brake |
| ← / → | Steer |
| Space | Handbrake |
| G | Switch between automatic and manual gears |
| Q / E | Shift down or up |
| C | Switch between the cockpit and chase camera |
| V | Watch the last 60 seconds of your run |
| M | Mute or unmute |
| Esc | Pause or resume |
| Backspace | Restart the run |
| R | Return to the menu |

## Watch a run

Press **V** once you have driven for a second, or choose **Watch replay** in the pause menu. Switch between Trackside, Chase and Cockpit with **C**. Use **Space** to pause, the arrow keys to skip two seconds, or drag the timeline. Click the speed button for half or quarter speed.

Press **Esc** to leave the replay, then **Resume** to keep driving. The replay stays in memory until you start a new run or leave the page.

## Build

Run `python3 build.py` after editing the source. It packs the scripts, textures and audio into `index.html`. The build uses only the Python standard library.

The handling and gearbox are in `drive.js`. The camera and track are in `world.js`, the car and interior in `car.js` and `cockpit.js`, and the engine mix in `audio.js`.

## Credits

The exhaust samples come from a Delta HF Integrale recording by Lancia Thema Semiz. See [audio credits and edits](AUDIO-CREDITS.txt) and the [Three.js license](THREE-LICENSE.txt).
