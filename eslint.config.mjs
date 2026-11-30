import obsidianmd from "eslint-plugin-obsidianmd";
import tseslint from "typescript-eslint";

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
		plugins: { obsidianmd },
		rules: {
			"obsidianmd/no-unsupported-api": "error",
			"obsidianmd/no-static-styles-assignment": "error"
		}
	}
];
