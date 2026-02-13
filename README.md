# Single Runtime PDF Chatbot (Node.js)

This directory contains the self-contained Node.js application for the PDF Chatbot.

## Setup & Run

1.  **Install Dependencies**
    ```bash
    npm install
    ```

2.  **Build Frontend (Prerequisite)**
    The frontend must be built from the root `client` directory:
    ```bash
    cd ../client
    npm install
    npm run build
    ```

3.  **Copy Build Artifacts**
    Copy the `dist` folder from `client` to this directory:
    *Windows:* `xcopy "..\client\dist" "dist" /E /I /Y`
    *Mac/Linux:* `cp -r ../client/dist ./dist`

4.  **Configure API Keys**
    Create a `.env` file in this directory:
    ```env
    OPENAI_API_KEY=your_key
    # OR
    GOOGLE_API_KEY=your_key
    ```

5.  **Start Application**
    ```bash
    node app.js
    ```
    Access at: [http://localhost:3002](http://localhost:3002)

## Features
- **Single Runtime**: Serves both API and Frontend.
- **Port**: 3002 (Configurable in `embedded.config.json` or `.env` via `PORT`).
- **Storage**: MongoDB (default) with JSON fallback.
- **AI**: Google Gemini or OpenAI (configured via env vars).
