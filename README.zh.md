# dsh-plugin-marketplace

[English](README.md)

这是一个标准的 DeepSeek Harness Profile Bundle，在 **设置 → 插件** 中增加 GitHub 插件市场。它搜索带有 `dsh-plugin` topic 的公开仓库，验证仓库根目录 `package.json` 是否声明 `dsh.bundle.patch`，用可展开卡片展示详情，并通过 `dsh plugin` 把用户选择的仓库安装到当前 Profile。

## 安装

```sh
dsh plugin --profile web add github:mengxingGG/dsh-plugin-marketplace --allow-build=dsh-plugin-marketplace
dsh --profile web
```

重启 Profile 后，打开 **设置 → 插件 → 插件市场**。

## 搜索与安装

- 搜索词留空时，列出 GitHub `dsh-plugin` topic 下的热门仓库。
- 可搜索 `balance`、`memory`、`tools` 等能力关键词。
- 可粘贴完整的 `owner/repository` 或 GitHub 仓库地址，检查未出现在搜索结果中的仓库。
- 展开卡片可查看包名、默认分支、许可证、更新时间和源码地址。
- 审阅源码后再点击**安装**。确认框会明确提醒：第三方安装脚本和插件以本机账户权限执行。

安装成功会更新指定 Profile 的依赖和 Bundle 列表。必须重启该 dsh Profile，新的 Host 与 Client 插件条目才会生效。

## 架构

本包完全使用外部 DSH 插件约定：

- `dsh.bundle.patch` 指向 `cordis.patch.yml`，由它插入 Host 行。
- `dsh.client` 让 Web Client Module Loader 加载 `lib/client.js`。
- Host 在 `ctx.webServer` 注册搜索与安装两个同源 JSON 路由。
- Client 只贡献一个 `settings.plugins.tab`，并且只访问上述同源路由。
- 安装复用当前 dsh 启动器的 `plugin` 命令，浏览器不重复实现 Profile 修改逻辑。

安装路由默认只接受同源 POST 和 loopback authority。GitHub 凭据不会返回浏览器。运行第三方包生命周期脚本前，安装器会删除名称包含 `KEY`、`SECRET`、`TOKEN` 或 `PASSWORD` 的环境变量。

## 配置

以下字段在 `cordis.patch.yml` 中均可省略：

| 字段 | 默认值 | 说明 |
|---|---:|---|
| `topic` | `dsh-plugin` | 插件发现使用的 GitHub topic |
| `searchMaxResults` | `8` | 每次搜索最多检查的仓库数，范围 1–30 |
| `requestTimeoutMs` | `15000` | 单个 GitHub 请求超时 |
| `installTimeoutMs` | `300000` | 单次安装超时 |
| `profile` | `web` | 安装路由修改的 Profile |
| `tokenEnv` | `GITHUB_TOKEN` | 可选 GitHub Token 环境变量名 |
| `allowRemote` | `false` | 是否允许同源的非 loopback 客户端 |

GitHub 匿名访问限额较低。频繁搜索耗尽匿名限额时，可设置配置中指定的 Token 环境变量。

## 兼容性

已验证基线为 DeepSeek Harness `0.1.1-rc.2`、Node.js `22.19+` 或 `24+`，并使用 `web` Profile。`0.1.0-rc.8` 与 `0.1.1-rc.1` 的兼容性仍为未知，本项目不作兼容声明。

## 开发

```sh
pnpm install
pnpm run check
```

`pnpm run check` 会执行严格类型检查、四个聚焦测试文件、Host/Client 构建，并验证 Client Module Loader 注册信息。

## 许可证

MIT
