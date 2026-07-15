# FindIt.AI - Intelligent Lost & Found Platform

FindIt.AI is an AI-powered lost and found platform that matches user reports in real-time. It compares semantic details (category, title, descriptions, locations) using the Gemini 1.5 Flash API (with local lexical text similarity fallback).

## Monorepo Structure

- `/client` - React + Vite frontend application (Styling: Vanilla CSS, deployed to Vercel).
- `/server` - Express + Mongoose API backend (deployed to Render).

## Setup Instructions

### Prerequisites
- Node.js (v18+)
- MongoDB running locally or a MongoDB Atlas URI

### Configuration
1. Create a `.env` file in the root directory (based on `.env.example`).
2. Add your database connection string and Gemini API key:
   ```env
   PORT=5000
   MONGODB_URI=mongodb://127.0.0.1:27017/findit_ai
   JWT_SECRET=super_secret_hackathon_token_key_987654321
   GEMINI_API_KEY=your_google_gemini_api_key_here
   
   VITE_API_URL=http://localhost:5000/api
   ```
3. Create a `.env` or configuration copy inside `/server` if needed, or simply run from root.

### Installing Dependencies
Install dependencies for all workspaces:
```bash
npm run install:all
```

### Running the Application Locally
Run both client and server concurrently:
```bash
npm run dev
```
- Client runs on: [http://localhost:5173](http://localhost:5173)
- API Backend runs on: [http://localhost:5000](http://localhost:5000)

- Architecture

                USER

                  |
                  |
             Landing Page
                  |
                  |
         -----------------------
         |                     |
     User Login            Admin Login
         |                     |
         |                     |
      Dashboard          Operations Center
         |                     |
         |                     |
    Report Lost Item      Analytics
         |                Reports
         |                Users
      AI Matching         Recovery Rate
         |                Emergency Cases
         |
      Claim Request
         |
      Secure Chat
         |
      Handover
         |
    Mark as Recovered
         |
      Reward System
         |
     Recovery Timeline
         |
     Successfully Returned
         |
      MongoDB Atlas
         |
      Cloudinary Storage

## Deployment

- **Frontend (Vercel)**: Point Vercel to this repository. The root-level `vercel.json` will automatically build the React app and deploy it.
- **Backend (Render)**: Deploy as a Render Blueprint using the root `render.yaml` or create a new Web Service pointing to `server/server.js` with build command `npm install --prefix server` and start command `node server/server.js`.
