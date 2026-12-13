import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";

/**
 * 单元测试只跑纯逻辑（金额解析、CSV、日期、选择器、模块开关）。
 *
 * Obsidian 的 `obsidian` 包只有类型、没有运行时代码，所以指到 test/obsidian-stub.ts：
 * 那个 stub 本来就是预览页用的，两边共用一份，省得维护两套假的 API。
 */
export default defineConfig({
	resolve: {
		alias: {
			obsidian: fileURLToPath(new URL("./test/obsidian-stub.ts", import.meta.url))
		}
	},
	// 测试跑的是公开的完整版：按活跃天在发行版里不存在，lite 也不是默认产物
	define: { __LB_PERSONAL__: "false", __LB_LITE__: "true" },
	test: {
		include: ["tests/**/*.test.ts"],
		environment: "node",
		reporters: ["dot"]
	}
});
