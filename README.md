# Pulseboard API

Run `npm start` with Node.js 22 or later. The default API URL is http://localhost:10000 and the default allowed browser origin is http://localhost:5173.

For Render, create a Docker web service connected to the backend repository. Set `FRONTEND_ORIGIN` to the exact HTTPS origin of the Vercel frontend. Use `/health` as the health-check path. Render provides `PORT`. The JSON file is stored at `DATA_FILE`. A persistent disk is required to preserve polls and votes across service replacement. Use a single service instance with the file store.

Set the frontend's `config.js` to the public Render HTTPS URL before deploying it on Vercel. Vote tracking is per browser ID. CORS restricts browser reads to the configured frontend and does not authenticate callers.

## Project maintainer and sole contributor

[Deborah Oluwatosin Bakare](https://github.com/Debbybaks)
