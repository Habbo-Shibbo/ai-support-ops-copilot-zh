# Traffic Imbalance Troubleshooting

Traffic allocation in an A/B test is probabilistic, not perfectly even at every moment. Small samples can produce visible 60/40 or 55/45 splits without indicating a bug.

Recommended triage:

1. Check whether the observed split is statistically significant with a chi-square goodness-of-fit test.
2. Check whether audience filters, targeting rules, or mid-test changes explain the split.
3. If the imbalance is statistically significant and no configuration reason is found, escalate to engineering.

