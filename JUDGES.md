# SignAccess Studio · Judge walkthrough

**Quick start** — Run Start.cmd and choose **Load demo workspace** on Home to download two full lessons, signed feedback, Wi-Fi and workshop examples from www.gianasso.it. Files are verified before installation. Search for **DEAF** in SignMemory. Saved translations require no API key. Live requests in the local edition use your own key.


Built by Fabrizio Gianasso, a Deaf developer and Italian Sign Language teacher. Search ASL recordings, check translations against the original signing and communicate with someone who uses spoken English.

## First visit

1. Extract the ZIP or clone the repository. Use Python 3.12 and Chrome or Edge. The app uses the Python standard library.
2. Run `python -B studio.py` from the project folder or double-click `Start.cmd` on Windows. Open [SignAccess Studio](http://127.0.0.1:18972). Keep the server on this computer. Stop it with Ctrl+C.
3. **Without a key**, choose SignPoint → Wi-Fi · Cannot connect → pin 3. Try requesting text support. Then open SignForm → Workshop example and answer question 3. Explore **How it works** for the guided tour.
4. **For live translation**, create a UTF-8 file named `.env` beside studio.py. Put `SIGN_SPEAK_API_KEY=your_own_secret_key` on one line, replacing the placeholder with your own key. Reload. In SignTalk, choose Start live with both participants’ consent. Wait for the green **LIVE** message. Sign a question, pause and wait for speech playback to finish before replying in English. Choose Stop live to release the devices. Sign-Speak receives the selected streams and charges your account.
5. **To compare signers**, import two authorized ASL recordings, translate both with IRIS and search SignMemory for a word in both translations. Choose Compare in loop. The source package starts empty to protect participants. The prepared lessons shown in the film are separate. FFmpeg and ffprobe on PATH enable conversion and frame timing.

## Try the guided tour

Open **How it works** → **Start guided tour**. Choose **Next step** at your own pace. The prepared local workspace includes translated footage. A fresh installation needs authorized videos with timed captions for the video examples. You can skip those steps and explore the Wi-Fi and workshop examples without recording anything.

1. **SignMemory** finds a moment in a long ASL recording by searching the English sentences returned by IRIS 5. Try DEAF. The timestamps cover sentences.
2. **Compare signers** plays two of those passages side by side. Slow them down, then close the comparison. The viewer decides how the signs differ.
3. **SignReview** lets the signer correct names, timing or meaning. Before & After highlights changes. Original IRIS SRT preserves the first translation. Edits are saved locally.
4. **Visual dictionary** links concepts to their original video context. Loop a tour example without changing your own dictionary.
5. **Classroom** lets a teacher hide the translation while students interpret the signing. Choose Start student view, then Reveal translation.
6. **SignPoint** lets a Deaf customer ask for help with a specific Wi-Fi error. Select pin 3 and ask for text support instead of a phone call.
7. **SignForm** lets an applicant sign a workshop access request and check the English before exporting it. Try question 3.
8. **SignTalk** connects ASL and spoken English. Use saved IRIS translation and Show text for a silent replay, or test a live session with consent.

The two project examples use temporary copies in the tour. Typed examples are illustrative. Outside the tour, record a signed response and choose Translate ASL to produce a real IRIS draft. The applicant confirms the wording.

**Library** separates recordings by task. **API dashboard** reports seven days of account activity, including usage outside this demo. It does not show the remaining balance.

## Live translation in the Python edition

Extract the ZIP to a writable folder. Use Python 3.12 and Chrome or Edge. Double-click Start.cmd on Windows or run `python -B studio.py`. FFmpeg on PATH enables WebM conversion and thumbnails. Add a private .env with a single line SIGN_SPEAK_API_KEY=your_key and restart. IRIS uses credits. Only send authorized videos. No key is required for local review.

On a newly imported video choose Transcript → Translate ASL. For a signed answer, select Translate ASL under the clip. The backend posts iris.5.glance to /v1/sign/translations and polls by job ID. Use the resulting timed translation as a draft. The reviewer determines the intended meaning. The browser-only preview supports manual text.

## Privacy

The local server is for one user. Browser projects and saved comparisons persist on this device. The Python edition stores files in .private. The static preview uses browser storage only. Clearing site data can remove work. Check exported media before sharing. Upload limit 100 MB per video.


## Full video walkthrough

In the private Gianasso Full build, choose **Guided tour** on Home. Search **DEAF**, select **Save sign** on two results and open **Visual dictionary** to compare variants. Use **Edit subtitles** on any SignMemory video to enter SignReview. Choose **Edit** beside a sentence to change timing or text. **Before & After** shows saved differences. Browser edits stay in the current browser profile. The Full ZIP includes all four videos, including the personal ASL recording. Check permissions before sharing.

## Local classroom

Choose **Compare now** on Home to play two passages. In SignMemory choose **Teach this** below a result. The teacher can change the video, sentence and question. In **Start student view**, replay at normal or half speed, enter an observation, then choose **Reveal translation**. This shared-screen exercise keeps the response in memory only. The video itself can contain embedded text.

In SignReview choose **Before & After** to see removed words struck through and additions underlined. SignPoint and SignForm example shortcuts resume the project with the most completed or drafted fields under the original example title.

## SignTalk in the local edition

Select camera, microphone or both, then choose **Start live**. Allow only the selected devices. Wait for Live before signing or speaking English. WebRTC sends the selected streams to Sign-Speak and uses credits. Camera recognition uses iris.5.glance with automatic sign activity detection (preview). Pause for a final translation. Final ASL output is read by tts.1 unless you disable automatic voice or choose browser speech. Microphone replies appear via asr.1. Use headphones to prevent feedback. Stop live releases devices. The app ends a session after five minutes. No live media is added to the library. Text stays in the tab until reloaded.

Use Full screen for larger captions, Customize for quick replies and API dashboard for seven-day account usage. Recorded clips are a separate option and persist locally. Browser dictation may send speech to a separate speech provider. For a test without new API calls choose a saved translation and Show text.

The self-paced tour covers SignMemory, comparisons, SignReview, Visual dictionary, Classroom, SignPoint, SignForm and SignTalk. SignPoint and SignForm use temporary copies. SignReview edits are saved locally.


## Sign Precision and local judge mode

In the prepared local workspace open **Judge mode** in the sidebar. This separate loopback demo at port 18974 requires both authorized lesson files and their local review records. The source-only ZIP contains no lesson footage. The judge demo allows only limited SignTalk Live. It blocks uploads and account reporting. Reset examples restores the demo lessons and clears the current browser’s demo dictionary, comparisons and quick replies. It does not change the main studio. Wi-Fi and workshop entries are temporary illustrative copies.

Open **Try Sign Precision**. Choose a DEAF example, move to the first frame and select **Set start**. Move to the first frame after the sign and select **Set end**. Loop the interval and add an observation. With ffprobe, the arrows use video frame timestamps. Without frame data the controls show 10 ms increments. The original film and subtitle are unchanged.

Teacher verification is a local self-attestation, not an authenticated credential. Name and date appear after the teacher checks the box and saves. Changes to the interval, concept, observation or source sentence require review again. Use **Verified only** and **Compare variants** in the Visual dictionary. Judge mode allows 20 shared trials of up to 60 seconds each, one at a time. Each trial permits three short Sign-Speak voice requests. The server checks a 30-credit soft threshold against reported account usage since the first trial, with a 1.5-credit margin. Reporting can lag. This is not a provider-enforced cap. Reset examples does not reset usage.

## Optional prepared judge workspace

The separate judge server requires both prepared lessons. It can use a second key in the local .env file via `SIGN_SPEAK_JUDGE_KEY`. Otherwise it shares the primary key. Never commit credentials. The local trial budget is an estimate based on account usage.
