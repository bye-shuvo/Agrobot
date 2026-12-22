# AGROBOT

AGROBOT is an agriculture-focused AI assistant built for farmers and agricultural learners. It provides practical farming guidance and analyzes uploaded photos of crops, livestock, soil, fields, pests, produce, irrigation systems, and farm equipment.

The app uses structured AI photo analysis to identify the agricultural subject, describe visible conditions, list possible concerns, estimate rice-leaf disease status, and suggest safe next steps. It also supports follow-up questions about an analyzed image and conversations in the user's language.

> Photo analysis is an estimate, not a laboratory diagnosis. Important crop decisions should be confirmed with a local agriculture officer or veterinarian.

## Source Code

- Repository: [github.com/bye-shuvo/Agrobot](https://github.com/bye-shuvo/Agrobot)
- Frontend: React and Vite
- Server: Vercel-compatible Node.js API
- AI provider: OpenRouter

## Features

### Agriculture photo detection

- Checks whether an uploaded photo is agriculture-related.
- Identifies crops, livestock, soil, fields, equipment, produce, pests, irrigation, or other farm subjects.
- Reports visible observations, possible issues, confidence, and practical recommendations.
- Rejects unrelated photos rather than presenting them as agricultural assessments.

### Rice leaf disease analysis

When a photo clearly shows a rice leaf, AGROBOT checks:

- Healthy or diseased leaf type
- Possible disease name
- Estimated severity
- Estimated percentage of the visible leaf affected
- Visible symptoms and recommended next steps

The rice disease reference includes Blast, Bacterial Leaf Blight, Brown Spot, Sheath Blight, and Tungro. Some reference entries are explicitly marked as unverified and require confirmation against current local guidance.

### Agricultural chat

- Answers practical agriculture questions.
- Offers AI chat and a guided crop form with crop-specific topics, farm area, and units from the crop and unit reference data.
- Uses the saved crop reference to estimate planting quantities locally when the AI service is unavailable.
- Restricts the assistant to agricultural topics and basic introductions.
- Uses conversation history for relevant follow-up responses.
- Supports follow-up questions after a photo analysis.
- Avoids invented pesticide doses and directs health concerns to qualified local professionals.

## Technology Stack

- React 18
- Vite 6
- Tailwind CSS 4
- Node.js
- OpenRouter vision-capable AI models
- Vercel deployment
- Node.js built-in test runner

## Project Structure

```text
api/
  chat.js          Server entry point for chat and image analysis
src/
  Components/      React chatbot interface
  data/            Crop, land-unit, and rice disease reference data
  lib/             Chat, image analysis, and file handling
test-images/       Example images
public/            Static assets
```

## Getting Started

### Requirements

- Node.js 18 or newer
- npm
- An OpenRouter API key

### Installation

```bash
npm install
```

### Environment configuration

Copy `.env.example` to `.env` and configure it:

```env
OPENROUTER_API_KEY=your_openrouter_api_key
OPENROUTER_VISION_MODEL=google/gemini-3.1-flash-lite
```

`OPENROUTER_API_KEY` is required. `OPENROUTER_VISION_MODEL` is optional and defaults to `google/gemini-3.1-flash-lite`.

### Run locally

```bash
npm run dev
```

Open the local URL printed by Vite.

### Build for production

```bash
npm run build
npm run preview
```

## Available Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the Vite development server |
| `npm run build` | Create a production build |
| `npm run preview` | Preview the production build |
| `npm run lint` | Run ESLint |
| `npm test` | Run Node.js tests |

## API

The application sends requests to `POST /api/chat`.

Supported request types:

| Type | Purpose |
| --- | --- |
| `chat` | General agriculture chat |
| `analyze` | Analyze an uploaded agriculture photo |
| `followup` | Ask a question about a previous photo analysis |

The upload limit is 2 MB. JPEG image data is validated before it is sent to the AI provider.

## Deployment

The project can be deployed on Vercel. Add `OPENROUTER_API_KEY` and, optionally, `OPENROUTER_VISION_MODEL` to the Vercel project environment variables, then build and deploy from the repository.

## Testing

Run the test suite with:

```bash
npm test
```

The tests cover API routing, chat responses, image validation, structured analysis, rice and non-rice agriculture photos, follow-up questions, and malformed input handling.

## License

No license has been declared for this repository. Copyright remains with the project author unless a license is added.
