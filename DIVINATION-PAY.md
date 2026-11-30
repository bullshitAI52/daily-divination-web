# 占卜网页版 · 注册与付款层（只在 VPS 副本上）

GitHub Pages 这份（index.html）是全免费的展示版，**没有**注册和付款：
Pages 是 HTTPS，调不通 VPS 上的 HTTP 账号/收款接口（浏览器混合内容拦截）。

带注册/付款的是 VPS 副本：**http://107.172.32.153/divination/**
（文件在 VPS 的 /var/www/html/my-website/divination/，index.html 同 Pages 版，
多注入一行 `<script src="/divination/divination-pay.js"></script>`。）

## divination-pay.js 怎么工作

- 右上角工具条：使用说明 / 登录·注册 / 开通完整版 ¥5，会员显示徽章。
- 账号走 PocketBase users（http://107.172.32.153:8090），与背单词、数学站共用；
  白名单 zwm64920093@gmail.com、64920093@qq.com 登录即会员。
- 会员存 PocketBase memberships 集合，product='divination'，付款确认后自动写入。
- 订单走同源 /xpay-api/（nginx 转发到 XPay :8888），沿用标识号备注 + 轮询 /pay/state。
- 免费规则：**每天免费 1 次**——点五大入口（看自己/问一件事/选择行动/看居住环境/
  看长期趋势）或抽牌入口（快速一抽等）算一次，计次存浏览器 localStorage
  （divUsageV1，按日期）；今日黄历/今日星象不计次。非会员超次点击被拦截并弹开通框。
- 注意：计次在浏览器本地，清缓存/换浏览器可绕过——¥5 小额场景够用，
  真要强校验需把计次搬到服务端。

## 改版流程

网页版空间改版后：重新导出单文件 → 更新 Pages 的 index.html →
把同一文件再放一份到 VPS divination/ 并重新注入 script 标签（或先注入再上传）。
