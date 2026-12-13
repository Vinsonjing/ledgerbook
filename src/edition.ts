/**
 * 版本开关：lite（免费版）、pro（完整版）、personal（自己用）。
 *
 * 一套源码，两处差别：进阶模块在不在，manifest.id 叫什么。
 *
 * - lite（`node build.mjs production --lite`）：id `ledgerbook`。
 *   进阶模块连视图都不注册，设置页里没有授权区、没有购买卡片。
 *   市场那份就是它 —— 免费、完整的一本账。
 * - pro（默认，`node build.mjs production`）：id `ledgerbook-full`。
 *   五个进阶模块注册着，没码时收起来，填上码原样回来。只走网盘发给买家。
 * - personal：id `ledgerbook-personal`，多一个「按活跃天」，自己用。
 *
 * 为什么 id 要分开：市场更新会把同 id 的包整个换成它发布的那份 ——
 * 共用 id 就等于市场一更新，买家手里的完整版被打回免费版，还得再找一次安装包。
 * 分开之后市场只管免费版，完整版自己走自己的更新。
 *
 * 换 id 丢不了数据：账本在 vault 的 md 文件里，路径写在设置里，跟插件目录无关。
 * 只有 data.json 那点设置（路径、语言、模块开关）要搬一次 ——
 * 完整版首次启动会自己从 `ledgerbook/data.json` 抄过来，见 main.ts 的
 * `migrateSettingsFromLite`。两个 id 也不要同时启用，`settleEditionConflict`
 * 会在完整版启动时把免费版关掉。
 *
 * 为什么用 esbuild define 而不是运行时读配置：只有编译期字面量才能让
 * `if (LITE)` 整段被摇掉。包一层 typeof、或者从 settings 读，代码就全留下了。
 * 所以这里必须**直接引用** __LB_LITE__，不能绕。
 */
declare const __LB_LITE__: boolean;

export const LITE: boolean = __LB_LITE__;
