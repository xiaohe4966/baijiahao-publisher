# 百家号自动发布工具

> 基于 Playwright 的百家号 (baijiahao.baidu.com) 图文自动发布 CLI。
> 一行命令搞定登录态复用、自动填标题/正文、发布/存草稿/预览。

[![Node](https://img.shields.io/badge/node-%E2%89%A518-green)](https://nodejs.org)
[![Playwright](https://img.shields.io/badge/playwright-1.40+-blue)](https://playwright.dev)
[![License: MIT](https://img.shields.io/badge/license-MIT-orange)](LICENSE)

---

## ✨ 特性

- 🔐 **Cookie 复用**：登录一次后导出 Cookie，环境变量注入，无需重复扫码
- 📝 **一键发布**：从 Markdown / TXT 文件读取标题与正文，自动填入百家号编辑器
- 🚀 **三种发布模式**：发布 / 存草稿 / 仅预览
- 🤖 **批量生成**：`baijiahao-publisher.js` 内置 TpMeCMS 文章模板，一键生成多篇并发布
- 🖥 **有头 / 无头双模式**：本地调试用有头，CI/服务器用无头
- 📸 **自动截图**：发布结果截图保留到 `publish_result.png`

---

## 📦 安装

```bash
# 1. 克隆
git clone https://github.com/xiaohe4966/baijiahao-publisher.git
cd baijiahao-publisher

# 2. 安装依赖
npm install

# 3. 安装 Playwright Chromium 浏览器
npx playwright install chromium
```

> 需要 Node.js **≥ 18**

---

## 🚀 快速开始

### 方式 A：Cookie 模式（推荐 · 无头可用）

#### 1. 导出百家号 Cookie

1. 浏览器登录 [baijiahao.baidu.com](https://baijiahao.baidu.com)
2. F12 打开 DevTools → Application → Cookies → 复制 `.baidu.com` 下的所有 Cookie
3. 格式化成 `name1=value1; name2=value2; ...`
4. 存到环境变量：

```bash
export BJH_COOKIES="BAIDUID=xxx; BIDUPSID=xxx; ..."
```

> Cookie 有效期通常为数天到数周，过期后重新导出即可。

#### 2. 准备文章文件

`article.txt`：
```
# 我的第一篇百家号文章

这是正文第一段...

## 小标题

正文内容...
```

#### 3. 一键发布

```bash
# 实际发布
node publish.mjs --title "我的第一篇百家号文章" --file article.txt

# 仅预览（不提交）
node publish.mjs --title "我的第一篇百家号文章" --file article.txt --preview-only

# 存为草稿
node publish.mjs --title "我的第一篇百家号文章" --file article.txt --draft

# 无头模式（适合服务器/CI）
node publish.mjs --title "..." --file article.txt --headless
```

> 也可以用 npm scripts（需先 export 变量和 TITLE/FILE）：
> ```bash
> export TITLE="..." && export FILE=article.txt
> npm run publish
> ```

---

### 方式 B：Session 文件模式（首次需要扫码）

```bash
# 首次运行：打开浏览器，扫码登录
node baijiahao-publisher.js

# 生成 3 篇文章模板并发布
node baijiahao-publisher.js publish --count 3

# 仅生成文章，不发布
node baijiahao-publisher.js generate
```

登录状态保存在 `.baijiahao-session/state.json`，复用直到失效。

---

## 🛠 CLI 参数

### `publish.mjs`（推荐）

| 参数 | 说明 | 示例 |
|---|---|---|
| `--title <str>` | 文章标题（必填） | `--title "我的文章"` |
| `--file <path>` | 文章正文文件（与 `--content` 二选一） | `--file article.txt` |
| `--content <str>` | 直接传正文内容 | `--content "hello"` |
| `--preview-only` | 仅填入正文，不点发布 | — |
| `--draft` | 存为草稿，不发布 | — |
| `--headless` | 无头浏览器（默认有头） | — |

### `baijiahao-publisher.js`（内置模板 + 批量）

```bash
node baijiahao-publisher.js                  # 首次登录
node baijiahao-publisher.js generate         # 仅生成文章
node baijiahao-publisher.js publish          # 发布 1 篇
node baijiahao-publisher.js publish --count 5  # 批量发布 5 篇
```

---

## 📂 项目结构

```
.
├── publish.mjs              # CLI 主入口（推荐用这个）
├── baijiahao-publisher.js   # 兼容旧版 + 内置文章模板（批量场景）
├── article.txt              # 示例文章
├── package.json
├── .gitignore               # 已排除 .bjh_cookies.env、session、截图
└── README.md
```

---

## ⚠️ 注意事项

1. **Cookie 安全**：不要把 `.bjh_cookies.env` 或 Cookie 字符串提交到 Git。本项目 `.gitignore` 已默认排除。
2. **百家号政策**：遵守 [百家号运营规范](https://baijiahao.baidu.com/builder/rc/help)，不要发广告/违规内容，否则可能封号。
3. **频率控制**：建议单账号每天 ≤ 10 篇，间隔 ≥ 5 分钟，避免触发风控。
4. **Markdown 转换**：当前版本正文按 HTML 简单处理（保留 `<h2>` / `<p>` 标签），如有图片请先手动上传到百家号图库获取 URL。
5. **失效维护**：百家号前端改版后选择器可能失效，欢迎提 Issue / PR。

---

## 🐛 常见问题

**Q: 提示 `Cookie 已过期`？**
A: 重新登录百家号导出 Cookie 即可。常见有效期 7-30 天。

**Q: 找不到 `发布` 按钮？**
A: 百家号改版会导致选择器失效。在有头模式下手动操作一次，把页面截图发 Issue。

**Q: 能否支持图片自动上传？**
A: 计划中，欢迎 PR。临时方案：把图片上传到自己的图床/百家号图库，用 `<img src="...">` 嵌入。

**Q: 服务器/CI 怎么跑？**
A: 加 `--headless` 即可。注意部分云厂商需要安装额外系统库：`npx playwright install-deps`。

---

## 📄 License

[MIT](LICENSE) © xiaohe4966