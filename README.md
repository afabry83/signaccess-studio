# SignAccess Studio

**Quick start** — Run Start.cmd and choose **Load demo workspace** on Home to download two full lessons, signed feedback, Wi-Fi and workshop examples from www.gianasso.it. Files are verified before installation. Search for **DEAF** in SignMemory. Saved translations require no API key. Live requests in the local edition use your own key.


Built by Fabrizio Gianasso, a Deaf developer and Italian Sign Language teacher. Search ASL recordings, check translations against the original signing and communicate with someone who uses spoken English.

![SignAccess Studio home with four illustrated examples](screenshots/home.png)

## Choose a way to try it

| Goal | Start here | Requirements |
| --- | --- | --- |
| Test a Wi-Fi support request or workshop form | Python app or static demo | No key or camera required for typed examples |
| Translate ASL and compare signers | Python app → SignMemory | Your key and two authorized ASL videos |
| Try a two-way conversation | Python app → SignTalk | Your key, webcam, microphone and participant consent |

For an offline first visit, follow steps 1–3. The video library starts empty.

## First visit

1. Extract the ZIP or clone the repository. Use Python 3.12 and Chrome or Edge. The app uses the Python standard library.
2. Run `python -B studio.py` from the project folder or double-click `Start.cmd` on Windows. Open [SignAccess Studio](http://127.0.0.1:18972). Keep the server on this computer. Stop it with Ctrl+C.
3. **Without a key**, choose SignPoint → Wi-Fi · Cannot connect → pin 3. Try requesting text support. Then open SignForm → Workshop example and answer question 3. Explore **How it works** for the guided tour.
4. **For live translation**, create a UTF-8 file named `.env` beside studio.py. Put `SIGN_SPEAK_API_KEY=your_own_secret_key` on one line, replacing the placeholder with your own key. Reload. In SignTalk, choose Start live with both participants’ consent. Sign a question, pause and wait for speech playback to finish before replying in English. Choose Stop live to release the devices. Sign-Speak receives the selected streams and charges your account.
5. **To compare signers**, import two authorized ASL recordings, translate both with IRIS and search SignMemory for a word in both translations. Choose Compare in loop. The source package starts empty to protect participants. The prepared lessons shown in the film are separate. FFmpeg and ffprobe on PATH enable conversion and frame timing.

See the [judge walkthrough](JUDGES.md) for all eight steps.

## Web preview

The docs directory contains the static, browser-only demo. Publish only its contents in an isolated HTTPS directory or select the /docs publishing folder in GitHub Pages. Rebuild with `python build_web.py`. Do not upload the project root. SignReview-Web.zip contains the static files. SignAccess-Studio.zip contains the separate local Python edition built by `python package_build.py`.

The preview stores work locally in the browser. Use a separate origin for isolation from other sites. Camera access needs HTTPS or localhost. This version does not submit footage to IRIS. The Python edition integrates the real API. No credentials, original videos or saved projects are included in either distribution.

## Verification

Run `python -B build_web.py`, `python -B package_build.py` and then `python -B check.py` with FFmpeg, Chrome and Python Playwright installed. Tests use synthetic footage and temporary state. Manual ASL translations require authorized recordings and human verification. Search is literal English text matching, not recognition of isolated signs.

## Data

Local media and review state reside in .private. User projects and comparison selections stay in browser storage, tied to the current origin. Clearing site data removes them. Exports can contain faces, voices, metadata or full screenshots. Check permissions before sharing.


## What the judge can verify

### SignPoint

Choose pin 3 on the Wi-Fi screenshot. Request a text alternative to phone support, confirm the wording and export the report. The pin preserves the context of the request.

![A support request attached to the phone-only help option](screenshots/signpoint.png)

### SignForm

Open the workshop registration example. Edit an answer, confirm it and move to the next question. The screenshot shows a typed example. In the Python app, a signer can record an answer and request a translation before confirming.

![A workshop applicant reviewing an answer before confirmation](screenshots/signform.png)

### SignMemory and SignReview

Search translated captions, select **Save sign** on two results and open **Visual dictionary** to compare variants. Use **Edit subtitles** to enter SignReview. Choose **Edit** beside a sentence to change timing or text. **Before & After** shows saved differences.

## How Sign-Speak fits into the app

```mermaid
flowchart LR
    A[ASL video] --> B[Python on localhost]
    B --> C[IRIS 5 Glance]
    C --> D[Timed English draft]
    D --> E[Search and compare]
    D --> F[Review and confirm]
    G[SignTalk] <-->|WebRTC| H[Sign-Speak live ASL and ASR]
    G --> B
    B --> I[Sign-Speak speech synthesis]
```

The Python server reads the long-lived API key from the local .env file. SignTalk obtains a temporary session credential through the server. The browser sends the selected live streams to Sign-Speak. The static edition has no live API integration.

## Local classroom

Choose **Compare now** on Home to play two passages. In SignMemory choose **Teach this** below a result. The teacher can change the video, sentence and question. In **Start student view**, replay at normal or half speed, enter an observation, then choose **Reveal translation**. This shared-screen exercise keeps the response in memory only. The video itself can contain embedded text.

In SignReview choose **Before & After** to see removed words struck through and additions underlined. SignPoint and SignForm example shortcuts resume the project with the most completed or drafted fields under the original example title.

## SignTalk in the local edition

Select camera, microphone or both, then choose **Start live**. Allow only the selected devices. The camera preview can appear before the connection is ready. Wait for the green **LIVE** message before signing or speaking. Let the synthesized voice finish before replying. WebRTC sends the selected streams to Sign-Speak and uses credits. Camera recognition uses iris.5.glance with automatic sign activity detection (preview). Pause for a final translation. Final ASL output is read by tts.1 unless you disable automatic voice or choose browser speech. Microphone replies appear via asr.1. Use headphones to prevent feedback. Stop live releases devices. The app ends a session after five minutes. No live media is added to the library. Text stays in the tab until reloaded.

Use Full screen for larger captions, Customize for quick replies and API dashboard for seven-day account usage. Recorded clips are a separate option and persist locally. Browser dictation may send speech to a separate speech provider. For a test without new API calls choose a saved translation and Show text.

The self-paced tour covers SignMemory, comparisons, SignReview, Visual dictionary, Classroom, SignPoint, SignForm and SignTalk. SignPoint and SignForm use temporary copies. SignReview edits are saved locally.


## Sign Precision and local judge mode

In the prepared local workspace open **Judge mode** in the sidebar. This separate loopback demo at port 18974 requires both authorized lesson files and their local review records. The source-only ZIP contains no lesson footage. The judge demo allows only limited SignTalk Live. It blocks uploads and account reporting. Reset examples restores the demo lessons and clears the current browser’s demo dictionary, comparisons and quick replies. It does not change the main studio. Wi-Fi and workshop entries are temporary illustrative copies.

Open **Try Sign Precision**. Choose a DEAF example, move to the first frame and select **Set start**. Move to the first frame after the sign and select **Set end**. Loop the interval and add an observation. With ffprobe, the arrows use video frame timestamps. Without frame data the controls show 10 ms increments. The original film and subtitle are unchanged.

Teacher verification is a local self-attestation, not an authenticated credential. Name and date appear after the teacher checks the box and saves. Changes to the interval, concept, observation or source sentence require review again. Use **Verified only** and **Compare variants** in the Visual dictionary. Judge mode allows 20 shared trials of up to 60 seconds each, one at a time. Each trial permits three short Sign-Speak voice requests. The server checks a 30-credit soft threshold against reported account usage since the first trial, with a 1.5-credit margin. Reporting can lag. This is not a provider-enforced cap. Reset examples does not reset usage.

## Optional prepared judge workspace

The separate judge server requires both prepared lessons. It can use a second key in the local .env file via `SIGN_SPEAK_JUDGE_KEY`. Otherwise it shares the primary key. Never commit credentials. The local trial budget is an estimate based on account usage.
