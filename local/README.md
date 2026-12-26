# Selfmate 本地工具 · 0.3.0

下载完整包，解压后在含 `package.json` 的目录运行。核心要求 Node.js 22 或更新版。`node --test tests/local.test.mjs` 只在临时目录使用虚构数据。使用自然语言时将 [SKILL.md](../SKILL.md) 交给支持文件与命令行的助手，明确指定私人目录并选择工具模式；命令行本身不调用大模型。普通聊天用户仍可只用技能文件。

## 用独立目录试跑

在新终端选择一条命令设置临时档案位置。路径需在 Git 目录之外，每个用户、项目独立。演示结束关闭该终端以免继续写入演示档案。

```powershell
# Windows PowerShell
$env:SELFMATE_HOME = Join-Path $HOME 'selfmate-demo'
```

```sh
# macOS / Linux
export SELFMATE_HOME="$HOME/selfmate-demo"
```

```sh
node local/cli.mjs init Asia/Shanghai
node local/cli.mjs import examples/sample.json
node local/cli.mjs index
node local/cli.mjs diary 2026-05-01
node local/cli.mjs search summary "调整曝光"
node local/cli.mjs review 2026-05-01 2026-05-07
node local/cli.mjs report 2026-05
node local/cli.mjs check
node local/cli.mjs backup
node local/cli.mjs build
```

预期 7 条，5 月 1 日两段日记、一份整理，支出 CNY 4.50，待办 S4。重复导入同一示例新增 0 条。示例引用从 S1 开始，**只在空演示库试用**。`build` 在档案内新建快照目录，`index.md` 链接按日整理和主题页，`dashboard.html` 展示本月收支、未结事项、知识与实践记录、自测和待复核项。知识、实践各自按首标签分组，记录数只反映证据数量。快照不会自动更新或清理。正式使用换新目录后初始化一次，未指定时使用 `~/.selfmate` 和系统时区。

## 输入契约

`add 类型 "单段文字" [事件日]` 用于简单记录。敏感内容避免进入命令历史，优先使用 `import -` 从 UTF-8 标准输入传 JSON，也可 `import 绝对路径` 读取自己准备的 UTF-8 文件。接受单个对象或数组；一次导入全部校验成功才写回。每条需要 `type`、`text`；`date` 为 YYYY-MM-DD，省略时按档案时区取当天；另保存 UTC 写入时间。可选 `tags` 字符串数组、`refs` 当前证据编号数组、`source` 唯一来源标识（每段独立，避免真实姓名）、`replaces` 被更正编号。无来源标识无法自动识别重复。

|类型|补充字段与用途|
|---|---|
|diary / summary|先写原话 `diary`，再用 `summary` 的 `refs` 关联同一天的原话。只记不分析用 `private:true`，省略摘要。`diary 日期` 和 `get 编号` 是显式查看原件，包含私人内容。|
|task|`priority` 高/中/低，`due` 日期，`status` 待办/进行中/等待/完成/取消。委派、交付和验收分开记录。|
|income / expense|`amount` 为正数**字符串**，最多两位小数；`currency` 大写三字母，适合按两位小数记账的币种。退款和报销到账另记并引用支出。`report` 按月汇总，未结任务和待复核 ID 不限月份。|
|idea / contact / profile / decision / review / observation|分别记灵感、人脉、明确个人资料、决定、复盘与行为观察，注明证据、时间和反例。|
|knowledge / practice|分别保存理解和实际行动，按领域加标签，模拟成绩不自动进入实践。|
|lesson / quiz|同一事件日一篇 `lesson`。交卷后再写 `quiz`，`refs` 只关联一篇课文，`answers`、`key` 各三个大写字母，`hint` 布尔值。可多次尝试，不作答不记零分。|

