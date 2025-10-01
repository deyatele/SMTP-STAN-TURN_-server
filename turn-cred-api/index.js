import express from 'express';
import crypto from 'crypto';
import { connect } from 'nats';

const app = express();
const port = process.env.PORT || 3030;

const TURN_SECRET = process.env.TURN_SECRET;
const REALM = process.env.TURN_REALM;
const NATS_URL = process.env.NATS_URL || 'nats://nats:4222';

function generateTurnCredentials(user) {
  const ttl = 600; // 10 минут
  const unixTimeStamp = Math.floor(Date.now() / 1000) + ttl;
  const username = `${unixTimeStamp}:${user}`;
  const hmac = crypto.createHmac('sha1', TURN_SECRET);
  hmac.update(username);
  const password = hmac.digest('base64');

  return {
    username,
    credential: password,
    ttl,
    urls: [
      `stun:${REALM}:3478`,
      `turn:${REALM}:3478?transport=udp`,
      `turn:${REALM}:3478?transport=tcp`,
      `turns:${REALM}:5349?transport=udp`,
      `turns:${REALM}:5349?transport=tcp`,
    ],
  };
}

async function connectNATS(retries = 10, delayMs = 1000) {
  for (let i = 0; i < retries; i++) {
    try {
      const nc = await connect({ servers: NATS_URL });
      await nc.jetstreamManager(); // проверка JetStream
      console.log('Connected to NATS and JetStream ready');
      return nc.jetstream();
    } catch (err) {
      console.log(`Waiting for NATS... attempt ${i + 1}`);
      await new Promise((r) => setTimeout(r, delayMs));
    }
  }
  throw new Error('Failed to connect to NATS after multiple attempts');
}

let js;
connectNATS()
  .then((jetstream) => {
    js = jetstream;
  })
  .catch((err) => {
    console.error('NATS connection error:', err);
    process.exit(1);
  });

app.get('/turn-credentials/:user', async (req, res) => {
  if (!js) {
    return res.status(503).json({ error: 'JetStream not ready' });
  }

  const user = req.params.user || 'guest';
  const creds = generateTurnCredentials(user);

  try {
    await js.publish('turn-credentials', JSON.stringify(creds));
  } catch (err) {
    console.error('Error publishing to JetStream:', err);
  }

  res.json(creds);
});

app.listen(port, () => {
  console.log(`TURN credential API running on https://${REALM}:${port}`);
});
