# `claude-code-cn-doctor`

一键诊断 **Claude Code / Codex CLI / Gemini CLI** 国内直连网络延迟、代理环境变量冲突，并自动写入安全配置的开源命令行工具。

## 使用方法

```bash
# 1. 运行连通性与本地环境诊断
npx -y github:koso-cc/claude-code-cn-doctor

# 2. 一键写入 ~/.claude/settings.json（自动备份旧配置）
npx -y github:koso-cc/claude-code-cn-doctor --apply --key sk-your-vand-key
```

## 获取直连 API Key（免海外信用卡）

- 🎁 新用户填注册码 **`CHUHAI-AI`** 免费领 **¥5.00 体验金**：https://vand.app/register?promo=CHUHAI-AI
- 💳 免注册自助购买 ¥20 / ¥98 / ¥288 额度兑换卡：https://chuhai168.net/product/38311
- 📖 完整接入指南：https://vand.app/guides/claude-code

## License

MIT
