import { test } from "node:test";
import assert from "node:assert/strict";
import { cohereReply, isCohereConfigured } from "../cohere.js";

const messages = [{ role: "user", content: "How does Mentor Token work?" }];

test("Cohere configuration, request format and response validation", async t => {
  const originalKey = process.env.COHERE_API_KEY;
  const originalModel = process.env.COHERE_MODEL;
  let response;
  const requests = [];
  t.mock.method(globalThis, "fetch", async (url, options) => {
    requests.push({ url, options });
    if (response instanceof Error) throw response;
    return response;
  });
  try {
    process.env.COHERE_API_KEY = "   ";
    assert.equal(isCohereConfigured(), false);
    await assert.rejects(cohereReply(messages), { code: "COHERE_NOT_CONFIGURED", status: 503 });
    assert.equal(requests.length, 0);

    process.env.COHERE_API_KEY = " test-secret ";
    process.env.COHERE_MODEL = " custom-model ";
    response = Response.json({ message: { content: [{ type: "text", text: "First" }, { type: "tool_call" }, { type: "text", text: "Second" }] } });
    assert.equal(await cohereReply(messages), "First\nSecond");
    assert.equal(requests[0].url, "https://api.cohere.com/v2/chat");
    assert.equal(requests[0].options.headers.Authorization, "Bearer test-secret");
    assert.deepEqual(JSON.parse(requests[0].options.body), { model: "custom-model", stream: false, max_tokens: 500, messages });
    assert.ok(requests[0].options.signal instanceof AbortSignal);

    for (const body of [{}, { message: { content: "unexpected" } }, { message: { content: [{ type: "text", text: " " }] } }]) {
      response = Response.json(body);
      await assert.rejects(cohereReply(messages), { code: "COHERE_UNAVAILABLE", status: 502 });
    }
    for (const [providerStatus, code, status] of [[401, "COHERE_INVALID_KEY", 503], [403, "COHERE_INVALID_KEY", 503], [402, "COHERE_BILLING_LIMIT", 503], [404, "COHERE_MODEL_UNAVAILABLE", 503], [429, "COHERE_RATE_LIMIT", 429], [500, "COHERE_UNAVAILABLE", 502]]) {
      response = Response.json({ message: "sensitive provider diagnostic" }, { status: providerStatus });
      await assert.rejects(cohereReply(messages), error => {
        assert.equal(error.code, code);
        assert.equal(error.status, status);
        assert.ok(!error.message.includes("sensitive"));
        return true;
      });
    }
    response = new DOMException("timed out", "TimeoutError");
    await assert.rejects(cohereReply(messages), { code: "COHERE_TIMEOUT", status: 504 });
    response = new Error("private network diagnostic");
    await assert.rejects(cohereReply(messages), { code: "COHERE_UNAVAILABLE", status: 502 });
  } finally {
    if (originalKey === undefined) delete process.env.COHERE_API_KEY; else process.env.COHERE_API_KEY = originalKey;
    if (originalModel === undefined) delete process.env.COHERE_MODEL; else process.env.COHERE_MODEL = originalModel;
  }
});
