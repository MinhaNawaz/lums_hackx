# SignBridge AI
### Bridging Communication Through Artificial Intelligence

**Developed for LUMS HacksX Hackathon**

## Project Overview

SignBridge AI is a proposed AI-powered bidirectional sign language translation platform designed to bridge communication barriers between deaf and hearing individuals.

The project aims to combine artificial intelligence, computer vision, and machine learning to support accessible communication through Pakistan Sign Language (PSL), with Urdu and English language support.

## Current Project Status

**Status: Initial Prototype — Model Training Pending**

This repository currently represents our initial idea, application prototype, and foundational machine learning framework.

The recognition model has not yet been trained on a verified Pakistan Sign Language dataset. The current implementation demonstrates the proposed architecture, user interface, and intended workflow.

Once dataset collection, model training, and testing are completed, we will update this repository with the trained model, improved functionality, performance results, and further developments.

## Problem Statement

Deaf individuals often face communication difficulties in everyday environments, particularly in hospitals, universities, workplaces, and public offices where professional sign language interpreters may not be available.

SignBridge AI proposes a technology-driven approach to reducing these communication barriers.

## Proposed Solution

Our solution focuses on two-way communication:

- **Sign to Text and Speech:** Recognizing supported hand gestures and converting them into Urdu or English text and speech.
- **Speech to Sign:** Converting spoken or typed messages into supported visual sign representations.

## Key Features

- Real-time camera integration
- AI-based gesture recognition framework
- Hand landmark tracking
- Interactive model training environment
- Urdu and English language support
- Speech recognition and synthesis
- Sign language video library
- Dataset collection, import, and export
- Gesture matching scores
- Accessible and responsive interface

## System Architecture

### Sign-to-Speech Workflow

Camera Input → Hand Landmark Detection → Feature Extraction → Gesture Classification → Text and Speech Output

### Speech-to-Sign Workflow

Voice Input → Speech Recognition → Phrase Matching → Visual Sign Representation

## Technology Stack

| Technology | Purpose |
|---|---|
| Python | Local application server |
| JavaScript | Application logic and classifier |
| MediaPipe | Computer vision and hand tracking |
| Machine Learning | Gesture recognition |
| HTML5 & CSS3 | Frontend development |
| Web Speech API | Speech processing |
| Git & GitHub | Version control and collaboration |

## Development Progress

- [x] Problem identification
- [x] Solution conceptualization
- [x] User interface development
- [x] Initial system architecture
- [x] Gesture classification framework
- [x] Training laboratory
- [ ] Hand tracking validation
- [ ] Verified PSL dataset collection
- [ ] Model training
- [ ] Recognition accuracy evaluation
- [ ] Complete bidirectional translation demonstration
- [ ] Final testing and deployment

## Installation and Usage

Clone the repository:

```bash
git clone https://github.com/MinhaNawaz/lums_hackx.git
```

Navigate to the project directory:

```bash
cd lums_hackx/SignBridge-AI
```

Start the application:

```bash
python server.py
```

Open the application in your browser:

`http://localhost:8000`

## Future Enhancements

- Advanced sign language recognition
- Dynamic gesture and movement analysis
- 3D animated sign language avatar
- Continuous sentence translation
- Offline accessibility
- Mobile application
- Specialized communication modes for hospitals and educational institutions

## Sustainable Development Goals

- SDG 3 — Good Health and Well-being
- SDG 4 — Quality Education
- SDG 10 — Reduced Inequalities

## Our Vision

We envision a future where communication is not limited by language, hearing ability, or physical barriers. Through SignBridge AI, we aim to explore how artificial intelligence can contribute to a more inclusive and accessible society.

---

**Project Status:** Under Active Development

This is an early-stage proof of concept. Further updates will be published as the model is trained, validated, and integrated into the platform.
