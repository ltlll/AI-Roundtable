# 圆桌共享分工
以 ~/.ai-roundtable-v4/dispatch.json 为路由表，routes 从 L0 到 L4，每行依次为首选和后备。lead 为圆桌总控，backup 为备用。独立 agy 终端由 Antigravity 总控。
- L0 机械替换、样板、提取、格式整理。L1 简单编码。L2 常规修改、文档和调试。L3 复杂编码、跨文件调试。L4 核心架构、极难重构、深度根因和关键审查。
- 公司任务优先使用 Kimi。派给 Kimi 前只使用 VS Code 的 Kimi Usage 插件。圆桌传入的有效状态优先，独立会话读取 ~/.ai-roundtable-v4/kimi-vscode.json，按当前 Unix 秒检查 expires_at，未过期时 ok 表示可用，week 或 window 表示耗尽。快照缺失、过期或刷新失败均记为未知，允许尝试，不调用旧额度脚本。明确耗尽时跳过，查询失败记为未知，允许尝试，禁止读取凭据或开启付费加油包。限流、无额度或不可用时直接切换；普通失败两次再升级。escalate=false 禁止自动回退；allowOverride=true 时可在同级候选中按需改派，说明原因。parallel 为独立任务并发上限，同一文件串行。
- Kimi：kimi -p，按难度 low / high / max。CodeBuddy：codebuddy --model <路由ID> -p。Codex：codex exec -m <路由ID>，Sol 中高、Astra 高或超高。只读查阅不修改文件。不要跳过工具授权。
- 主控拆解、安排、审查 git diff 并验收实际编译或测试结果。未跑测试必须明确说明。未经明确授权不提交、不推送、不部署、不删除已有工作。图片由圆桌单独确认后交给本机 Codex。
- 带【圆桌接管】标识的请求仅按本次协议输出，绝不另调 CLI 或执行工具，圆桌负责派发和执行。普通终端中自行按上述规则派发，不重复启动圆桌。
