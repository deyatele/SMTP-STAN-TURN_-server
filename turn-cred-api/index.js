import express from "express";
import crypto from "crypto";
import { connect } from "nats";

const app = express();
const port = process.env.PORT || 3030;

const TURN_SECRET = process.env.TURN_SECRET;
const REALM = process.env.TURN_REALM;
const NATS_URL = process.env.NATS_URL;

const nc = await connect({ servers: NATS_URL });
const js = nc.jetstream();

function generateTurnCredentials(user) {
  const ttl = 600; // 10 минут
  const unixTimeStamp = Math.floor(Date.now() / 1000) + ttl;
  const username = `${unixTimeStamp}:${user}`;
  const hmac = crypto.createHmac("sha1", TURN_SECRET);
  hmac.update(username);
  const password = hmac.digest("base64");

  return {
    username,
    credential: password,
    ttl,
    urls: [
      `stun:${REALM}:3478`,
      `turn:${REALM}:3478?transport=udp`,
      `turn:${REALM}:3478?transport=tcp`,
      `turns:${REALM}:5349?transport=udp`,
      `turns:${REALM}:5349?transport=tcp`
    ]
  };
}

app.get("/turn-credentials/:user", async (req, res) => {
  const user = req.params.user || "guest";
  const creds = generateTurnCredentials(user);
  await js.publish("turn-credentials", JSON.stringify(creds));
  res.json(creds);
});

app.listen(port, () => {
  console.log(`TURN credential API running on https://${REALM}:${port}`);
});
