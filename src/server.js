import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { diagnose } from './lib/diagnose.js';
import { getExperiment, findExperimentByHint, logTicket, rootCauseFrequency, summaryStats, recentTickets } from './lib/db.js';
import { draftReply } from './lib/reply.js';
import { cachedReply } from './lib/cache.js';
import { postEscalation, postCustomerReply, postUpsellAlert } from './lib/slack.js';
import { detectUpsellSignal } from './lib/upsell.js';
import { classifyTicket } from './lib/classify.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const app = express();
app.use(express.json());

// ---- Live event stream for the mission-control dashboard -------------------
// Plain SSE instead of websockets: one-directional, survives proxies, and the
// dashboard is the only consumer. Each processed ticket is broadcast so the
// wall display updates the moment the Slack reply lands.
const sseClients = new Set();

app.get('/events', (req, res) => {
  res.set({
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache',
    Connection: 'keep-alive',
  });
  res.flushHeaders();
  res.write('retry: 2000\n\n');
  sseClients.add(res);
  req.on('close', () => sseClients.delete(res));
});

function broadcast(event) {
  const payload = `data: ${JSON.stringify(event)}\n\n`;
  for (const client of sseClients) client.write(payload);
}

// Keep-alive comment every 25s so idle demo minutes don't drop the stream.
setInterval(() => {
  for (const client of sseClients) client.write(': ping\n\n');
}, 25_000).unref();

// ---- Ticket pipeline --------------------------------------------------------

app.post('/tickets', async (req, res) => {
  const startedAt = Date.now();
  const { experimentId, ticketText } = req.body;
  if (!ticketText) {
    return res.status(400).json({ error: 'ticketText is required' });
  }

  // experimentId is optional now — if the caller doesn't already know it
  // (e.g. a customer just typing in Slack), resolve it from the ticket text
  // the same way a logged-in support widget would resolve it from session,
  // just simulated via store-name/test-type mentions instead of a real login.
  let experiment;
  if (experimentId) {
    experiment = await getExperiment(experimentId);
    if (!experiment) {
      return res.status(404).json({ error: `unknown experiment: ${experimentId}` });
    }
  } else {
    const found = await findExperimentByHint(ticketText);
    if (!found) {
      return res.status(404).json({
        error: 'unresolved',
        message: "Couldn't tell which store/experiment this is about — please mention your store name or test type (price/shipping/theme/template/checkout).",
      });
    }
    if (found.ambiguous) {
      return res.status(409).json({
        error: 'ambiguous',
        message: `Found multiple matching experiments: ${found.ambiguous.map((e) => `${e.store_name} (${e.test_type})`).join(', ')}. Please mention your store name to disambiguate.`,
      });
    }
    experiment = found;
  }

  // Run revenue-signal detection independently of the technical diagnosis —
  // a real bug and an upsell hint can coexist in one message.
  const upsell = detectUpsellSignal(ticketText, experiment);

  // Classify once up front and feed the result into diagnose(), instead of
  // letting diagnose classify internally. This exists because the eval
  // harness caught a false resolution: a customer asking "do you offer
  // priority support?" on a store whose WebPixel happened to be disabled got
  // a "your tracking is off" reply — the telemetry branches fire before any
  // reading of what the customer actually asked. Knowing the category out
  // here lets us route pure feature questions to the upsell path.
  const category = await classifyTicket(ticketText);

  let diagnosis = await diagnose(experiment, ticketText, async () => category);

  // A feature-availability question isn't a symptom report. If an upsell
  // signal explains the message and the text carries no technical complaint
  // (category 'other') — or nothing matched at all — answer the question the
  // customer actually asked instead of escalating a non-bug to engineering.
  if (upsell && (diagnosis.rootCause === 'unclassified' || category === 'other')) {
    diagnosis = {
      rootCause: 'upsell_opportunity',
      summary: `Customer asked about ${upsell.trigger.replace('feature_request:', '').replace(/_/g, ' ')} — available on the ${upsell.toTier} plan (they're on ${upsell.fromTier}). Expansion signal worth +$${upsell.arrDelta.toLocaleString()}/yr ARR.`,
      citedArticle: null,
      customerCanFixThemselves: true,
      escalate: false,
      upsell,
    };
  }

  const { reply, cacheHit } = await cachedReply(
    [experiment.id, diagnosis.rootCause, ticketText],
    () => draftReply({ experiment, ticketText, diagnosis, upsell })
  );

  const responseMs = Date.now() - startedAt;

  const logged = await logTicket({
    experimentId: experiment.id,
    ticketText,
    rootCause: diagnosis.rootCause,
    escalated: diagnosis.escalate,
    diagnosis,
    replyDraft: reply,
    responseMs,
    upsell,
  });

  const customerDelivery = await postCustomerReply({
    experiment,
    ticketText,
    replyDraft: reply,
    ticketId: logged.id,
  });

  let escalation = { posted: false };
  if (diagnosis.escalate) {
    escalation = await postEscalation({ experiment, ticketText, diagnosis, ticketId: logged.id });
  }

  let upsellAlert = { posted: false };
  if (upsell) {
    upsellAlert = await postUpsellAlert({ experiment, ticketText, upsell, ticketId: logged.id });
  }

  broadcast({
    type: 'ticket',
    ticketId: logged.id,
    createdAt: logged.created_at,
    store: experiment.store_name,
    planTier: experiment.plan_tier,
    experimentId: experiment.id,
    ticketText,
    rootCause: diagnosis.rootCause,
    escalated: diagnosis.escalate,
    upsell,
    responseMs,
    cacheHit,
  });

  res.json({
    ticketId: logged.id,
    resolvedExperimentId: experiment.id,
    diagnosis,
    replyDraft: reply,
    cacheHit,
    escalated: diagnosis.escalate,
    upsell,
    responseMs,
    customerDelivery,
    escalation,
    upsellAlert,
  });
});

// ---- Dashboard + stats ------------------------------------------------------

app.get('/stats/root-causes', async (req, res) => {
  res.json(await rootCauseFrequency(Number(req.query.days) || 30));
});

app.get('/stats/summary', async (req, res) => {
  res.json(await summaryStats(Number(req.query.days) || 30));
});

app.get('/tickets/recent', async (req, res) => {
  res.json(await recentTickets(Number(req.query.limit) || 25));
});

app.get('/dashboard', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'dashboard.html'));
});

const port = process.env.PORT || 4310;
app.listen(port, () => console.log(`support-copilot listening on :${port} — dashboard at http://localhost:${port}/dashboard`));
