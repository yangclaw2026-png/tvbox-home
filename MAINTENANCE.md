# 八小喵 · 家庭电视维护手册

> 本仓库（tvbox-home）+ 家庭服务器（192.168.3.83）+ 电视 OK影视 共同构成的**家庭视频解决方案**的专属维护文档。
> 约定：**以后每一次改动/进展，都更新本文档**（新内容追加到对应章节或「更新日志」）。

---

## 1. 系统全景

```
                     ┌─────────────────────── 互联网 ───────────────────────┐
                     │                                                        │
GitHub 仓库 ──testingcf CDN──> 电视 OK影视（配置/m3u/点播源）                    │
(yangclaw2026-png/tvbox-home)│        ▲                                           │
     ▲    │钉版本@sha         │        │ 大陆直连（不走梯子）                      │
     │    ▼                  │        │                                           │
家庭服务器 192.168.3.83 ──────┴────────┘   梯子 192.168.3.139:12334（落地日本）    │
  · relay.py (:8765) 中继 ────────────────────────────┘   │
  · 每小时续票任务          └── 经梯子拉：台湾4gtv / ABEMA（日本锁区）          │
  · /tmp/tvbox-home（仓库工作副本）                          │
```

三类频道三种链路：

| 类型 | 链路 | 例子 |
|---|---|---|
| 大陆直连 | 电视 → 源站 | 轮播台、NHK 双台、三立iNEWS、半岛(thehlive) |
| **走中继+梯子** | 电视 → 192.168.3.83:8765 → 梯子 → 源站 | 台湾 10 台、ABEMA 58 线 |
| 点播 | OK影视 源列表里的 CMS/网盘源 | 玩偶哥哥、光速资源等 |

## 2. 用户电视当前使用的东西

- **App**：OK影视（TVBox 系血统不纯正，菜单能力和主流 fork 有差异，见 §6 教训）
- **配置地址（总入口）**：`https://testingcf.jsdelivr.net/gh/yangclaw2026-png/tvbox-home@<最新sha>/tvbox.json`
  当前：`@d343ff5`（2026-12-16 起）。**每次我改完直播源都要发新 sha，用户需替换此地址**
- **直播源**：`live/ba-xiaomiao-live.m3u`（约 20KB，分组：国际新闻/中文新闻/台湾新闻/台湾频道/日本频道/电影轮播/电视剧轮播/…）
- **字幕资产**：`subs/kodoku/`（日剧《各自孤独的美食家》12 集中日双语 + 纯日文置顶/底部错开版，供 U 盘挂载）

## 3. 家庭服务器上的常驻设施（192.168.3.83）

| 文件 | 作用 | 启动方式 |
|---|---|---|
| `~/.local/share/tvbox/relay.py` | 直播流中继（:8765）：`/relay?u=<urlenc上游>` 通用转发（m3u8 内地址自动改写回中继）；`/tw?ch=<asset>` 查本地门票表转发台湾台 | crontab `@reboot`，日志 `/tmp/relay.log` |
| `~/.local/share/tvbox/refresh_4gtv_local.py` | 每小时经梯子向 4gtv 官方 API 续 10 张限时票（票寿命约 14h），写 `~/.local/share/tvbox/4gtv_urls.json` | **双轨**：agent automation（整点）+ crontab（`30 * * * *`），日志 `/tmp/4gtv_refresh.log` |
| `/tmp/tvbox-home` | 仓库工作副本（**/tmp 会被系统清理，脚本会自动重 clone**） | — |

**梯子**：`192.168.3.139:12334`，http+socks5 混合口，**落地日本**。
服务器负载可忽略（<1% 核、零落盘）；**账单在梯子流量**：走中继的台每小时烧 0.5~0.9GB。

## 4. 改直播源的标准流程（每次必走）

```
1. 改 live/ba-xiaomiao-live.m3u
2. commit+push → 记下 sha（=M3U_SHA）
3. scripts/generate_config.py 里把 m3u 的 pin 改成 @M3U_SHA
4. python3 scripts/generate_config.py 重生成 tvbox.json → commit+push → ENTRY_SHA
5. 发给用户新配置地址：https://testingcf.jsdelivr.net/gh/yangclaw2026-png/tvbox-home@ENTRY_SHA/tvbox.json
6. testingcf 拉一遍 tvbox.json + m3u 验证 200
7. 更新本手册「更新日志」和 §2 的 sha
```

**铁律**：tvbox.json 绝不能手改（仓库 GitHub Action 每 3 天用它重生成，手改会被冲掉）；一律改 `scripts/generate_config.py`。Shell 传参一律 `python3 - "$VAR" <<'PY'`（非引号 heredoc 会吞 $ 变量）；杀进程用 `/proc/<pid>/cmdline` 点名，别 `pkill -f`（会匹配自己所在的 bash 命令行自杀）。

