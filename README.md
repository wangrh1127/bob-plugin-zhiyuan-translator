# 致远一号翻译 · Bob 插件

在 Mac 上用上海交通大学的本地大模型翻译、润色、对话或自定义提示词。

**[下载 v1.1.0](https://github.com/wangrh1127/bob-plugin-zhiyuan-translator/releases/download/v1.1.0/zhiyuan-translator-v1.1.0.bobplugin)** · [交大 API 指南](https://claw.sjtu.edu.cn/guide/sjtu-api/) · [用量查询](https://aic.sjtu.edu.cn/top)

## 开始使用

1. 在[交我办](https://my.sjtu.edu.cn/)搜索「致远一号」并申请 API Key。
2. 安装 [Bob](https://bobtranslate.com/)，双击下载的 `.bobplugin` 文件。
3. 在 Bob 翻译服务中启用「致远一号翻译」，填入 API Key 即可。

默认使用 **DeepSeek V4 Flash 常规模式**，也可选择思考模式或 **Qwen3.8-27B**。自定义模型名优先于菜单，切换模型前请清空该项。

## 常用指令

| 在 Bob 输入 | 功能 |
| --- | --- |
| `#models` | 查询密钥可用的模型 ID |
| `#mode` / `#switch` | 查看或切换模式 |
| `#clear` | 清空对话历史 |
| `#reset` | 清空历史并恢复 Bob 中选择的模式 |

文本会发送至交大 API。对话模式会附带历史消息，请勿在翻译框内输入密钥。
