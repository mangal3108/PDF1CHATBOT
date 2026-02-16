# Deployment Guide (Render)

This guide will help you deploy your PDF Chatbot to [Render](https://render.com), a cloud platform with a generous free tier.

## Prerequisites

1.  **GitHub Account**: You need a GitHub account to deploy from.
2.  **Render Account**: Sign up at [render.com](https://render.com).

## Step 1: Push Code to GitHub

Ensure your code (including the `dist` folder) is pushed to a GitHub repository.

## Step 2: Deploy on Render

1.  Log in to your [Render Dashboard](https://dashboard.render.com).
2.  Click **New +** and select **Web Service**.
3.  Connect your GitHub account if you haven't already.
4.  Search for your repository (`pdf-chatbot`) and click **Connect**.
5.  Render will automatically detect the settings from `render.yaml` if you pushed it. If not, safeguard the following settings:
    *   **Name**: `pdf-chatbot` (or any name you like)
    *   **Runtime**: `Node`
    *   **Build Command**: `npm install`
    *   **Start Command**: `node app.js`
6.  Scroll down to **Environment Variables** and add:
    *   `GOOGLE_API_KEY`: Your Google Gemini API Key.
    *   `MONGO_URI`: Your MongoDB connection string (Optional, see below).

## Step 3: Persistent Database (Recommended)

**Important**: render's free tier has an "ephemeral filesystem". This means:
*   Files uploaded to `uploads/` will disappear when the app restarts (which happens frequently on free tier).
*   Data in `database.json` will be reset.

To fix this:
1.  **Database**: Use a free MongoDB Atlas cluster.
    *   Create a cluster at [mongodb.com/atlas](https://www.mongodb.com/atlas).
    *   Get the connection string (SRV URI).
    *   Add it as `MONGO_URI` in Render's Environment Variables.
2.  **File Uploads**: For a production app, you would typically use Amazon S3 or similar cloud storage. For this demo, just be aware that uploaded PDFs will be temporary.

## Step 4: Access Your App

Once deployment finishes, Render will give you a URL (e.g., `https://pdf-chatbot.onrender.com`). Click it to use your app!
