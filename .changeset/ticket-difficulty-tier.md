---
"mattpocock-skills": minor
---

`to-tickets` now gives each ticket a difficulty tier (`routine`, `standard` or `hard`), shown in its quiz, and `implement-spec` picks each implementer's model from it: haiku for `routine` tickets built `direct`, sonnet for `standard`, opus for `hard`. A failed implementer is retried once a tier up, and naming a model for the run overrides the tiers.
