import { createServer } from "node:http";
import { randomUUID } from "node:crypto";
import { mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";

const frontend = new URL(process.env.FRONTEND_ORIGIN ?? "http://localhost:5173").origin;
const file = process.env.DATA_FILE ?? "./data/polls.json";
const seed = {
  id: "campus-hours",
  question: "What would make campus life better?",
  options: ["Longer library hours", "More study spaces", "Better campus Wi-Fi", "Cheaper meals"],
  votes: {},
};

let polls;
try {
  polls = JSON.parse(readFileSync(file, "utf8"));
} catch (error) {
  if (error.code !== "ENOENT") throw error;
  polls = [seed];
}

function save(next) {
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file + ".tmp", JSON.stringify(next));
  renameSync(file + ".tmp", file);
  polls = next;
}

function publicPoll({ votes, ...poll }, voter) {
  return {
    ...poll,
    counts: poll.options.map((_, index) => Object.values(votes).filter(vote => vote === index).length),
    selected: Object.hasOwn(votes, voter) ? votes[voter] : null,
  };
}

async function readBody(request) {
  let body = "";
  for await (const chunk of request) {
    body += chunk;
    if (body.length > 8192) throw new Error("Request too large.");
  }
  return JSON.parse(body);
}

createServer(async (request, response) => {
  const send = (status, payload) => {
    response.writeHead(status, { "Content-Type": "application/json", "Cache-Control": "no-store" });
    response.end(JSON.stringify(payload));
  };
  const origin = request.headers.origin;
  response.setHeader("Vary", "Origin");
  if (origin && origin !== frontend) return send(403, { error: "Origin is not allowed." });
  if (origin === frontend) {
    response.setHeader("Access-Control-Allow-Origin", frontend);
    response.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
    response.setHeader("Access-Control-Allow-Headers", "Content-Type, X-Voter");
  }
  if (request.method === "OPTIONS") {
    response.writeHead(204);
    return response.end();
  }

  const path = new URL(request.url, "http://localhost").pathname;
  const voter = request.headers["x-voter"];
  if (path === "/health" && request.method === "GET") return send(200, { ok: true });
  if (path === "/polls" && request.method === "GET") return send(200, polls.map(poll => publicPoll(poll, voter)));
  if (request.method !== "POST") return send(404, { error: "Route not found." });
  if (typeof voter !== "string" || !/^[a-f0-9-]{36}$/i.test(voter)) {
    return send(400, { error: "A valid browser voter ID is required." });
  }
  let body;
  try {
    body = await readBody(request);
  } catch {
    return send(400, { error: "Send a valid JSON request under 8 KB." });
  }
  if (!body || typeof body !== "object" || Array.isArray(body)) return send(400, { error: "Send a JSON object." });

  try {
    if (path === "/polls") {
      const question = typeof body.question === "string" ? body.question.trim() : "";
      const options = Array.isArray(body.options) && body.options.every(option => typeof option === "string")
        ? body.options.map(option => option.trim()) : [];
      if (question.length < 5 || question.length > 120 || options.length < 2 || options.length > 4
        || options.some(option => !option || option.length > 60)
        || new Set(options.map(option => option.toLowerCase())).size !== options.length) {
        return send(400, { error: "Enter a 5–120 character question and two to four distinct options." });
      }
      const poll = { id: randomUUID(), question, options, votes: {} };
      save([poll, ...polls]);
      return send(201, publicPoll(poll, voter));
    }

    const match = /^\/polls\/([a-z0-9-]+)\/votes$/.exec(path);
    const poll = match && polls.find(item => item.id === match[1]);
    if (!poll) return send(404, { error: "Poll not found." });
    if (!Number.isInteger(body.option) || body.option < 0 || body.option >= poll.options.length) {
      return send(400, { error: "Select a valid option." });
    }
    if (Object.hasOwn(poll.votes, voter)) return send(409, { error: "This browser has already voted." });
    const updated = { ...poll, votes: { ...poll.votes, [voter]: body.option } };
    save(polls.map(item => item.id === poll.id ? updated : item));
    return send(200, publicPoll(updated, voter));
  } catch (error) {
    console.error(error);
    return send(500, { error: "Could not save the poll. Try again." });
  }
}).listen(Number(process.env.PORT ?? 10000), "0.0.0.0");
