# Architecture | PM Workbench v0.1.0

## 1. 总体结构

```mermaid
flowchart TD
  K[knowledge: Markdown + YAML] --> C[Content compiler]
  S[schemas: Zod source] --> C
  R[Source registry / mapping] --> C
  P[Playbook and template definitions] --> C
  C --> V[Schema / references / publication checks]
  V --> G[Generated registry + pages + JSON Schema]
  G --> W[Astro Starlight static site / Pagefind]
  G --> A[Agent discovery index / skills]
  E[Pure TypeScript Engine] --> U[Vue islands]
  E --> L[Node CLI]
  G --> U
  G --> L
  U --> B[(IndexedDB)]
  B --> X[User JSON export / import]
  L --> X
  A --> L
```

构建期间完成内容解析、审核门槛、关系验证、生成文件和搜索索引。运行期间静态服务器仅提供文件；用户数据和计算留在浏览器。CLI 在调用方本机执行。不存在远程任务执行服务。发布目录只含可公开内容，严禁将工作区、真实输入、密钥、草稿打包。

## 2. 模块职责和依赖

| 模块 | 职责 | 允许依赖 |
|---|---|---|
| schemas/ | Zod 数据契约；生成 JSON Schema 2020-12 | 基础类型和 Zod |
| knowledge/ | 概念、方法、来源、映射、翻译 | 稳定 ID |
| templates/ | 交付物字段与说明 | schemas、knowledge ID |
| engine/ | 工具函数、规则、状态迁移 | schemas、纯函数 |
| playbooks/ | 步骤图、输入输出、校验与审批要求 | knowledge、engine ID、templates |
| skills/ | Agent 指令、使用边界和引用 | 公开 ID、CLI 契约 |
| scripts/ | 编译、校验、生成、CLI 适配器 | 上述核心模块 |
| src/ | Astro 页面、Vue 工具、IndexedDB 适配器 | 生成数据、engine、schemas |
| fixtures/ | 合成案例和期望结果 | schemas |
| tests/ | 单元、契约、集成、E2E | 被测试模块 |

核心禁止依赖 DOM、IndexedDB、Node fs、网络、模型 SDK。I/O 由适配器负责。CLI 参数、网页表单仅负责解析与呈现，不重复计算或覆盖规则。固定生成目录由编译器管理，手动编辑产生 CI 失败。

## 3. 数据流及边界

### Build time

读取 canonical Markdown（正文）和 YAML（元数据）；用 Zod 校验形状；二次校验跨实体关系、循环依赖（仅对有向依赖）、审核状态与版本。生成 `src/content/docs/` 下的受管页面及 `public/api/v1/`。Starlight 构建后 Pagefind 索引。知识页面静态 HTML；工具加载独立 Vue island。实际生成路径可在 skeleton 调整，不改变公开 URL 契约。

### Runtime

用户输入 -> UI/CLI adapter -> parse -> shared schema -> semantic rules -> pure engine -> result envelope -> render/export。输入无效时不计算。数值未定义时显式 `null` 和原因；禁止 NaN/Infinity 写入 JSON。输出包含 toolId、toolVersion、schemaVersion、inputs、metrics、warnings、validation。时间戳及本地记录 ID 由适配器添加，不影响确定性结果。

### 静态 AX 接口（拟定）

`/llms.txt`、`/api/v1/index.json`、`/api/v1/methods/{id}.json`、`/api/v1/tools/{id}.json`、`/api/v1/schemas/{id}.json`、`/api/v1/playbooks/{id}.json`、公开 Markdown 及 Skill 下载/仓库入口。全部 URL 尊重 GitHub Pages base path。静态 API 只用于读取；工具执行通过本地 CLI 或页面。Agent 不能通过静态 URL POST 执行。

CLI 目标接口（待实现）：`pmw list --json`、`pmw describe <id> --json`、`pmw run <tool-id> --input <path> --json`、`pmw validate <schema-id> --input <path> --json`。stdout 仅 JSON，stderr 诊断；exit 0 成功、2 输入或业务规则错误、1 运行错误。无自动读取项目目录、无网络调用；仅使用显式路径或 stdin。文档说明安装、版本和执行权限。

## 4. 状态和持久性

```mermaid
stateDiagram-v2
  [*] --> draft
  draft --> in_progress: start
  in_progress --> paused: pause
  paused --> in_progress: resume
  in_progress --> validating: validate
  validating --> in_progress: errors
  validating --> needs_review: rules_pass
  needs_review --> in_progress: revise
  needs_review --> completed: human_approve
  completed --> in_progress: reopen_revision
```

状态是工作区实例的派生结果与事件记录。每个步骤记录 `stepId, status, inputRefs, outputRefs, checks, revision, timestamp`。业务审批必须由用户显式确认；本地批准仅为记录，不代表真实组织授权。上游输出改变时，依赖步骤与审批标记 stale，必须重验。暂停保留数据。崩溃时若处于 validating，恢复为 in_progress 并提示重验。完成后修改需生成新 revision，保留旧版证据。

IndexedDB store：workspaces、runs、artifacts、events、meta。每次保存将相关实体和事件放入同一事务；revision 乐观检查，跨标签页冲突提示。导出版本化 JSON；导入先校验完整关系和大小，再事务提交，默认新建实例，不覆盖原实例。迁移失败保留原数据。浏览器清除、无痕模式、配额和 origin 变化均可能丢数据，UI 明确提示导出备份。MVP 不承诺真正离线重载整个网站（未引入 service worker）。

## 5. 安全与隐私

用户数据不进入构建、URL、遥测或服务器请求；无第三方脚本、无默认 analytics。导入文件视为不可信，仅 JSON parse，校验长度、深度、字段、ID、引用；禁止执行导入内容、动态 HTML 或脚本。内容编译拒绝未经审核的 HTML/MDX；外链不自动传递用户数据。第三方依赖最小化，锁定 lockfile；持续检查漏洞和许可证。CLI 和 Agent Skills 不扩大执行权限，不自动上传数据。

## 6. 部署

GitHub Pages project site；配置 site/base；预览需以子路径验证直达路由、资源、搜索、静态 API、404。CI 先 lint/type/schema/test/build，再 E2E，最后受控 main 部署。最小权限，PR 不授予发布权限；保留短期测试工件，记录 release SHA；回滚通过回退到上次通过的 commit 后重建。Node LTS 与依赖版本在 Phase 1 兼容验证后锁定，当前不虚构已验证版本。
