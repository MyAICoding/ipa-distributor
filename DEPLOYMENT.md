# IPA Distributor 部署和配置指南

## 概述

IPA Distributor 支持两种运行模式：

1. **本地模式 (Local Mode)** - 默认配置，仅允许本地上传和管理
2. **服务端模式 (Server Mode)** - 用于部署到服务器，可配置允许的上传 IP

## 运行模式详解

### 本地模式 (默认)

**特点：**
- 仅本地 (127.0.0.1 / localhost) 可以上传 IPA 和删除应用
- 其他网络访问只能查看应用列表和下载 IPA
- 分享链接是只读的

**启动命令：**
```bash
node index.js
```

或显式设置：
```bash
IPA_MODE=local node index.js
```

**访问场景：**
- 本地访问 `http://localhost:9001` - 完整管理功能（上传、删除、配置）
- 分享链接 `http://[局域网IP]:9001` - 只读预览（查看、扫码安装）

---

### 服务端模式 (Server Mode)

**特点：**
- 所有网络都可以访问（无 IP 限制）
- 支持配置特定 IP 可进行上传操作
- 适合部署在公网或专用服务器上

**启动命令：**
```bash
IPA_MODE=server node index.js
```

**场景 1：完全开放（不推荐用于生产环境）**
```bash
IPA_MODE=server node index.js
```
所有访问者都有上传和删除权限。

**场景 2：限制上传 IP（推荐）**
```bash
IPA_MODE=server IPA_ALLOWED_IPS="192.168.1.100,192.168.1.200" node index.js
```
只有指定 IP 可以上传和删除，其他 IP 只读。

**场景 3：仅允许本地上传，但服务器可远程访问**
```bash
IPA_MODE=server IPA_ALLOWED_IPS="127.0.0.1" node index.js
```
虽然在服务端运行，但只有本机 (127.0.0.1) 可以上传和删除。

---

## 环境变量配置

### IPA_MODE
- **默认值**: `local`
- **可选值**: `local` | `server`
- **说明**: 应用的运行模式

### IPA_ALLOWED_IPS
- **默认值**: 空字符串（未设置时无IP限制）
- **格式**: 逗号分隔的IP列表
- **示例**: `192.168.1.100,10.0.0.50`
- **仅在 server 模式下有效**

### IPA_SHARE_ONLY_VIEW
- **默认值**: `false`
- **可选值**: `true` | `false`
- **说明**: 分享模式是否为只读（预留参数，当前由自动检测）

---

## 部署场景示例

### 场景 1：局域网内分享（推荐）
```bash
# 默认本地模式
node index.js
```
- 本地：`http://localhost:9001` - 完整功能
- 其他设备：`http://192.168.1.x:9001` - 只读预览

---

### 场景 2：部署到 Linux 服务器（仅管理员上传）
```bash
# 使用 systemd 服务
sudo vi /etc/systemd/system/ipa-distributor.service
```

**服务文件内容：**
```ini
[Unit]
Description=IPA Distributor Service
After=network.target

[Service]
Type=simple
User=app-user
WorkingDirectory=/opt/ipa-distributor
Environment="IPA_MODE=server"
Environment="IPA_ALLOWED_IPS=192.168.1.100"
ExecStart=/usr/bin/node /opt/ipa-distributor/index.js
Restart=on-failure
RestartSec=10

[Install]
WantedBy=multi-user.target
```

**启动服务：**
```bash
sudo systemctl enable ipa-distributor
sudo systemctl start ipa-distributor
```

---

### 场景 3：Docker 部署
```dockerfile
FROM node:20-alpine

WORKDIR /app
COPY . .
RUN npm install

ENV IPA_MODE=server
ENV IPA_ALLOWED_IPS="192.168.1.100"

EXPOSE 9001
CMD ["node", "index.js"]
```

**构建和运行：**
```bash
docker build -t ipa-distributor .
docker run -d \
  -p 9001:9001 \
  -e IPA_MODE=server \
  -e IPA_ALLOWED_IPS="192.168.1.100" \
  -v /opt/uploads:/app/uploads \
  ipa-distributor
```

---

### 场景 4：多管理员场景
```bash
# 允许多个管理员 IP 上传
IPA_MODE=server IPA_ALLOWED_IPS="192.168.1.100,192.168.1.101,10.0.0.50" node index.js
```

