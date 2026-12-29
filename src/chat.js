const file = require("./file.js");
const baseURL = "https://models.sjtu.edu.cn/api/v1";

function fail(type, message) {
    const error = new Error(message);
    error.bobError = { type, message };
    throw error;
}

function selectedModel() {
    const custom = ($option.custom_model_name || "").trim();
    if (custom) return custom;
    // Bob can retain a menu value from 1.0.0 after an upgrade.
    switch ($option.model) {
        case "qwen3vl":
        case "qwen3coder":
            return "qwen";
        case "deepseek-reasoner":
        case "qwen":
        case "qwen3.8-27b":
            return $option.model;
        default:
            return "deepseek-chat";
    }
}

function httpError(status) {
    switch (status) {
        case 401:
            fail("secretKey", "API Key 无效或已过期，请检查交我办发放的密钥。");
            break;
        case 403:
            fail("network", "访问被拒绝，请核对 API Key 的权限与可用模型。");
            break;
        case 429:
            fail("network", "请求过于频繁或额度不足，请稍后重试，或在 aic.sjtu.edu.cn/top 查看用量。");
            break;
        case 400:
        case 404:
        case 422:
            fail("param", "请求参数有误，请用 #models 核对模型 ID，并检查文本长度和输出上限。");
            break;
        default:
            fail("network", status ? "交大 API 请求失败（HTTP " + status + "），请稍后重试。" :
                "交大 API 请求失败，请检查网络或稍后重试。");
    }
}

async function request(path, body) {
    const key = ($option.api_key || "").trim().replace(/^Bearer\s+/i, "");
    if (!key || /\s/.test(key)) fail("secretKey", "请在 Bob 插件设置中填写有效的致远一号 API Key。");
    const options = {
        url: baseURL + path,
        method: body ? "POST" : "GET",
        header: { Accept: "application/json", Authorization: "Bearer " + key },
        timeout: body ? 600 : 30
    };
    if (body) {
        options.header["Content-Type"] = "application/json";
        options.body = body;
    }

    let resp;
    try {
        resp = await $http.request(options);
    } catch (e) {
        httpError(e && e.response && e.response.statusCode);
    }
    const status = resp && resp.response && resp.response.statusCode;
    if (!resp || resp.error || (status && status !== 200)) httpError(status);
    const data = resp.data;
    if (!data || typeof data !== "object") fail("unknown", "交大 API 未返回有效的 JSON。");
    if (data.error) httpError(Number(data.error.code) || 0);
    return data;
}

async function listModels() {
    const data = await request("/models");
    const ids = Array.isArray(data.data) ? data.data
        .filter(item => item && typeof item.id === "string" && item.id.trim())
        .map(item => item.id) : [];
    if (!ids.length) fail("unknown", "没有查到可用模型，请检查密钥权限。");
    return "当前调用：" + selectedModel() + "\n可用模型 ID：\n" + ids.join("\n");
}

async function translate(target, text) {
    const mode = file.readFile().mode || $option.mode || "translate";
    let messages = [];
    if (mode === "translate") {
        messages.push({ role: "system", content: "Translate the user text into " + target +
            ". Return only the translation, preserving formatting." });
    } else if (mode === "polishing") {
        messages.push({ role: "system", content: "请润色用户的文字，保持原意和原语言，只返回润色后的内容。" });
    } else if (mode === "custom_prompt" && $option.prompt) {
        messages.push({ role: "system", content: $option.prompt });
    } else if (mode === "conversation") {
        messages = file.readFile(file.historyFileName);
    }
    messages.push({ role: "user", content: text });
    const limit = Number($option.max_tokens);
    const data = await request("/chat/completions", {
        model: selectedModel(),
        messages,
        stream: false,
        max_tokens: [1024, 4096, 8192, 16384].includes(limit) ? limit : 4096
    });
    const choice = data.choices && data.choices[0];
    // The reasoning model returns reasoning_content separately. Keep only its final answer.
    const content = choice && choice.message && choice.message.content;
    if (choice && choice.finish_reason === "length") {
        fail("param", "输出已截断，请调高最大输出 Token，或分段处理文本。");
    }
    if (typeof content !== "string" || !content.trim()) {
        fail("unknown", "模型未返回正文，请调高输出上限或切换常规模式。");
    }
    if (mode === "conversation") {
        file.writeFile({
            value: messages.concat([{ role: "assistant", content }]),
            fileName: file.historyFileName
        });
    }
    return content;
}

exports.translate = translate;
exports.listModels = listModels;
