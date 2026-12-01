import obsidianmd from "eslint-plugin-obsidianmd";
import tseslint from "typescript-eslint";

/**
 * `npm run lint` 只跑两条硬规则（构建不等人）。
 * `npm run audit` 额外打开和社区审核直接相关的一整套 —— 提交前跑一遍，
 * 少一轮退件往返。其余规则先关着：现有代码量已经很大，一次全开只会淹掉真问题。
 */
const auditRules = {
	"obsidianmd/no-unsupported-api": "error",
	"obsidianmd/no-static-styles-assignment": "error",
	"obsidianmd/validate-manifest": "error",
	"obsidianmd/validate-license": "error",
	"obsidianmd/no-nodejs-modules": "error",
	"obsidianmd/no-forbidden-elements": "error",
	"obsidianmd/prefer-file-manager-trash-file": "error",
	"obsidianmd/prefer-get-language": "warn",
	"obsidianmd/detach-leaves": "warn",
	"obsidianmd/no-sample-code": "warn",
	"obsidianmd/no-global-this": "warn",
	"obsidianmd/no-await-chainable": "warn",
	"obsidianmd/hardcoded-config-path": "warn",
	"obsidianmd/platform": "warn",
	"obsidianmd/prefer-create-el": "warn",
	"obsidianmd/prefer-window-timers": "warn",
	"obsidianmd/prefer-instanceof": "warn",
	"obsidianmd/prefer-active-doc": "warn",
	"obsidianmd/vault/iterate": "warn",
	/* 审核面板上那几类 TS 告警，用同一条规则集在本地复现 */
	"@typescript-eslint/no-floating-promises": "error",
	"@typescript-eslint/no-misused-promises": "error",
	"@typescript-eslint/no-unnecessary-type-assertion": "warn",
	"@typescript-eslint/no-unsafe-assignment": "warn",
	"@typescript-eslint/no-unsafe-member-access": "warn",
	"@typescript-eslint/await-thenable": "warn",
	"@typescript-eslint/no-unused-vars": "warn"
};

export default [
	{
		files: ["src/**/*.ts"],
		languageOptions: {
			parser: tseslint.parser,
			parserOptions: {
				project: "./tsconfig.json",
				tsconfigRootDir: import.meta.dirname,
				sourceType: "module"
			}
		},
		plugins: { obsidianmd, "@typescript-eslint": tseslint.plugin }
	},
	{
		files: ["src/**/*.ts"],
		rules: {
			"obsidianmd/no-unsupported-api": "error",
			"obsidianmd/no-static-styles-assignment": "error"
		}
	},
	{
		// 审计专用：eslint --config 同名文件无法分档，所以靠 AUDIT=1 打开扩展集
		files: ["src/**/*.ts"],
		rules: process.env.AUDIT === "1" ? auditRules : {}
	}
];