---

## 切换运行模式

### 从本地模式切换到服务端模式

**当前配置（本地模式）：**
```bash
node index.js
```

**切换到服务端模式（完全开放）：**
```bash
IPA_MODE=server node index.js
```

**切换到服务端模式（限制管理员IP）：**
```bash
# 先获取当前机器的 IP
ifconfig  # macOS/Linux
ipconfig  # Windows

# 然后启动
IPA_MODE=server IPA_ALLOWED_IPS="192.168.x.x" node index.js
```

---

## 前端表现

### 本地模式
- **本地访问**：显示上传界面和删除按钮
- **远程访问**：显示"📌 分享预览模式"提示，隐藏上传界面和删除按钮

### 服务端模式

#### 允许此IP上传
- 显示上传界面和删除按钮

#### 不允许此IP上传
- 显示"📌 分享预览模式"提示，隐藏上传界面和删除按钮

---

## 常见问题

### Q: 如何知道当前运行的是什么模式？
A: 查看启动时的日志输出：
```
==================================================
服务已启动!
管理界面: http://192.168.1.x:9001
IPA 存放目录: /path/to/uploads

访问控制配置:
  模式: 本地模式 (仅本地可上传)
==================================================
```

### Q: 我想让所有网络都能上传（不推荐），怎么配置？
A: 使用以下命令：
```bash
IPA_MODE=server node index.js
```
**注意：这样会允许任何人上传和删除，请仅在受信任的内网使用。**

### Q: 如何在部署后修改允许上传的 IP？
A: 重新启动服务时使用新的 IP 列表：
```bash
# 停止当前服务
# 按 Ctrl+C

# 重新启动，使用新的 IP
IPA_MODE=server IPA_ALLOWED_IPS="新IP1,新IP2" node index.js
```

### Q: 分享链接可以看到删除按钮吗？
A:
- **本地模式**：远程访问看不到删除按钮
- **服务端模式**：取决于你的 IP 是否在允许列表中

### Q: 如何恢复到完全本地模式？
A: 直接运行：
```bash
node index.js
```
（或显式设置）
```bash
IPA_MODE=local node index.js
```

---

## 安全建议

1. **生产环境必须使用限制IP**
   ```bash
   IPA_MODE=server IPA_ALLOWED_IPS="管理员IP" node index.js
   ```

2. **配置 HTTPS 反向代理**
   - 使用 Nginx 或 Apache 提供 HTTPS 支持
   - 配置 SSL 证书和自签名证书

3. **添加认证层**
   - 在反向代理层添加 Basic Auth
   - 或在应用前面部署认证网关

4. **定期备份**
   - 定期备份 `uploads/` 目录
   - 备份应用元数据存储

5. **监控日志**
   - 记录所有上传/删除操作
   - 监控异常流量

---

## 技术细节

### IP 检测逻辑
```javascript
function isLocalRequest(req) {
    const clientIP = req.headers['x-forwarded-for']?.split(',')[0].trim() ||
                     req.connection.remoteAddress ||
                     req.socket.remoteAddress ||
                     req.ip;

    const cleanIP = clientIP.replace(/^::ffff:/, '');

    return cleanIP === '127.0.0.1' ||
           cleanIP === 'localhost' ||
           cleanIP === LOCAL_IP;
}
```

### 反向代理配置
使用 `x-forwarded-for` 头正确识别真实客户端 IP：

**Nginx 配置示例：**
```nginx
location / {
    proxy_pass http://localhost:9001;
    proxy_set_header X-Forwarded-For $remote_addr;
    proxy_set_header X-Forwarded-Proto $scheme;
}
```

---

## 故障排查

### 问题：远程无法访问
**解决方案：**
- 检查防火墙是否开放 9001 端口
- 检查 IP 地址是否正确
- 尝试 `ping` 和 `curl` 进行连通性测试

### 问题：远程可以访问但无法上传
**解决方案：**
- 检查运行模式是否为 `local`
- 检查 IP 是否在 `IPA_ALLOWED_IPS` 列表中
- 查看启动日志中的访问控制配置

### 问题：配置后仍然不生效
**解决方案：**
- 确保使用了正确的环境变量
- 重新启动服务
- 检查日志中的配置显示

