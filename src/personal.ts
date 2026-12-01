/**
 * 个人版开关。
 *
 * 「按活跃天」这个计价基准，分母来自训练打卡 —— 而打卡住在「生活日志 / fit-log」那个插件里。
 * 别人装了账本、没装那个插件，这个选项只会永远退化成自然日，摆出来纯属误导，
 * 所以公开发行版里干脆不出现：
 *
 * - 默认（公开版，node build.mjs production）：选项隐藏，基准一律按「按天」，
 *   不去读别的插件的 store，也不挂别人的事件。老账本里如果真存着 basis: "active"，
 *   按「按天」显示（字段不动，不丢数据）
 * - 个人版（node build.mjs production --personal）：原样保留，我自己那台机器上用
 *
 * 做法：build.mjs 用 esbuild 的 define 把 __LB_PERSONAL__ 换成字面量 true / false。
 * 所以这里必须是**直接引用**，不能包 typeof 之类的运行时判断 —— 包一层，esbuild 就
 * 折不掉 `if (PERSONAL)`，个人版独有的代码和文案会照样留在发行版的 main.js 里。
 * 跑测试和预览页时由 vitest.config.ts / 打包命令各自 define 成 false。
 */
declare const __LB_PERSONAL__: boolean;

export const PERSONAL: boolean = __LB_PERSONAL__;
