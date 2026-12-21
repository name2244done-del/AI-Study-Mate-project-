# Phase 7 — Voice AI & accessibility

Last updated: 2026-12-19  
Branch: `phase-7-voice-ai`  
Hosted migrations: none added.  
Paid voice services: none enabled.

## Implemented in code

- Browser-native speech-to-text input control in the student AI Teacher composer.
- English, Hindi and Odia speech language tags.
- Microphone permission is requested only after the student explicitly presses the voice button.
- Voice transcription is inserted into the editable text draft; it is not sent automatically.
- Visible listening/stop state and permission/unsupported-browser messages.
- Read-aloud controls for AI Teacher responses using browser speech synthesis.
- Speech recognition and speech synthesis run through browser capabilities; this app does not record or upload audio.
- A clear disclosure explains that the browser may process speech and that the app does not save audio.
- Voice controls are available only after AI tutoring consent; they remain disabled until the AI provider is configured.

## Privacy and safety

- No audio blobs, recordings or voice transcripts are stored as separate voice records.
- The student chooses when to start and stop the microphone.
- The student reviews/edit the transcript before sending it to the AI tutor.
- The same AI tutoring consent and private-chat boundaries apply to the text sent after transcription.
- Browser speech recognition may rely on the browser vendor's processing; the UI discloses this and does not claim all processing is local.
- Unsupported browsers retain normal text input and do not request microphone permission.

## Validation and remaining gates

- Lint, TypeScript, unit tests and production build passed on the Phase 7 branch.
- Browser E2E, including voice privacy UI, remains pending after the shared multi-institute selection fix.
- Real AI voice conversations still require an explicitly approved AI provider/model; no paid service has been enabled.
- Browser speech recognition support and language quality vary by browser/device. Test on Android Chrome and supported desktop browsers.
- Native app microphone/voice workflows, streaming audio, voice activity detection and provider-hosted speech services are future enhancements.
- No audio recording, storage or external voice subscription is part of this phase.
- No main merge or Production deployment.
