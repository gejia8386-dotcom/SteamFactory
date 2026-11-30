# GitHub Pages 部署说明

## 站点与仓库

- 线上地址：<https://gejia8386-dotcom.github.io/SteamFactory/>
- 仓库地址：<https://github.com/gejia8386-dotcom/SteamFactory>
- 可见性：公开仓库、公开站点
- 托管方式：GitHub Pages，HTTPS，GitHub 全球 CDN，无服务端鉴权

## 分支结构

| 分支 | 内容 | 用途 |
| --- | --- | --- |
| `main` | 完整源码、文档、`docs/views/` 验收截图 | 开发与版本记录 |
| `gh-pages` | `dist/` 的生产构建产物 + `.nojekyll` | GitHub Pages 直接发布 |

Pages 的发布源配置为 **Deploy from a branch → `gh-pages` → `/ (root)`**，不使用 GitHub Actions。`vite.config.ts` 使用 `base: './'`，因此站点在 `/SteamFactory/` 子路径下仍能正确加载 `assets/` 与历史图片。

## 更新线上站点

先在 `main` 完成修改并构建：

```bash
npm run build
```

再用 `dist/` 更新 `gh-pages`。第一次更新前获取远端分支：

```bash
git fetch origin gh-pages
git worktree add ../SteamFactory-pages gh-pages
```

之后每次发布：

```bash
cd /Users/admin/Desktop/工业革命/SteamFactory
npm run build
cd ../SteamFactory-pages
rm -rf assets index.html .nojekyll
cp -R ../SteamFactory/dist/. .
touch .nojekyll
git add -A
git commit -m "Deploy SteamFactory"
git push origin gh-pages
```

推送后 GitHub Pages 会自动重新构建，通常几十秒内生效。若页面仍是旧版本，先用无痕窗口或强制刷新排除浏览器缓存。

## 验证清单

1. 打开线上地址，确认序厅、开始导览/自由探索可进入。
2. 进入场景后确认 3D 画布、人物、设备面板、H 历史抽屉正常。
3. 历史图鉴应显示 8 张卡，图片全部来自 `assets/history/`。
4. 手机宽度下确认摇杆、跑/跳/蹲、E、历史按钮可见且无横向溢出。
5. 浏览器控制台不应出现项目自身的资源 404。

## 已知边界

- GitHub Pages 是公开静态托管，不能用于放置密码、令牌、未公开素材或需要登录的内容。
- 国内网络访问 GitHub Pages 的稳定性不保证；如面向国内答辩现场，建议提前缓存或保留本地 `npm run dev:lan` 作为兜底。
- 站点无后端，不包含真实设备通信、账号系统或数据写入。
- 自定义域名可在仓库 Settings → Pages → Custom domain 配置；当前使用默认 `github.io` 地址。
