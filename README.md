# TokenScope

A small local LLM inference benchmark studio. Compare repeated generation runs using time to first token, evaluation throughput and token counts.

## Run

Requires Node.js 20 or later.

```bash
npm start
```

Open http://127.0.0.1:3000. The default simulated demo works without a model. Use the PORT environment variable to change the port.

## Measure a real model

1. Install and start Ollama from its official distribution.
2. Pull a model using Ollama, for example `ollama pull llama3.2`.
3. Select Local Ollama in TokenScope and choose an installed model.
4. Enter a prompt and run the benchmark.

The local server connects to Ollama at 127.0.0.1:11434. Generation is capped at 128 tokens with temperature 0. Results remain in the current browser session.

## Measurements

- First token latency measures elapsed wall time from the browser request until the first non-empty response chunk.
- Throughput is Ollama's eval_count divided by eval_duration in seconds.
- The summary averages per-run throughput and first-token latency and sums token counts.
- Demo mode generates synthetic output and simulated metrics. It does not run an LLM.

Cold model loading and other machine activity can affect latency. Compare runs under similar conditions and account for warm-up when interpreting results.

## Tests

```bash
npm test
```

Tests cover NDJSON chunk parsing, metric conversion and summary aggregation. Live inference requires an installed Ollama model.

## Structure

```text
server.mjs         Local HTTP server and Ollama integration
src/app.mjs        Benchmark interface and streaming client
src/metrics.mjs    Stream parsing and metrics
tests/             Automated tests
```
