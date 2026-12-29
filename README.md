# Pulseboard API

This is the backend I built for Pulseboard, my Hatchdev Docker and deployment assessment. It creates polls, records votes, and returns the totals shown in the frontend.

[API health check](https://pulseboard-api-k8gv.onrender.com/health) · [Frontend repository](https://github.com/Debbybaks/pulseboard-web)

## API

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/health` | Check that the service is running |
| GET | `/polls` | List polls and vote counts |
| POST | `/polls` | Create a poll with two to four options |
| POST | `/polls/:id/votes` | Record a selected option |

The frontend sends an `X-Voter` browser ID. The API rejects a second vote for the same poll from that ID. The CORS allowlist is set by `FRONTEND_ORIGIN` and restricts browser access to the configured frontend. It does not authenticate callers.

## Run and deploy

Run `npm start` with Node.js 22 or later. By default the API listens on port 10000 and allows `http://localhost:5173`.

I deployed the API as a Docker web service on Render using the Dockerfile in this repository. Set `FRONTEND_ORIGIN` to the Vercel frontend’s exact HTTPS origin and use `/health` as the health-check path. Render supplies `PORT`.

The service stores polls in a JSON file at `DATA_FILE`. The free Render instance uses temporary storage, so polls can reset when the instance is replaced. Run a single instance when using the file store.

**Deborah Oluwatosin Bakare** · [Debbybaks](https://github.com/Debbybaks)