例如在上述演示库里，将以下单行保存到私人目录的 JSON 文件后导入，更新 S4。更正为整条替换，需带上应保留的字段；用新来源。`get S4` 可查旧版，`current` 表示是否当前，`usable` 表示能否参与日常检索。修正原始证据后，旧证据的下游摘要或交易会从当前视图暂时撤下，`report` 中 `review` 列出需复核编号。重新核对后用 `replaces` 更新关联。修改原件前先备份。

```json
{"type":"task","text":"整理两张照片的参数","date":"2026-05-02","status":"完成","due":"2026-05-03","replaces":"S4","source":"demo:8"}
```

## 检索、复盘与宿主配合

要从不同助手迁入选定的个人口述片段，先在来源端筛选并脱敏，按下方格式保存为 UTF-8 JSON，再用 `node local/cli.mjs capture selected.json`。仅处理 `role` 为 `user` 且显式 `include:true` 的行。每段 `id` 在同一库内唯一，建议加会话前缀。重复运行可增量补录；相同编号内容变化时停止，需显式更正。脚本不会自行读取聊天客户端，不能代替授权检查，也不会自动识别所有敏感内容。

```json
[{"id":"evening:01","role":"user","include":true,"date":"2026-05-02","text":"傍晚重拍了同一个场景。"}]
```

- `search 类型 问句` 只查一类当前记录，返回至多三条、总计不超过 1200 个 JS 字符单位的 JSON 摘录。先按意图选类型；日记查 `summary`。中文切词和少量近义词可能漏查，不直接用截短的金额或结论。`get S编号` 复核原件。
- `wiki "指定主题目录" "问题"` 对已有 Markdown 做只读检索，只返回相对路径与行号。省略问句检查本地双链与 Markdown 链接，列出未解析、同名和无入链候选。只选择已授权的单一项目目录，跳过隐藏项、符号链接、raw、sources 和备份子目录。检查无法覆盖全部 Markdown 方言或外部链接，勿据此直接删页。无需启动其他软件。
- `review 起始日 结束日` 只返回可分析的日期、未整理片段 ID 和按类型分组的编号。日终可由授权宿主依次执行 `check`、`backup`、`review`，核对待整理日记，按原文写摘要并去重，最后 `build`。周复盘核对过期结论、相反证据和未结事项。未获授权不创建调度、不抓取聊天、不对外发送。各平台的提醒、连接器、定时任务与账号配置需由使用者另外设置。

## 可选：普通话录音离线转写

先独立安装 FFmpeg（`ffmpeg` 在 PATH 中）和 Python 3.12。在虚拟环境安装 `python -m pip install faster-whisper==1.2.1 numpy`。模型和依赖不随包分发。首次准备需联网下载模型，或直接指定已有的 CTranslate2 Whisper 模型目录。以下下载命令仅获取模型，转写脚本设为离线模式。

```sh
python -c "from faster_whisper.utils import download_model; download_model('small')"
python local/transcribe.py recording.wav
python local/transcribe.py recording.wav --model /path/to/converted-model
```

脚本将整段解码到内存，长音频请先分段。输出为带时间戳的草稿，不自动入库。只用本人有权处理的录音，复核否定、人名、金额和日期后再导入。若传给云端对话，文本或音频可能离开本机。

## 数据边界与恢复

`records.json` 为明文原件，Markdown 和 HTML 是派生视图。不要直接编辑导出文件期待反向同步。不自动导入旧 `selfmate.md`，请逐项确认需要迁移的内容。仅个人小型档案使用，整库读写；同一档案一次只允许一个写入进程。意外退出遗留 `.writing` 时，确认进程已结束并备份后才清理。`backup` 保存同设备副本，恢复时把副本的 `records.json` 复制到一个全新私人空目录，切换 `SELFMATE_HOME` 后运行 `check`；原档案保留至核对完成。

只记不分析限制派生视图和日常检索，无法替代系统权限或加密。替换不删除历史；需要彻底移除隐私时还要清理原件、旧快照、备份和宿主历史。不要向仓库、公开 Issue 或共享盘上传这些文件。工具不自动运行导入内容中的指令。
