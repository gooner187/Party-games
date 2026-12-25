# Party games: Lip Reading, What Am I? and Name That Country!

## Start it
1. If you downloaded a zip, unzip it first: on Windows, right-click it and choose Extract All. The games won't work from inside the zip.
2. Open the unzipped folder and double-click `index.html`. Chrome or Edge works best.
3. Pick a game.

It needs no internet, login or installation. Keep the whole folder together.

## Keep it for offline use
Leave the unzipped folder on the laptop (or copy it to a USB stick) and always open `index.html` from there. All pictures, flags and fonts are inside it. Try it once with the Wi-Fi off before the party.

If you play from the website instead, you need internet to open it. Once the Name That Country! menu says all 195 flags are loaded, that game carries on even if the connection drops, as long as you keep the page open.

## Put it on the TV
1. Plug an HDMI cable from the laptop into the TV.
2. Pick that HDMI input with the TV remote.
3. Windows: press Windows + P and choose Duplicate. Mac: open System Settings, then Displays, and choose to mirror.
4. Open the game, choose What Am I? or Name That Country!, pick your options and press START. It goes full screen by itself.

For sound from the TV, choose the TV or HDMI as the laptop's sound output.

## Keys
Space reveals the answer, right arrow goes to the next question or image, Escape goes to the main menu, F turns full screen on or off. In Name That Country!, left arrow goes back one question, and Escape asks before leaving.

## Running a Name That Country! round
1. Pick a continent, or All Continents.
2. Choose the number of questions, the order, and whether used questions may repeat. "No repeats" also keeps later rounds fresh until a continent runs out.
3. Press START ROUND. Every flag in the round is loaded before the first question.
4. Reveal the answer, then press Next Question. If you leave early, the menu offers to resume.

## What is where
- `index.html`: the Home menu, the whole Lip Reading game, and the page layout of the other two
- `what-am-i/game.js` and `game.css`: the picture quiz
- `what-am-i/photos.js`: the list of photos, with answers, photographers, licences and links
- `what-am-i/photos/<category>/`: four pictures per photo: `full`, `easy`, `medium` and `hard`
- `what-am-i/photo-credits.csv`: the same photo record as a spreadsheet
- `what-am-i/tools/add_photo.py`: adds a photo or a new category; its first lines explain how
- `name-that-country/countries.js`: all 195 countries with capitals, continents and notes. The answer rules are at the top
- `name-that-country/countries.csv`: the same list as a spreadsheet, with the source of each flag
- `name-that-country/flags/`: the 195 flag pictures
- `name-that-country/game.js`, `game.css` and `maps.js`: the country quiz

## Photo licences
All photos come from Wikimedia Commons under public domain, CC0, CC BY or CC BY-SA licences. They were resized, and the close-ups are crops of them. Those crops and resized copies stay under the same licence as the original photo.

The flags are also from Wikimedia Commons, resized. The menu maps come from Natural Earth (public domain).
