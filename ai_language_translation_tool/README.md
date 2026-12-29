# AI Language Translation Tool

A browser-based internship project that translates text using the MyMemory Translation API.

## Requirements from the task

- Text input for the user.
- Source-language and target-language selectors.
- Translation API request and response handling.
- Clear translated-text display.
- Optional copy-to-clipboard feature.
- Optional text-to-speech feature.

## Technologies

- HTML
- CSS
- JavaScript
- MyMemory Translation API
- Browser Speech Synthesis API

## How to run in Visual Studio Code

1. Extract the ZIP file.
2. Open Visual Studio Code.
3. Select **File → Open Folder** and choose the `ai_language_translation_tool` folder.
4. Open `index.html`.
5. Run it in a browser. You can use the VS Code Live Server extension, or open `index.html` directly.
6. Make sure your computer has an internet connection because translation uses an online API.

## How it works

1. The user enters text and chooses source and target languages.
2. JavaScript checks that text is entered and the languages are different.
3. The app sends the text and language pair to the MyMemory API.
4. The API returns a translation response in JSON.
5. The app displays the translated text.
6. The user can copy the translation or listen to it using the browser's speech feature.

## API endpoint

`https://api.mymemory.translated.net/get`

The app sends the text in the `q` parameter and the language pair in the `langpair` parameter.

## Notes and limitations

- This project uses MyMemory as the translation API; it is not the Google Translate API or Microsoft Translator.
- API availability, supported language pairs, and usage limits are controlled by the service and may change.
- The free service may limit requests. If a request fails, check the internet connection and try again later.
- Text-to-speech depends on voices installed or provided by the browser/device. Some languages may not have a voice available.
- The app limits each input to 500 characters for this demo.

## Suggested project description

The AI Language Translation Tool is a web application that helps users translate text from one language to another. Users enter text, select the source and target languages, and receive a translated response from an online translation API. The application also provides copy and text-to-speech features to improve usability.
