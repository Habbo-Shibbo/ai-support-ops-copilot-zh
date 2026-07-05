// Listens to #customer-dm-demo via Slack Socket Mode and feeds messages into
// the same /tickets pipeline used by send-ticket.js — this is the "customer
// types in Slack instead of CLI" front door.
import { App } from '@slack/bolt';

const app = new App({
  token: process.env.SLACK_BOT_TOKEN,
  appToken: process.env.SLACK_APP_TOKEN,
  socketMode: true,
});

app.error(async (error) => {
  console.error('Bolt app error:', error);
});

const port = process.env.PORT || 4310;

// In-memory only: remembers the symptom description from a message that
// couldn't be resolved yet, so a follow-up reply like "lunaria-skincare"
// (just the missing store name) gets combined with the original complaint
// instead of being treated as a brand-new, context-free ticket.
const pendingByThread = new Map();

app.message(async ({ message, say }) => {
  // Ignore our own webhook-posted replies and any other bot/system messages —
  // without this, the bot would reply to its own reply forever.
  if (message.subtype || message.bot_id) return;

  const threadKey = `${message.channel}:${message.user}`;
  const pending = pendingByThread.get(threadKey);
  const ticketText = pending ? `${pending} ${message.text}` : message.text;

  try {
    const res = await fetch(`http://localhost:${port}/tickets`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ticketText }),
    });
    const body = await res.json();

    if (res.status === 404 && body.error === 'unresolved') {
      pendingByThread.set(threadKey, ticketText);
      await say(body.message);
      return;
    }
    if (res.status === 409 && body.error === 'ambiguous') {
      pendingByThread.set(threadKey, ticketText);
      await say(body.message);
      return;
    }
    if (!res.ok) {
      await say(`Sorry, couldn't process that: ${body.error}`);
      return;
    }
    // Resolved — clear any pending context for this thread.
    pendingByThread.delete(threadKey);
    // server.js already posts the customer-facing reply to this channel via
    // SLACK_CUSTOMER_WEBHOOK_URL, so we don't say() it again here.
    console.log(`Processed ticket #${body.ticketId} for ${body.resolvedExperimentId}: ${body.diagnosis.rootCause}`);
  } catch (err) {
    await say(`Internal error while processing ticket: ${err.message}`);
  }
});

(async () => {
  await app.start();
  console.log('Slack listener running in Socket Mode — watching for messages in channels the bot has joined.');
})();
