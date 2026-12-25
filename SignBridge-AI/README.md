# SignBridge AI — LUMS HacksX
An accessible, local-first proof of concept for communication between deaf and hearing people. This MVP supports a small vocabulary of **verified, user-trained one-handed static poses**, not continuous Pakistan Sign Language translation.

## Start on Windows
1. Extract the ZIP, open SignBridge-AI in VS Code.
2. Open Terminal and run:
   ```powershell
   python server.py
   ```
   Or double-click START_SIGNBRIDGE.bat. 
3. Open http://localhost:8000 in Chrome. Grant camera access after clicking Start camera. Initial model download requires internet access to jsDelivr and Google Storage.

## Train and demonstrate
1. Verify at least two distinct static one-handed PSL gestures with reliable references and consented signers. Catalog words are labels, not instructions for PSL signs.
2. On Live translator click Start camera. In Training Lab select a corresponding phrase and confirm verification/consent. Hold the pose and click Capture 12 samples. Repeat for each label, varying angle, distance, and signer. A second batch is recommended for internal validation.
3. Return to translator, show a trained pose. Hold until stable, confirm the message and click Speak. Browser voices vary; if Urdu is not installed, use the displayed Urdu text.
4. In Sign Library, attach verified video clips (with permission) for the phrases. In Voice to sign, type or use browser speech recognition; supported phrases show their attached clip. Unknown phrases show text, never invented signs.
5. Training Lab supports dataset export/import and internal consistency validation. Test separately on unseen signers and backgrounds. The heuristic match score is not calibrated probability.

## Architecture
- HTML/CSS/JavaScript frontend; Python standard-library localhost server.
- MediaPipe Tasks Vision Hand Landmarker, loaded from pinned CDN version 0.10.21 with a downloadable hand landmark task model.
- 21-point vector normalized by wrist/scale, example-based KNN-style nearest-label classifier, distance rejection and stable-frame confirmation.
- Urdu/English phrase table, Web Speech API (browser/platform support varies) and local IndexedDB sign clip storage.
- Training landmarks in localStorage; webcam pixels are not sent to a backend or saved. Speech recognition may be handled by a browser cloud service; MediaPipe may collect usage metrics. Obtain informed consent for real use.
- No paid API or package install required for core prototype. Internet is needed at first for MediaPipe CDN/model; offline operation is not guaranteed.

## Test
For the deterministic classifier tests, install Node.js and run `npm test`. Tests use synthetic vectors, not measured real PSL accuracy. 
## Limitations and next steps
No trained PSL dataset or sign video is bundled; your team must validate and collect it. Do not use arbitrary gestures as PSL. Dynamic/two-handed signs, face/body context, sentence grammar, trained cross-signer accuracy, and the 3D avatar are later milestones. This is not intended for clinical or emergency decisions. Do not publish consented dataset or sign clips without appropriate permission.

Team GitHub repository: upload this folder's files to your shared repo (not the ZIP itself) after agreeing with collaborators.
