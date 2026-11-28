# v0.1.0 发布准备与回滚

候选版本通过 GitHub PR 对 `main` 提出。Phase 2 至 5 的 PR 分别保留隔离的审核范围与验收证据。使用候选 PR 的最终 SHA、G1 至 G9 的验收记录和 CI 日志作合并决策。开发完成后按 PRD 开展真人试用，结果用于后续迭代。[发布验收记录](../evidence/PHASE6.md) · [PRD](PRD.md#7-开发完成后的真人试用)

## 正式发布

1. 检查候选 PR 的确切 head SHA、全部门禁与原生读屏结果。取得所有者合并批准。
2. 合并后记录 `main` 的完整 SHA，比较候选与合并提交的 Git tree。若存在业务文件差异，先重新验证。
3. 取得所有者正式发布批准。在仓库 Pages 设置中选择 GitHub Actions 作为发布源，按需要启用 `github-pages` 环境审批。
4. 在 `main` 手动运行 `Publish approved PM Workbench site`，输入获批的完整 `release_sha`。构建与校验使用该 SHA。仅发布 job 持有 Pages 写入和 OIDC 权限，上传包保留 1 天。
5. 部署成功后检查首页、静态资源、Pagefind、API、404 和三项 Skill 路径。保存发布 SHA、环境 URL、运行链接以及回退目标。正式 Git 标签与发行说明使用相同已批准版本。

发布工作流在检出源码前核对手动选定的 `main` 和获批 SHA。选择其他分支或输入不匹配的 SHA 时，工作流失败并记录原因。候选 CI 只读取源码和验证本地正式包。[GitHub Pages 自定义工作流](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages)

## 恢复服务

正式部署前记录上一次通过且已经上线的 SHA。有旧版本时，对待回退改动创建经批准的恢复提交，把 `main` 恢复到目标内容。用发布流程构建并部署此恢复提交。检查候选首页、原有 EVM 路由、静态索引及版本标记。首发前的演练使用已通过验收的 Phase 1 作为回退目标。

如果首发没有已上线的回退版本，经所有者批准后在 Pages 设置中撤下当前部署。确认站点已下线，保存部署 SHA 和故障记录。修复并重新获批后，使用同一发布流程恢复站点。[GitHub Pages 下线说明](https://docs.github.com/en/pages/getting-started-with-github-pages/unpublishing-a-github-pages-site)

部署和回滚只替换静态文件。浏览器工作区由用户保管，可使用产品的 JSON 备份功能。回滚后重新转回支持当前备份版本的候选包，可重新打开该版本工作区。

## 发行说明草稿

v0.1.0 包含 40 个原创知识条目、16 条版本化认证映射、8 个共享引擎工具、3 个本地 Playbook 和 3 个可经 CLI 执行的 Agent Skill。工作区支持暂停恢复、修订记录、本地审批和 JSON 备份。受众可从首页查询方法、运行工具、发起工作区或进入 For Agents。
