# AI 圆桌 4.0.0

V4 使用 Tauri 2、JavaScript 和 Python。与 V3.4 并行安装，首次启动不导入旧聊天记录。两个版本如果指向同一个项目，请避免同时修改相同文件。

## 启动

- macOS 通用版支持 Apple Silicon 和 Intel。安装 Python 3，解压后打开「AI 圆桌 4.app」。应用做了本机临时签名，未经 Apple 公证。
- Windows 10/11 x64 请完整解压到可写目录，运行 AI-Roundtable.exe，保留同目录的运行库和子目录。包内含 Python 3.13.9。需要 Microsoft Edge WebView2 运行时，远程连接还需要 OpenSSH 客户端。程序未签名，可能出现 SmartScreen 提示。
- 本机使用的 AI CLI 需自行安装并登录。使用远程工作区时，在目标 Linux 主机准备 Python 3 和已登录的 CLI，在圆桌选择 SSH 地址、连接并扫描，再为群聊选择远端项目目录。代码审查功能需要 Git。Windows 本地暂不支持隔离测试命令，可使用 Linux 远端。
- 聊天数据保存在 macOS 的 `~/Library/Application Support/AIRoundtable4/` 或 Windows 的 `%APPDATA%\AIRoundtable4`。团队配置使用执行主机上的 `~/.ai-roundtable-v4/`。

## 从源码构建

在 macOS 准备 Xcode 命令行工具、Rust 1.93、Python 3 和 Node.js。在项目根目录执行，产物位于 build 目录。

~~~sh
make test
rustup target add aarch64-apple-darwin x86_64-apple-darwin
make mac
~~~

交叉编译 Windows 版需 llvm-mingw 20250613 UCRT 和 [Python 官方嵌入包](https://www.python.org/ftp/python/3.13.9/python-3.13.9-embed-amd64.zip)。打包脚本校验 Python 包的 SHA-256。按实际位置设置路径。

~~~sh
rustup target add x86_64-pc-windows-gnu
export LLVM_MINGW=/path/to/llvm-mingw
export PATH="$LLVM_MINGW/bin:$PATH"
export PY_WIN_ZIP=/path/to/python-3.13.9-embed-amd64.zip
make windows
~~~

界面入口在 src/index.html 和 src/app.js。src/desktop.js 通过 Tauri 调用 src-tauri/src/main.rs，后者通过标准输入输出与 src/bridge.py 通信。修改界面后需重新编译。仅修改 Python 后端或派遣说明时，可在已有编译产物的基础上运行 python3 scripts/package.py mac 或 python3 scripts/package.py windows。

## 远程硬件调试

连接默认示例服务器（user@192.168.1.100:22），绑定工作区后选择「直接修改」。该连接下所有新群和旧群默认使用「远程完整权限」。旧版保存的自动授权也按新默认值处理。已选只读、逐次确认或审查写回的群保持原设置。升级后可在群里手动改回自动授权。单聊、本机和其他 SSH 连接的默认权限不变。群内直接执行的成员和自动派遣的执行成员都使用此设置。仅在可信项目启用。成员可以在远端账号权限内操作工作区以外的文件、设备和网络，命令可能立即执行并造成数据丢失。切换到「逐次确认」或「只读」可限制后续任务。

Antigravity 自动批准工具请求，Codex 关闭命令沙箱及审批，Kimi 和 CodeBuddy 使用各自的自动执行参数，仍可能要求高风险操作确认。此选项不更改 Linux 权限，不授予 root，不转发 Mac 的 SSH agent。连接下一台机器须由远端账号自行完成认证。不要在聊天里粘贴密码或私钥。只读、提案审查及隔离测试仍保留原限制。

## Markdown 显示

聊天气泡可显示 Markdown 表格、标题、列表、引用和代码块。宽表格在气泡内横向滚动。历史消息和转交给成员的内容仍保留原始文本。点击顶部「打开 MD」可预览本机 5 MB 以内的 UTF-8 .md 或 .markdown 文件，预览不会加入聊天或提交给模型。HTML、外部图片与链接不会自动执行或打开。

渲染使用随包分发的 markdown-it 14.1.1（MIT）。本地运行无需联网。执行 make test 可检查聊天渲染和文件预览。

## 发送图片

点击「＋ 图片」、在输入框粘贴截图或拖入图片。每次最多 6 张，每张原文件最大 24 MB。支持 PNG、JPEG、WebP、BMP 和 GIF 静态帧。发送前可点图预览或移除，长边会缩至最多 2560 像素，较大的图片可能进一步缩小。未发送的图片仅保留在当前任务内存中。

图片栏显示接收图片的 CLI，可以手动切换。默认优先从当前群或私聊选择可用的 Codex、Kimi 或 Antigravity，若没有则选择扫描到的其他识图成员。请在发送前核对接收方。Codex 使用原生图片参数，Kimi 和 Antigravity 使用 ACP 图片输入。实际支持取决于 CLI 及其登录的模型。识图是额外一次模型调用，成功后，分析文字会进入群聊上下文，按原流程继续讨论或工作。发送后图片和文字立即进入对话，输入框清空。识图失败或停止时，在当前会话点击「恢复到输入框」可重新编辑，已有草稿不会被覆盖。

图片通过标准输入传递，远端模式经 SSH 发送到当前连接。圆桌创建的临时图片在调用结束时清理。发送成功后，处理过的图片保存在本机 AIRoundtable4/Images，缩略图及分析文字保存在聊天记录中。图片会交给选定模型服务，请避免发送无关的敏感信息。
