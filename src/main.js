const config = require('./config.js');
const utils = require('./utils.js');
const chat = require('./chat.js');

function supportLanguages() {
    return config.supportedLanguages.map(([standardLang]) => standardLang);
}

async function run(query) {
    const text = query.text || "";
    if (!text.trim()) {
        return { error: { type: "param", message: "请输入要处理的文本。" } };
    }

    const command = text.trim();
    let output = utils.getDirectiveResult(command);
    if (command === "#models" || command === "#模型") {
        output = await chat.listModels();
    } else if (!output) {
        const target = utils.langMap.get(query.detectTo);
        if (!target) {
            return { error: { type: "unsupportedLanguage", message: "不支持该目标语言。" } };
        }
        output = await chat.translate(target, text);
    }
    return {
        result: {
            from: query.detectFrom,
            to: query.detectTo,
            toParagraphs: output.split(/\r?\n/)
        }
    };
}

function translate(query, completion) {
    // One completion per query. Never forward request headers or raw errors to Bob.
    return run(query).then(completion, error => completion({
        error: error && error.bobError || { type: "unknown", message: "插件处理失败，请检查配置或清空对话记录后重试。" }
    }));
}

exports.supportLanguages = supportLanguages;
exports.translate = translate;
