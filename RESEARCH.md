# 12 个产品，哪些做法适合一份 Markdown？

2026-12-23 · 首版设计记录。依据官方文档及部分开源实现，未登录各产品逐一实测。下文“采用”指写入技能的交互约定，效果取决于宿主；没有复制第三方代码、模板或资产，也没有建立账号连接。

取舍标准：用户能否只凭一份文件完成；判断出错时能否查证、修正或撤销；是否需要把个人数据交给新的服务。下面用同一个问题贯穿各项：**换一个 AI 接手时，哪些信息应该跟过去，哪些不该跟过去？**

## 记忆的边界

### 1. ChatGPT：一次性对话

[Memory in ChatGPT](https://help.openai.com/en/articles/8590148-memory-faq) 解释了个性化记忆和临时对话。Selfmate 采用“只聊这次”的写入开关，涵盖摘要、性格观察和导出。恢复后不追溯补录。宿主是否保留聊天、是否自动生成自己的记忆，技能无法控制；真正敏感的内容不要输入。

### 2. Claude：项目资料在项目内使用

[Projects](https://support.claude.com/en/articles/9517075-what-are-projects) 将项目知识与项目内工作关联。Selfmate 先筛项目再看内容，同名人物或文件只算候选。试验：两个项目都有“上线日”，提问只指定甲时不可借用乙的日期。标签不能替代权限隔离；多人协作要分开档案及访问权限。

### 3. Replika：用户能主动查看和移除记忆

[查看记忆](https://help.replika.com/hc/en-us/articles/360000874712-What-does-my-Replika-remember-about-me)和[删除范围](https://help.replika.com/hc/en-us/articles/4410750548493-Can-I-delete-my-conversations)提示了记忆条目与聊天历史的区别。Selfmate 用“你记得我什么”列明来源与推测。删除一条后，必须检查反向引用和衍生总结；外部备份不在删除承诺内。

### 4. Mem0：有范围的检索与修改

[检索文档](https://docs.mem0.ai/core-concepts/memory-operations/search)要求限定用户；[实现](https://github.com/mem0ai/mem0/blob/main/mem0/memory/main.py)区分检索、更新和删除。首版采用按 ID 修订，在筛选范围内查找。若未来接入，用户范围必须由已认证的宿主提供，不能让模型从正文猜。相似度只用于找候选，不能自动覆盖金额或同名联系人。先用合成档案比较关键词和语义检索的漏查、误查与删除残留，再决定是否增加依赖。

### 5. Letta：稳定资料与可更新记录分开

[Memory blocks](https://docs.letta.com/v1-sdk/memory/memory-blocks)支持只读块；[当前代码入口](https://github.com/letta-ai/letta#readme)指向 [letta-code](https://github.com/letta-ai/letta-code)，其中有[记忆引用示例](https://github.com/letta-ai/letta-code/blob/main/docs/examples/mods/memory-citations.ts)。Selfmate 分开用户锁定偏好与近期例外，并保留证据编号。锁定是文字约定；若需强制只读，应由文件权限或宿主接口执行。与 Mem0 的首要差别：前者在这里解决常驻上下文，后者解决查找历史，不必同时安装。

## 从历史中找依据

### 6. Notion AI：先限定搜索范围，再给出处

[Enterprise Search](https://www.notion.com/help/enterprise-search) 支持选择来源，回答可回到原材料。Selfmate 让用户说“只看本月的决策”，输出日期与记录 ID。对于“为什么换供应商”，如果记录只有最终选择，就只能确认换过，不能补造原因。联网搜索不能证明私人经历。

### 7. Obsidian：显式反向链接与未链接提及

[Backlinks 官方说明](https://github.com/obsidianmd/obsidian-help/blob/master/en/Plugins/Backlinks.md)区分已有链接与文字提及。Selfmate 可以从决策 S8 反查引用它的执行记录；仅提到相同名称的内容列为候选。单文件 ID 不会自动生成 Obsidian 图谱。未来可单向导出独立笔记与内部链接，先验证改名、删除及重导入不会留下重复文件。

## 让回顾有用

### 8. Rosebud：有时间范围的周回顾

[Weekly report](https://help.rosebud.app/ai-analysis/weekly-report) 汇总主题、写作活动和情绪变化。Selfmate 先说覆盖了哪些天，按不同事件计数，主动检查反例。周一一件事周二又复述，不算发生两次。只根据用户明确表达描述感受，不据零散记录推算整周情绪。

### 9. Mindsera：按目标选择思考方法

[Frameworks](https://mindsera.com/help/frameworks/frameworks)展示逐题引导，[Deep Analysis](https://mindsera.com/help/insights/deep-analysis)涉及跨条目模式。Selfmate 区分倾听、引导、建议三种意图。需要决策时可逐步明确限制和可逆实验；只想倾诉时不启动问卷。保留情境与反例，暂缓自动人格打分，因为文字频率不能直接当成稳定特质。

### 10. Habitica：周期任务与习惯是不同记录

[任务计分实现](https://github.com/HabitRPG/habitica/blob/develop/website/common/script/ops/scoreTask.js)针对任务类型与周期采用不同处理。Selfmate 分开一次性任务、逐期履约和自由打卡。周一完成本周报告不关闭下周报告；同一天读书两次可计两次。未记录的日期保留未知，不扣分。没有采用游戏数值或素材；[许可](https://github.com/HabitRPG/habitica/blob/develop/LICENSE)对代码和不同资产有不同要求。

### 11. Anki：先回忆，再反馈，可用文本交换

[学习说明](https://docs.ankiweb.net/manual/studying)、[调度器答题状态](https://github.com/ankitects/anki/blob/main/rslib/src/scheduler/answering/mod.rs)和[文本导入](https://docs.ankiweb.net/manual/importing/text-files)说明了作答反馈与卡片导入的区别。Selfmate 保留提示情况，提供[两列 TSV](examples/cards.tsv)。用桌面 Anki 预览导入，选制表符、基础笔记类型、正反面两列，复核重复项再提交。不会迁移复习历史、计算 FSRS 或同步账号。[Anki 许可](https://github.com/ankitects/anki/blob/main/LICENSE)与本项目独立。

## 运行环境

### 12. OpenClaw：规则与可执行工具分开

[技能格式](https://docs.openclaw.ai/tools/skills)把指令放在带元数据的 `SKILL.md`；[记忆说明](https://docs.openclaw.ai/concepts/memory)展示了基于文件的记忆。Selfmate 核心文件不依赖脚本。只有宿主明确提供相应工具并成功执行才报告保存或提醒成功。无权限、同名文件冲突、修改时文件已变化，都应返回可复制增量。自动化、密钥和网络发送不能靠导入一份笔记获得授权。

## 接入顺序和验收

1. **今天可用**：单文件规则、Markdown 交接、Anki 文本样例。先跑[手动用例](tests/scenarios.md)。重点看数字是否算对、信息是否越界、回复有没有虚报工具成功。
2. **下一步优先实测**：在无工具对话与有文件权限的客户端分别跑同一批虚构输入，记录成功、失败与纠正成本。用隔离的 Anki 测试牌组做两次导入，确认卡片没有重复。未做实测前不宣称兼容认证。
3. **有明确需要再接后端**：只有在用户确实无法从长档案找回目标条目时才评估 Mem0；只有在需要宿主管理可写范围或常驻上下文时才评估 Letta。接入前复核所选版本、许可、数据流向、删除语义和断网回退。任何跨档案误读或未授权上传都阻止发布该适配器。
