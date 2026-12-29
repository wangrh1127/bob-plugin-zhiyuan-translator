# 致远一号翻译 · Bob 插件

在 macOS 的 [Bob](https://bobtranslate.com/) 中调用上海交通大学本地大模型，支持翻译、文字润色、多轮对话和自定义提示词。

**[下载 v1.1.0 安装包](https://github.com/wangrh1127/bob-plugin-zhiyuan-translator/releases/download/v1.1.0/zhiyuan-translator-v1.1.0.bobplugin)** · [版本记录](https://github.com/wangrh1127/bob-plugin-zhiyuan-translator/releases) · [交大官方 API 指南](https://claw.sjtu.edu.cn/guide/sjtu-api/)

## 安装与配置

1. 登录[交我办](https://my.sjtu.edu.cn/)，搜索「“致远一号”AI模型API申请（测试）」。通过审批后，从交我办消息或邮件中获取个人 API Key。
2. 安装 Bob，双击下载的 `.bobplugin` 文件。在 Bob 的翻译服务中添加或启用「致远一号翻译」。
3. 在 API Key 一栏填入密钥，默认使用 DeepSeek V4 Flash 常规模式。无需填写接口地址。
4. 在 Bob 中输入 `#models` 查看当前密钥可用的模型 ID。然后输入一段文字即可翻译。

## 选择模型

| Bob 中的选项 | 交大 API 调用名 | 用途 |
| --- | --- | --- |
| DeepSeek V4 Flash（常规） | `deepseek-chat` | 日常翻译、润色，默认选项 |
| DeepSeek V4 Flash（思考） | `deepseek-reasoner` | 复杂问题，只显示最终回答 |
| Qwen3.8-27B | `qwen` 或 `qwen3.8-27b` | 两个 ID 指向同一模型，本插件仅发送文本 |

**自定义模型名优先于菜单。** 请填写 `#models` 返回的 ID。想用菜单切换时，先清空自定义模型名。

从 v1.0.0 升级时，如果 Bob 仍传入旧版 Qwen 菜单值，插件会改用 `qwen`。旧版 DeepSeek V3.2、GLM 和 MiniMax 菜单值会回退到 `deepseek-chat`。手填的自定义 ID 不会被替换。

## 模式与指令

在插件设置中选择模式。翻译模式沿用 Bob 的目标语言，润色模式保留原语言，对话模式携带本地历史，自定义模式使用你填写的提示词。

| 在 Bob 输入 | 作用 |
| --- | --- |
| `#models` 或 `#模型` | 查询当前调用名和密钥可用的模型 ID，会发送一次模型列表请求 |
| `#mode` 或 `#模式` | 查看当前模式 |
| `#switch` 或 `#切换` | 在翻译、润色、自定义提示词和对话间循环切换 |
| `#clear` 或 `#清空` | 清除本地对话历史 |
| `#reset` 或 `#重置` | 清除对话和指令覆盖，恢复 Bob 设置中选择的模式 |

## 使用提示

- 插件使用交大 OpenAI 兼容接口，向 `https://models.sjtu.edu.cn/api/v1/chat/completions` 发送文本，向 `/api/v1/models` 查询模型。鉴权使用 Bearer。不要把密钥粘贴到翻译框、截图或公开 Issue 中。
- 对话历史保存在 Bob 的插件沙盒中，后续对话会带上历史消息。切换话题或不再需要历史时可输入 `#clear`。思考模型的 `reasoning_content` 不会写入历史。
- 输出上限默认 4096 Token。若出现截断提示，可提高到 8192 或 16384，或分段处理长文。
- 401 请检查密钥是否有效，403 请检查授权，429 请降低请求频率并查看[交大用量查询](https://aic.sjtu.edu.cn/top)。模型名和配额以[交大官方文档](https://claw.sjtu.edu.cn/guide/sjtu-api/)和个人授权为准。

## 开发与打包

在仓库根目录运行以下命令。测试使用 Node.js 18+ 模拟 Bob 和交大 API，无需真实密钥。安装插件无需 Node.js。

```sh
node --test test.js
(cd src && zip -X ../zhiyuan-translator-v1.1.0.bobplugin info.json *.js)
```
