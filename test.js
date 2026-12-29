// Run with Node.js 18+. All Bob APIs and the SJTU endpoint are mocked.
const assert = require("node:assert/strict");
const test = require("node:test");
const plugin = require("./src/main.js");
const info = require("./src/info.json");
const base = "https://models.sjtu.edu.cn/api/v1";
const mockKey = "not-a-real-key";
const files = new Map();
let requests, response;

global.$file = {
    exists: path => files.has(path),
    read: path => ({ toUTF8: () => files.get(path) }),
    write: ({path, data}) => files.set(path, data),
    delete: path => files.delete(path)
};
global.$data = { fromUTF8: data => data };
global.$http = {
    request: async opts => {
        requests.push(opts);
        if (response instanceof Error) throw response;
        return response;
    }
};

test.beforeEach(() => {
    files.clear();
    requests = [];
    response = { response: { statusCode: 200 }, data: {
        choices: [{ message: { content: "A\r\nB", reasoning_content: "internal" }, finish_reason: "stop" }]
    }};
    global.$option = Object.fromEntries(info.options.map(o => [o.identifier, o.defaultValue]));
    $option.api_key = "  " + mockKey + " ";
});

async function query(text = "你好", detectTo = "en") {
    const calls = [];
    await plugin.translate({text, detectFrom: "zh-Hans", detectTo}, result => calls.push(result));
    assert.equal(calls.length, 1);
    assert.ok(!JSON.stringify(calls).includes(mockKey));
    return calls[0];
}

test("OpenAI-compatible request and configured IDs", async () => {
    const ids = info.options.find(o => o.identifier === "model").menuValues.map(o => o.value);
    assert.deepEqual(ids, ["deepseek-chat", "deepseek-reasoner", "qwen", "qwen3.8-27b"]);
    for (const model of ids) {
        $option.model = model;
        assert.deepEqual((await query()).result.toParagraphs, ["A", "B"]);
        const {url, method, header, body} = requests.at(-1);
        assert.equal(url, base + "/chat/completions");
        assert.equal(method, "POST");
        assert.equal(header.Authorization, "Bearer " + mockKey);
        assert.equal(header["Content-Type"], "application/json");
        assert.equal(body.model, model);
        assert.equal(body.max_tokens, 4096);
        assert.equal(body.stream, false);
        assert.match(body.messages[0].content, /EN/);
        assert.deepEqual(body.messages[1], {role:"user", content:"你好"});
    }
});

test("legacy options, explicit model and token setting", async () => {
    for (const [old, expected] of [["qwen3vl","qwen"],["qwen3coder","qwen"],["glm-5","deepseek-chat"],["minimax","deepseek-chat"],["deepseek-v3.2","deepseek-chat"]]) {
        $option.model = old;
        await query();
        assert.equal(requests.at(-1).body.model, expected);
    }
    Object.assign($option, {api_key:"Bearer " + mockKey, custom_model_name:" custom-id ", max_tokens:"8192"});
    await query();
    const req = requests.at(-1);
    assert.equal(req.body.model, "custom-id");
    assert.equal(req.body.max_tokens, 8192);
    assert.equal(req.header.Authorization, "Bearer " + mockKey);
});

test("model discovery does not send text or history", async () => {
    $option.mode = "conversation";
    response = { data: { data: [{id:"qwen"}, {id:"deepseek-chat"}] } };
    for (const cmd of ["#models", "#模型"]) {
        assert.deepEqual((await query(cmd)).result.toParagraphs.slice(-2), ["qwen","deepseek-chat"]);
        const req = requests.at(-1);
        assert.equal(req.method, "GET");
        assert.equal(req.url, base + "/models");
        assert.equal(req.body, undefined);
        assert.equal(req.header.Authorization, "Bearer " + mockKey);
    }
    assert.equal(files.size, 0);
});

test("conversation retains only final answers and can be cleared", async () => {
    $option.mode = "conversation";
    $option.model = "deepseek-reasoner";
    await query();
    await query("再见");
    assert.deepEqual(requests[1].body.messages, [{role:"user", content:"你好"}, {role:"assistant",content:"A\r\nB"}, {role:"user",content:"再见"}]);
    assert.ok(!files.get("$sandbox/history.txt").includes("internal"));
    await query("#clear");
    assert.equal(files.size, 0);
});

test("mode selection, polishing, custom prompt and reset", async () => {
    $option.mode = "polishing";
    $option.prompt = "Summarize";
    assert.match((await query("#mode")).result.toParagraphs[0], /润色/);
    await query();
    assert.match(requests[0].body.messages[0].content, /润色/);
    await query("#switch");
    await query();
    assert.deepEqual(requests[1].body.messages[0], {role:"system",content:"Summarize"});
    await query("#reset");
    assert.equal(files.size, 0);
});

test("validation failures never make a request", async () => {
    assert.equal((await query("  ")).error.type, "param");
    assert.equal((await query("a","not-supported")).error.type, "unsupportedLanguage");
    $option.api_key = " ";
    assert.equal((await query()).error.type, "secretKey");
    assert.equal((await query("#models")).error.type, "secretKey");
    assert.equal(requests.length, 0);
});

test("HTTP failures and rejected requests produce a single safe error", async () => {
    for (const [statusCode, expected] of [[401,/密钥/],[403,/权限/],[429,/额度/],[400,/#models/],[503,/503/]]) {
        response = {response:{statusCode}, data:{error:{message:mockKey}}};
        assert.match((await query()).error.message, expected);
    }
    response = new Error(mockKey);
    assert.equal((await query()).error.type, "network");
    response = {error:{message:mockKey}};
    assert.equal((await query()).error.type, "network");
});

test("missing, reasoning-only and truncated responses do not enter history", async () => {
    $option.mode = "conversation";
    for (const choice of [null, {message:{reasoning_content:"internal"}}, {message:{content:"partial"},finish_reason:"length"}]) {
        response = {data:{choices:[choice]}};
        assert.ok((await query()).error);
    }
    assert.equal(files.size, 0);
});
