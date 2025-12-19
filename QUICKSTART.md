# IPA Distributor 快速开始指南

## 三行代码启动

### 1️⃣ 本地使用（默认推荐）

```bash
node index.js
```

✅ **特点**：
- 本地访问 `http://localhost:9001` - 完整功能（上传、删除、配置）
- 分享链接 `http://192.168.x.x:9001` - 只读预览（查看、扫码安装）
- 分享链接上看不到上传和删除按钮

---

### 2️⃣ 服务器部署（允许特定IP管理）

```bash
IPA_MODE=server IPA_ALLOWED_IPS="192.168.1.100" node index.js
```

✅ **特点**：
- 管理员IP (`192.168.1.100`) - 完整功能
- 其他访问者 - 只读预览
- 其他IP尝试上传会看到"权限不足"提示

---

### 3️⃣ 多管理员场景

```bash
IPA_MODE=server IPA_ALLOWED_IPS="192.168.1.100,192.168.1.101,10.0.0.50" node index.js
```

✅ **特点**：
- 3个管理员IP都有完整功能
- 其他IP只读访问

---

## 访问方式

### 本地启动后

| 方式 | 链接 | 功能 |
|------|------|------|
| 本机访问 | `http://localhost:9001` | ✅ 上传、删除、配置 |
| 局域网分享 | `http://192.168.x.x:9001` | 🔒 只读预览 |
| 移动设备 | 点击"点击安装"或扫二维码 | 📱 直接安装 |

---

## 前端表现对比

### 有权限（本地模式本地访问 / 服务端模式管理员IP）
```
📤 上传应用     ← 可见
📋 应用列表
  App1
    [详情] [删除]  ← 删除按钮可见
```

### 无权限（本地模式远程访问 / 服务端模式非管理员IP）
```
📌 分享预览模式  ← 显示此提示
此模式只能查看应用，无法上传或删除

📋 应用列表
  App1
    [详情]        ← 只有详情，无删除按钮
```

---

## 快速切换模式

### 从本地切换到服务端

**查看你的IP：**
```bash
# macOS / Linux
ifconfig

# Windows
ipconfig
```

**然后启动：**
```bash
IPA_MODE=server IPA_ALLOWED_IPS="你的IP" node index.js
```

---

## 常见问题秒答

**Q: 为什么分享链接看不到上传按钮？**
> A: 这是安全特性！在本地模式下，远程访问自动变为只读。

**Q: 如何让所有人都能上传？**
> A: `IPA_MODE=server node index.js` （不推荐，仅限受信任的内网）

**Q: 如何在云服务器上部署？**
> A: 使用 `IPA_MODE=server IPA_ALLOWED_IPS="你的管理员IP"` 启动，配合反向代理使用 HTTPS。

**Q: 能否后台运行？**
> A: 可以使用 `pm2` 或 `nohup`：
> ```bash
> nohup IPA_MODE=server IPA_ALLOWED_IPS="192.168.1.100" node index.js > server.log 2>&1 &
> pm2 start index.js --name "ipa-distributor"
> ```

---

## 配置模板

### 模板 1：家庭使用
```bash
node index.js
```

### 模板 2：公司内网
```bash
IPA_MODE=server IPA_ALLOWED_IPS="10.0.0.10,10.0.0.20" node index.js
```

### 模板 3：云服务器 + 管理员面板
```bash
# Nginx 反向代理 (https)
# 后端仅允许本地上传
IPA_MODE=server IPA_ALLOWED_IPS="127.0.0.1" node index.js
```

### 模板 4：Docker 容器
```bash
docker run -d \
  -p 9001:9001 \
  -e IPA_MODE=server \
  -e IPA_ALLOWED_IPS="192.168.1.100" \
  -v uploads:/app/uploads \
  ipa-distributor
```

---

## 深入学习

- 📖 详细部署指南：`DEPLOYMENT.md`
- 🔧 开发者指南：`CLAUDE.md`
- 💡 配置示例：`.env.example`
