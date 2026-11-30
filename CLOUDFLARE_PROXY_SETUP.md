# DeepSeek Cloudflare Worker 代理部署

网站 AI 功能已改为通过 Cloudflare Worker 代理，不再在浏览器保存 DeepSeek API Key。

## 1. 创建 Worker
1. 登录 Cloudflare Dashboard → Workers & Pages。
2. 创建 Worker（例如 `github-trending-ai`）。
3. 将本仓库的 `worker.js` 内容复制到 Worker 编辑器并部署。

## 2. 设置 API Key Secret
Worker 的 Settings → Variables and Secrets 添加：
- Name: `DEEPSEEK_API_KEY`
- Value: 你的 DeepSeek API Key
- 类型选择 **Secret**（不要选择普通变量）。
保存并应用。

## 3. 配置网页
1. 打开 GitHub Pages 网站，点 **AI 设置**。
2. 粘贴 Worker URL（例如 `https://github-trending-ai.<你的子域>.workers.dev`）。
3. 点击 **保存代理地址**，然后 **测试连接**。

## 4. 防滥用限制（必做）
Worker URL 是公开的。Origin/CORS 只能限制浏览器跨域，不能阻止非浏览器客户端伪造请求头。上线前请在 Cloudflare 为 Worker 添加 Rate Limiting：
- 按 Worker 主机名/路径匹配。
- 每 IP 示例：10 次请求 / 1 分钟。
- 超限动作 Block，至少 10 分钟。
- 配置每日请求上限/账单告警。
- 若公开传播或流量大，建议再加 Turnstile 验证。

Worker 限制请求体、输入长度、消息数量和输出 Token（最多 1200），并仅允许 `https://offddo.github.io` 的 Origin。这不是完整身份认证；请配合限流和 DeepSeek 额度/账单告警。

## 5. Key 轮换
如果旧 Key 曾输入网站设置，建议在 DeepSeek 控制台撤销旧 Key、重新创建，并只添加到 Cloudflare Worker Secret。不要提交 Key 到 GitHub。
