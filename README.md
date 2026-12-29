# Cutnote Local

**[Open the live editor](https://manibharathink.github.io/cutnote-local/)** · [Download the offline HTML](https://github.com/Manibharathink/cutnote-local/releases/download/v1.0.0/Cutnote-Local.html) · [Share feedback](https://github.com/Manibharathink/cutnote-local/issues)

Review a video on your device. Pin a single moment, mark a span, replay that span and give the editor a timestamped list. Copy **only open notes** for a message, or export **all notes** as a Tamil-friendly CSV. No account, server, installation or API key is required.

![Cutnote editor showing the original sunset clip, time controls and bilingual review notes](docs/preview.png)

## Try it

1. Open [dist/Cutnote-Local.html](dist/Cutnote-Local.html) from disk in a recent desktop Chromium browser. From a source checkout you can also open [index.html](index.html) with the other files in place.
2. Try **Loop** on the lighthouse note in the silent demo. Watch the beam brighten between 4.800 and 6.500 seconds. Choose **Stop**, then **Resolve**. **Copy open notes** now prepares just the remaining title request.
3. Choose **Open video** or drop a browser-playable video on the player. A new video starts with an empty review. For a wedding film, mark the part where a microphone is visible and write “Crop in slightly until the mic leaves the shot.”
4. Press **M** during playback for a point. For a range press **I**, play or seek forward, then press **O**. On touchscreens use **Set in** and **Set out**. You can type seconds like `4.8` or times like `00:00:04.800` in the fields. Without a start, typing a note pauses and pins the current time.
5. Choose a category, write the change and select **Add note**. Select a time in the list to revisit it. Use the pencil to edit. A deleted note has a brief Undo option.
6. Choose **Save session** to download the editable JSON. Check the file exists before leaving. To resume, open the same video and choose **Load session**. Loading replaces the current list. There is no autosave.

## தமிழில் தொடங்க

1. ZIP கோப்பை extract செய்து `dist/Cutnote-Local.html` கோப்பை Chrome அல்லது Edge-ல் திறக்கவும். மாதிரி வீடியோ ஒலி இல்லாமல் இயங்கும்.
2. **Open video** அழுத்தி வீடியோவைத் தேர்வு செய்யவும். வீடியோ உங்கள் சாதனத்திலேயே இருக்கும்.
3. ஒரு காட்சிக்கு **M** அழுத்தி தமிழில் குறிப்பு எழுதவும். தொடக்கம் மற்றும் முடிவைக் குறிக்க **I**, **O** அல்லது **Set in**, **Set out** பயன்படுத்தவும்.
4. உதாரணமாக, “மணமக்கள் மேடைக்கு வரும் போது காட்சியைக் கொஞ்சம் வெளிச்சமாக்கவும்” என்று எழுதி **Color → Add note** அழுத்தவும். **Loop** மூலம் அந்தப் பகுதியை மீண்டும் பார்க்கலாம்.
5. முடித்த திருத்தத்துக்கு **Resolve** அழுத்தவும். **Copy open notes → Copy text** மூலம் மீதமுள்ள குறிப்புகளை மட்டும் WhatsApp-ல் ஒட்டலாம். **Export CSV** எல்லாக் குறிப்புகளையும் சேமிக்கும்.
6. மீண்டும் திருத்த **Save session** மூலம் JSON கோப்பைப் பதிவிறக்கவும். அதே வீடியோவை மீண்டும் திறந்து **Load session** மூலம் JSON கோப்பைத் தேர்வு செய்யவும். தானாகச் சேமிக்கப்படாது.

## Controls and handoff

| Action | Control |
| --- | --- |
| Play / pause | Space when not typing or using another button |
| Nudge and pause | Left / right arrow, 100 ms |
| Pin a point | M |
| Set start / end | I / O |
| Save typed note | Ctrl+Enter or Command+Enter |
| Change speed | 0.5× through 2× |

- **CSV** is chronological UTF-8 with a byte-order mark, quoted multiline fields and CRLF rows. The columns are `Clip, In, Out, In_ms, Out_ms, Length_ms, Category, Status, Note`. For points, Out, Out_ms and Length_ms stay blank. Import the time columns as text to preserve leading zeroes. The millisecond columns remain available for calculations. Formula-like text is prefixed with an apostrophe. Review untrusted content before opening any spreadsheet.
- **Copy open notes** prepares text with category and times, without the clip name. If clipboard access fails, use your device's Copy command on the selected text. Nothing is sent automatically.
- **JSON** includes the filename, byte size, duration and notes. It holds no media. The checks on load compare name, size and duration (within 2 ms), not file contents. Confirm the cut visually. Re-exports, shortened cuts or renamed videos may not match. The demo uses a virtual size of zero. Load [crossing.json](examples/crossing.json) in demo mode, not on a manually opened file.
- [Sample input](examples/crossing.webm) · [Sample session](examples/crossing.json) · [Expected CSV](examples/crossing-review.csv). From the untouched demo expect three rows, two open. The color range starts at 4800 ms and lasts 1700 ms.

## Privacy and limits

There is no telemetry, persistent browser storage, background upload or automatic recovery. A hosted copy requests its static assets including the demo. The portable build embeds them. The selected video is accessed using a local object URL. Exports can contain private notes and filenames, so review them before sharing. Session limit is 1,000 notes, 1,000 UTF-16 code units per note, 10 MiB on import.

Elapsed timestamps are rounded to milliseconds from the browser's media clock. Seeking and range looping depend on codec support, frame cadence and browser precision. This is not frame-accurate SMPTE timecode, an NLE marker file or a video cutter. Use a playable MP4 or WebM proxy with identical timing for unsupported footage. An active loop can overshoot in a background tab. The demo uses VP9 WebM. If it cannot play, try **Open video** with a supported local file.

## Build and test

No npm dependencies. Run the following from this directory with Node.js 22 or 24.

```sh
node tools/build.js
node --test
```

The build reads the example JSON and video. It refreshes `sample.js` and the portable HTML. The optional browser suite requires Python 3 with Playwright and Chromium. It checks both source and portable builds using actual playback, a clip loaded from disk, JSON import, CSV export, invalid inputs and responsive layouts.

```sh
python -m pip install playwright
python -m playwright install chromium
python tests/browser.py
```

Set `CHROMIUM_PATH` to reuse a compatible local Chromium executable. For static hosting, serve the repository root including `examples/` or serve the one portable HTML file. To preview locally, run `python -m http.server 8000 --bind 127.0.0.1` and open http://127.0.0.1:8000/.

The original clip is included. To regenerate it, install Pillow and FFmpeg with libvpx-vp9, run `python tools/sunset.py`, then rebuild. No client footage or stock images were used.

[Contributing](CONTRIBUTING.md) · [MIT License](LICENSE)
