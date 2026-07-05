#!/usr/bin/env node
// Usage: node send-ticket.js <experimentId> "<ticket text>"
// Example: node send-ticket.js exp_101 "my 50/50 split looks like 55/45, is this broken?"

const [experimentId, ticketText] = process.argv.slice(2);

if (!experimentId || !ticketText) {
  console.error('Usage: node send-ticket.js <experimentId> "<ticket text>"');
  console.error('Known demo experiments: exp_101 exp_102 exp_103 exp_104 exp_105 exp_106');
  process.exit(1);
}

const port = process.env.PORT || 4310;
const res = await fetch(`http://localhost:${port}/tickets`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ experimentId, ticketText }),
});

const body = await res.json();
if (!res.ok) {
  console.error('Error:', body.error);
  process.exit(1);
}

console.log('\n=== Diagnosis ===');
console.log('Root cause:     ', body.diagnosis.rootCause);
console.log('Escalated:      ', body.escalated);
console.log('Summary:        ', body.diagnosis.summary);
if (body.diagnosis.srm) {
  console.log('SRM stat:       ', `chi2=${body.diagnosis.srm.statistic.toFixed(3)} p=${body.diagnosis.srm.pValue.toFixed(6)}`);
}
if (body.diagnosis.citedArticle) {
  console.log('Cited doc:      ', body.diagnosis.citedArticle.title);
}
console.log('Cache hit:      ', body.cacheHit);
console.log('Sent to customer Slack channel:', body.customerDelivery.posted, body.customerDelivery.reason ?? '');
if (body.escalated) {
  console.log('Sent to engineering Slack channel:', body.escalation.posted, body.escalation.reason ?? '');
}
console.log('\n=== Draft reply to customer ===\n');
console.log(body.replyDraft);
console.log(`\n(ticket #${body.ticketId} logged)\n`);