## 5. 频道现状速查（2026-12-17）

| 分组 | 状态 |
|---|---|
| 电影轮播（周星驰/成龙/周润发/CHC×2…） | ✅ 15 条全通（38.75/63.141/107.150/198.204 四家） |
| 刘德华/洪金宝/黄百鸣/喜剧影院/少年包青天/爱情公寓 | ✅ 173.208.234.146 镜像（原简单TV 74.91 已死） |
| 凤凰中文/资讯 | ✅ 101.35.240.114 phenix 中继（fengshows 官方流；UA 白名单，靠 `#EXTVLCOPT:http-user-agent=iPhone`+EXTINF 属性双写） |
| 三立新闻iNEWS | ✅ yiwo 中继（大陆直连友好） |
| 台湾 10 台（民视新闻/半岛/民视系 6/TVBS 2） | ✅ 家庭中继 `/tw`，156-854KB/s，每小时续票 |
| NHK World Premium（日语）×2 / NHK World Japan（英语）×5 | ✅ 官方海外流大陆直连。Premium 深夜（北京 1-5 点）和版权缺口播风景垫片属正常 |
| ABEMA 58 线（新闻2/综艺4/剧8/体育11/动画35） | ✅ 家庭中继（240p 预览流；JP 锁区 → 必须过梯子） |
| 半岛 English | ✅ thehlive 官方 GCP 边缘 1.2MB/s（getaj 老线备用） |
| BBC World | ⚠️ 官方线大陆方向天生波动（74-255KB/s），redge 备线 |
| 台视/中视/华视/东森新闻/TVBS新闻/中天/寰宇/镜电视/年代 | ❌ 仅台湾本岛 IP，无源（梯子换台湾落地即可解锁） |
| J SPORTS/WOWOW/日本地波 | ❌ 中继全灭（域名死亡级），无源 |

## 6. 教训库（踩过的坑，勿再踩）

1. **锁区源只有电视实测算数**。家宽代理测试会骗人：ABEMA 大陆 403/日本通；NHK Premium 日本 403/大陆通——方向完全相反。
2. OK影视 的 **proxy 设置只对点播嗅探生效，直播流量不走它**。
3. 这台 OK影视 的 drpy2 引擎：不支持 `$js.toString`；认 `js:` 字符串；eval 后顶层函数会被回收（**辅助函数必须挂 `rule` 对象**）；网络桥只对 GET 可靠（POST+自定义头会静默失败降级成嗅探转圈）；`play_json:[{re:'*',json:{jx:0,parse:0}}]` 必须显式锁，否则 parse 被兜底改成 1。
4. py 脚本站（`py_*`）这台 App 不跑，列表里直接不显示。
5. jsDelivr：用户电视只认 **testingcf** 前缀；purge 无效、query 破不了缓存、@main 有 12h 缓存；**即时生效 = @sha 钉版**（本手册 §4 流程）；文件内容变更要立刻生效还可用「按天换文件名」。
6. 4gtv 官方 API：鉴权 = `b64(sha512(UTC日期 + KEY))`（KEY 在服务器本地 `refresh_4gtv_local.py` 里，勿外传）；发的地址带 ~14h 限时票；**大陆直连 HiNet 仅 20KB/s，日本出口 156-854KB/s**——这就是台湾台必须走中继的根本原因。
7. 采集源"返回 200"不等于能看：必须验证到 TS 分片（38.75/63.141 系对下线频道会返回 200+JSON 错误）。
8. 凤凰官方直链 `qctv.fengshows.cn/live/xxx.flv` 无签名可放行但**边缘节点不稳**（4 个 IP 有 1 个抽风），个人中继（phenix）反而更稳。
9. NHK World Premium 的"风景视频"不是故障：日本深夜档 + 版权缺口垫片，黄金档北京 18:00 起。
10. 直播源验证的黄金标准：**清单 → 子清单/TS 分片 → ffprobe**，三步全过才算数。

## 7. 更新日志

- **2026-12-16**：中继架构成型并验收。台湾 10 台（每小时续票）、ABEMA 58 线、NHK 组上线；电影轮播迁 173.208；凤凰换官方流；半岛 thehlive 1.2MB/s；BBC 加备线；删 CNBC nmk 死线。配置 `@d343ff5`。
- **2026-12-06**：日剧字幕工程完成（12 集中日双语，Netflix 官方 CC + AI 译文，时轴适配立播 BD5）；`subs/kodoku/` 入库。
- **2026-11-29**：发现 OK影视 可进 LIBVIO 站（csp_Libvio）→ 4GTV 官方生态全图摸清。
- **2026-11-14~16**：配置分发从 GitHub 加速代理（gh-proxy/ghfast/ghproxy 全灭）迁到 jsDelivr testingcf `@sha` 钉版方案，沿用至今。
