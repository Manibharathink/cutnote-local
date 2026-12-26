# Contributing

Please reproduce a bug with the demo or a synthetic clip first. Report the browser, operating system, steps, expected result and actual result. Tamil and English are welcome. Never attach client footage, client notes or identifiable filenames.

- Keep media on the device. Avoid third-party scripts, network APIs and telemetry.
- Edit core.js for parsing, session validation and CSV behavior. Edit app.js, index.html and style.css for the interface. Change examples/crossing.json for the sample notes. Do not edit the generated sample.js or portable HTML by hand.
- Add focused tests under tests/. Run node tools/build.js and node --test, then run python tests/browser.py for interaction changes. Commit the generated files when changed.
- Check Tamil text and multiline notes, keyboard focus, a narrow phone screen, invalid files and the offline build. Document any untested browsers in the pull request.
- Preserve existing session compatibility. If the format must change, describe migration and add a fixture for the previous version.
- Include only original or properly licensed contributions. This project uses the MIT license.
