# AutoByteus Mobile Privacy Policy

_Last updated: December 16, 2026_

AutoByteus Mobile is a native iOS companion app for connecting to an AutoByteus desktop or server node chosen by the user. The iOS app is designed as a client/wrapper for the user-selected AutoByteus node and does not provide a hosted AutoByteus cloud account by default.

## Data collected by the iOS app developer

The AutoByteus Mobile iOS app itself does not collect personal data for the app developer. The app contains no analytics or advertising services.

The app may store the following information locally on the user's device so the app can reconnect to the user's node:

- saved AutoByteus node URL or display name;
- local connection state needed to open the saved node;
- pending shared text or links that the user intentionally shares into the app;
- videos and audio files you have played from your node, kept in the app's cache so they play smoothly. The oldest are removed when the cache grows large, and a node's files are removed when you remove that node from the app.

This information is stored on the user's device and is not sent to the app developer by the native iOS app.

## Camera and QR scanning

AutoByteus Mobile may request camera access only so the user can scan a Phone Access QR code from their AutoByteus desktop or server node. Camera frames are used locally for scanning and are not stored or sent to the app developer by the native iOS app.

## Microphone and dictation

From version 1.5.18, you can dictate a message instead of typing it. The microphone button appears in a message box only when the node you are connected to has the Voice Input extension turned on.

- **Permission.** The app asks for microphone access the first time you tap the microphone button. If you decline, nothing is recorded. You can turn access on or off at any time in the iPhone Settings app, under AutoByteus.
- **When it records.** Only from your tap until you tap stop, for at most 10 minutes. At 10 minutes the app stops by itself and turns what you said into text, as if you had tapped stop. If you leave the app, take a call, or the microphone is disconnected, the recording ends and is discarded.
- **On your phone.** The recording is kept only in the app's memory while you dictate. It is not saved on your phone.
- **Where it goes.** When you tap stop, or the app stops at 10 minutes, the recording is sent to the node you are connected to. In Voice Input's settings, the node's owner chooses who turns it into text: **Built-in**, a speech model that runs on the node's own computer, or **Other server**, a transcription server the owner enters, such as another of the owner's computers or an online transcription service. The node sends the recording only to that choice. It is not sent to the app developer. From Voice Input 2.0, AutoByteus keeps the recording only in memory while it is transcribed and does not save it to a file. Earlier versions of Voice Input keep it in a temporary file while it is transcribed, then delete it. If AutoByteus or its computer stops during that time (for example a crash or power loss), the file can be left behind on that computer, in the Voice Input folder of AutoByteus's data (`extensions/voice-input/data/temp`), until you delete it or remove Voice Input. AutoByteus does not write the recording or its text to its logs. A transcription server that is not AutoByteus, such as an online service, handles the recording under its operator's own terms. The app does not use Apple's speech recognition.
- **The text.** The text is added to your message box as a draft that you can edit or delete. Nothing is sent to an agent until you press Send. A message you send is handled like any typed message (see "Connecting to an AutoByteus node").
- **Someone else's node.** If you connect to a node run by another person or organization, your recording goes to their computer, and they decide how it is handled.

## Connecting to an AutoByteus node

When the user connects AutoByteus Mobile to an AutoByteus node, the app communicates with the node URL selected by the user. Data exchanged with that node, including messages you send, is controlled by the node operator and by the user's AutoByteus deployment. If the user connects to their own self-hosted node, that data is handled by their own system. If the user connects to a node operated by another party, that party may process data according to its own policies.

AutoByteus workflows may also use external model providers, tools, or integrations configured by the user or node operator. Those services are outside the native iOS app and are governed by the relevant service terms and privacy policies.

## Your choices

- **Camera and microphone.** Turn access on or off at any time in the iPhone Settings app, under AutoByteus.
- **A saved node.** Removing a node in the app deletes its saved entry and its cached videos and audio from your phone.
- **Everything on your phone.** Deleting the app removes the information it stored on your phone.
- **Data on a node.** Conversations and other data on a node are kept and deleted by that node: your own AutoByteus, or the person or organization that runs it. On your own computer, you can delete a temporary dictation file left by an interrupted transcription from the folder named above, or remove Voice Input, which deletes its folder.
- **The app developer** holds no data from the app, so there is nothing for the developer to delete. For questions, use the contact below.

## Contact

For privacy questions or support, open an issue at:

https://github.com/AutoByteus/autobyteus-workspace/issues
