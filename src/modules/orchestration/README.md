# orchestration module

**Responsibility:** Scheduling, delegation, retries and concurrency.

**Status:** Implemented. Executor unit tested; database paths not yet verified

`plan.ts`, `executor.ts`: one bounded step per call, STOP re-checked after claiming a step, late results rejected atomically. Automatic retries are not implemented because built-in agents are deterministic.
