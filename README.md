# ChatGPT 订阅计算器与选购指南

输入月费和一年内的付费月数，计算 ChatGPT Plus 或 Pro 的年度预算。遇到订阅提前失效，可以用第二个计算器复核按剩余天数退款的金额。**下载后双击 `index.html` 就能使用**，无需安装、登录或连接外部接口。

[选购、开票和售后指南](docs/guide.md) · [金额算法](lib/money.js) · [参与维护](CONTRIBUTING.md) · [MIT 许可](LICENSE)

![桌面版计算器示例，每月 158 元，付费 12 个月的预算是 1896 元](docs/preview.png)

## 先试三个例子

| 想知道什么 | 输入 | 计算结果 |
| --- | --- | --- |
| 一年只订 9 个月花多少 | 月费 ¥158，付费 9 个月 | 合计 ¥1,422，摊到全年每月 ¥118.50 |
| 两个方案每月差 ¥10，一年差多少 | 月费 ¥158 和 ¥168，各 12 个月 | ¥1,896 和 ¥2,016，差 ¥120 |
| 已确认适用按天质保，中途失效退多少 | 实付 ¥145，核定剩 15 天 | ¥72.50，先乘天数再除以 30 |

- **年度预算**支持 1 到 12 个付费月，可选示例或自填人民币实付。折合月均支出用总额除以 12。不假设能按年购买，也不自动换汇。
- **退款估算**只演示按 30 天等比例退费的特定条款。未开通、资格未知、封号等例外、官方或其他渠道订单不会套用公式。预算与退款金额分开保存于当前页面，刷新后恢复默认值。
- **下单前核对**提供账号归属、有效期、收费与开票、访问权限、退款范围五项清单。结果可以复制或打印。不要向任何人提交密码、验证码或登录会话。
- **离线运行**页面使用本地文件，无外部字体、统计脚本、接口请求或持久化存储。只有主动查看参考链接才会离开页面。复制会写入系统剪贴板，打印使用设备的打印对话框。

## 只在项目赶工时需要更多额度，怎么算？

先分清是某项任务达到上限，还是整个月都需要更高的额度。比如 Codex 任务中断，可以对照 AIPlusGate 的[用量和重置时间说明](https://aiplusgate.com/guides/chatgpt-codex-shared-usage/#usage-settings)，找到与提示相符的用量条目。以自己账号显示的重置时间为准。

如果只在两个月赶工，先算 10 个月原套餐的费用，再算 2 个月新套餐的费用，把两次合计相加。假设原套餐每月 150 元，新套餐每月 300 元，全年就是 `150 × 10 + 300 × 2 = 2,100 元`。这个例子假设按完整账期切换，月中换档的补款或抵扣要另查账单。

## 从 GitHub 使用

可以直接[在线试算](https://wenjiejiang413.github.io/chatgpt-subscription-guide/)，也可以下载离线版。

打开仓库的 **Code → Download ZIP**，完整解压后打开根目录的 `index.html`。保持 `assets`、`data`、`lib` 相对位置不变。直接在 GitHub 文件页查看 HTML 只能看到源代码。

如果只想读文字，请看[中文指南](docs/guide.md)。它区分了官网、应用商店和第三方订单，列出取消续费、核对收款渠道、开票和售后所需的公开资料。

## 开发与复核

浏览器运行不需要 Node.js。使用命令行或跑测试建议用 Node.js 24，无需安装任何 npm 依赖。

```sh
node cli.js budget 158 9
node cli.js refund 145 15
node --test
```

命令行输出 JSON。金额以整数分传递，字段 `resultCents` 适合程序使用，`display` 用于展示。无效参数写入标准错误并返回非零退出码。

```js
const { parseCents, annual, refund, formatCents } = require('./lib/money.js');
const paid = parseCents('145.00');
console.log(formatCents(annual(paid, 12))); // 1,740.00
console.log(formatCents(refund(paid, 15))); // 72.50
```

单笔输入范围为 0 至 999999.99 元。按十进制解析，最多两位小数，不接受千分位、货币符号或科学计数法。手动输入框最长 12 个字符，超长会提示。退款按 `实付整数分 × 核定剩余天数 ÷ 30` 计算，最终只做一次四舍五入。这里的舍入方式是工具约定，实际处理以原渠道核定为准。

计费逻辑在 [lib/money.js](lib/money.js)，公开示例在 [data/plans.js](data/plans.js)，测试见 [test](test/)。浏览器逻辑使用普通脚本，兼容本地文件和子目录。推送或拉取请求时，[GitHub Actions 工作流](.github/workflows/test.yml)会运行测试。

## 部署静态页

项目无需构建。发布者可在 GitHub 的 **Settings → Pages** 选择从分支部署，指定 `main` 和 `/(root)`。仓库已包含 `.nojekyll`。按 GitHub 显示的实际地址核对相对资源和两个算例。

保持工具的非交易用途，不要加入收银台或收集用户资料的表单。参见 [Pages 发布源配置](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)与[使用限制](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits)。

## 资料与利益披露

AIPlusGate 维护本项目，同时经营第三方订阅服务，与 OpenAI、Apple 无隶属或官方授权关系。示例是维护方自身公开报价，不能证明商家履约，也不构成平台排名。人民币样例和售后条款核对日期为 **2026-12-27**。价格可能变化，购买时的合同与原始凭证优先。

[官方套餐](https://chatgpt.com/pricing/) · [账号使用条款](https://openai.com/policies/terms-of-use/) · [示例报价](https://aiplusgate.com/#plans) · [商家售后规则](https://aiplusgate.com/terms/) · [隐私说明](https://aiplusgate.com/privacy/)

欢迎通过公开来源和可复算的例子改进项目。不要在 Issue、提交记录或评论里粘贴真实订单、个人资料、Cookie、Session、令牌或卡密。

本项目原创代码和文档采用 [MIT License](LICENSE)。第三方产品名称与商标归各自权利人所有。
