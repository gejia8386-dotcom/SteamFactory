# 历史展陈图片来源与授权清单

本目录 19 张 SVG 均为 SteamFactory 项目自绘示意图，尺寸统一为 **1600 × 1000**，生成日期 **2026-11-27**。

| 文件 | 展陈用途 | 作者/来源 | 授权标记 | 说明 |
| --- | --- | --- | --- | --- |
| `object-flying-shuttle.svg` | 飞梭 / FLYING SHUTTLE | SteamFactory 项目自绘 | `original` | 程序化绘制的解释性示意图，不是历史照片或藏品复制 |
| `object-spinning-jenny.svg` | 珍妮纺纱机 / SPINNING JENNY | SteamFactory 项目自绘 | `original` | 程序化绘制的解释性示意图，不是历史照片或藏品复制 |
| `object-water-frame.svg` | 水力纺纱机 / WATER FRAME | SteamFactory 项目自绘 | `original` | 程序化绘制的解释性示意图，不是历史照片或藏品复制 |
| `object-spinning-mule.svg` | 骡机 / SPINNING MULE | SteamFactory 项目自绘 | `original` | 程序化绘制的解释性示意图，不是历史照片或藏品复制 |
| `object-power-loom.svg` | 动力织机 / POWER LOOM | SteamFactory 项目自绘 | `original` | 程序化绘制的解释性示意图，不是历史照片或藏品复制 |
| `object-watt-engine.svg` | 瓦特改良蒸汽机 / WATT ENGINE | SteamFactory 项目自绘 | `original` | 程序化绘制的解释性示意图，不是历史照片或藏品复制 |
| `object-steam-applications.svg` | 蒸汽机在矿山与工厂的应用 / STEAM APPLICATIONS | SteamFactory 项目自绘 | `original` | 程序化绘制的解释性示意图，不是历史照片或藏品复制 |
| `object-coal-iron.svg` | 煤炭与铁工业 / COAL AND IRON | SteamFactory 项目自绘 | `original` | 程序化绘制的解释性示意图，不是历史照片或藏品复制 |
| `context-factory.svg` | 工厂内部 / FACTORY INTERIOR | SteamFactory 项目自绘 | `original` | 程序化绘制的解释性示意图，不是历史照片或藏品复制 |
| `context-child-labour.svg` | 工人劳动 / WORK AND CHILDHOOD | SteamFactory 项目自绘 | `original` | 程序化绘制的解释性示意图，不是历史照片或藏品复制 |
| `context-railway.svg` | 铁路 / RAILWAY | SteamFactory 项目自绘 | `original` | 程序化绘制的解释性示意图，不是历史照片或藏品复制 |
| `context-manchester.svg` | 工业城市 / INDUSTRIAL CITY | SteamFactory 项目自绘 | `original` | 程序化绘制的解释性示意图，不是历史照片或藏品复制 |
| `process-coal.svg` | 流程 01 煤炭供应 / COAL SUPPLY | SteamFactory 项目自绘 | `original` | 程序化绘制的解释性示意图，不是历史照片或藏品复制 |
| `process-boiler.svg` | 流程 02 锅炉燃烧 / BOILER COMBUSTION | SteamFactory 项目自绘 | `original` | 程序化绘制的解释性示意图，不是历史照片或藏品复制 |
| `process-steam.svg` | 流程 03 产生蒸汽 / STEAM GENERATION | SteamFactory 项目自绘 | `original` | 程序化绘制的解释性示意图，不是历史照片或藏品复制 |
| `process-engine.svg` | 流程 04 蒸汽机输出动力 / ENGINE OUTPUT | SteamFactory 项目自绘 | `original` | 程序化绘制的解释性示意图，不是历史照片或藏品复制 |
| `process-gears.svg` | 流程 05 齿轮与传动轴传递动力 / GEARS AND SHAFT | SteamFactory 项目自绘 | `original` | 程序化绘制的解释性示意图，不是历史照片或藏品复制 |
| `process-machines.svg` | 流程 06 机械设备运行 / MACHINE OPERATION | SteamFactory 项目自绘 | `original` | 程序化绘制的解释性示意图，不是历史照片或藏品复制 |
| `process-factory.svg` | 流程 07 工厂生产 / FACTORY PRODUCTION | SteamFactory 项目自绘 | `original` | 程序化绘制的解释性示意图，不是历史照片或藏品复制 |

## 授权状态说明

- `license: original` 是项目内部的来源标记，表示图片由本项目绘制，不是第三方公有领域或 CC 授权素材。
- 19 张图片不包含可识别的第三方照片、扫描件、版画或博物馆藏品图；图案、排版与文字说明均由项目生成。
- 用于本毕业设计展陈、答辩与作品集展示；若未来对外商业发行，请由项目作者确认署名与再分发范围。
- 图片中的年份、人物与器物说明以 `src/history/historySources.ts` 的史实来源为准；图片仅作解释，不替代来源。

## 第三方图片尝试记录

原计划为每件图鉴配公版历史图片，并逐张保存作者、馆藏机构、许可与来源 URL。2026-11-27 通过 Python `urllib` 访问 Wikimedia Commons API 时持续出现 TLS `ssl.c:1064 handshake operation timed out`，未能取得任何可核验的图片文件或授权元数据。

按已批准的第六阶段回退策略，**不使用无法确认授权的图片**，19 张计划图片全部改为项目自绘 SVG。因此当前 `HistoryImage.license` 全部为 `original`，credit 统一为「SteamFactory 项目自绘示意图」。

## 复现

生成脚本：`docs/tools/gen-history-svg.py`。脚本使用 Python 标准库输出 19 个 SVG，不依赖外部图片服务。重跑前请确认目标目录为 `public/assets/history/`。