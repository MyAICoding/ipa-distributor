# IPA Distributor v2.0 变更日志

## 新增功能

### 1. 访问控制系统
- **本地模式（默认）** - 仅本地可上传和删除，分享链接只读
- **服务端模式** - 支持配置特定IP列表控制权限
- 后端自动检测请求来源IP，动态调整权限
- 前端自动隐藏无权限用户的操作按钮

### 2. 灵活的部署配置
- 使用环境变量控制运行模式
- 支持多个管理员IP配置
- 易于容器化部署（Docker/Kubernetes）
- 支持反向代理和负载均衡场景

### 3. 安全特性
- 分享链接完全只读
- 权限检查在后端强制执行
- 403 Forbidden 错误提示
- 启动时显示访问控制配置信息

---

## 核心改动

### 后端 (index.js)

#### 新增函数
```javascript
// 检查是否为本地请求
function isLocalRequest(req)

// 检查是否允许上传/删除操作
function canUpload(req)
```

#### 修改端点

**POST /upload** - 上传端点
- 增加权限检查（第93行）
- 无权限返回 403 Forbidden

**DELETE /api/apps/:appId** - 删除端点
- 增加权限检查（第211行）
- 无权限返回 403 Forbidden

#### 新增端点

**GET /api/access-mode** - 获取访问模式
- 返回当前用户的权限状态
- 返回全局运行模式

#### 启动信息
- 显示当前运行模式
- 显示允许的管理员IP列表

---

### 前端 (HTML/JavaScript)

#### list.html 改动
- 新增 `checkAccessMode()` 函数
- 检测是否为只读模式
- 只读模式下隐藏上传界面
- 无权限用户不显示删除按钮

#### app-detail.html 改动
- 新增 `checkAccessMode()` 函数
- 无权限用户不显示删除按钮

#### 新增功能
- 自动检测权限状态
- 显示"📌 分享预览模式"提示
- 动态渲染UI元素

---

## 环境变量配置

### IPA_MODE
```bash
local   # 默认值 - 仅本地上传
server  # 服务端模式 - 支持远程上传
```

### IPA_ALLOWED_IPS
```bash
"192.168.1.100,192.168.1.200"  # 逗号分隔的IP列表
```

### IPA_SHARE_ONLY_VIEW
```bash
true/false  # 预留参数
```

---

## 使用示例

### 示例 1：本地使用（默认）
```bash
node index.js
```
- 本地：完整功能
- 远程：只读预览

### 示例 2：单个管理员
```bash
IPA_MODE=server IPA_ALLOWED_IPS="192.168.1.100" node index.js
```
- 192.168.1.100：完整功能
- 其他IP：只读预览

### 示例 3：多个管理员
```bash
IPA_MODE=server IPA_ALLOWED_IPS="10.0.0.10,10.0.0.20" node index.js
```
- 10.0.0.10 和 10.0.0.20：完整功能
- 其他IP：只读预览

### 示例 4：云服务器部署
```bash
IPA_MODE=server IPA_ALLOWED_IPS="127.0.0.1" node index.js
```
- 结合 Nginx 反向代理
- 通过反向代理的管理面板只读
- 直接服务器访问有完整功能

---

## 文件变更

### 修改文件
- `index.js` - 添加访问控制逻辑
- `public/list.html` - 前端权限检测
- `public/app-detail.html` - 前端权限检测
- `CLAUDE.md` - 更新开发指南

### 新增文件
- `DEPLOYMENT.md` - 详细部署指南（含多个场景示例）
- `QUICKSTART.md` - 快速开始指南
- `.env.example` - 环境变量配置示例
- `CHANGELOG_v2.md` - 本文件

---

## 向后兼容性

✅ **完全兼容**
- 默认行为不变（本地模式）
- 现有配置无需修改
- 无数据迁移需要

---

## 迁移指南

### 从旧版本升级
1. 更新 `index.js`
2. 更新前端文件 (`public/*.html`)
3. 无需修改现有数据
4. 直接启动即可（使用本地模式）

### 切换到服务端模式
1. 获取管理员IP地址
2. 使用环境变量启动
3. 前端自动适配

---

## API 变更

### 新增 API

**GET /api/access-mode**
```json
{
  "success": true,
  "readOnly": false,
  "canManage": true,
  "mode": "local"
}
```

### 修改 API 返回

**POST /upload** - 无权限时
```json
{
  "success": false,
  "message": "只能从本地上传 IPA 文件"
}
// HTTP 403 Forbidden
```

**DELETE /api/apps/:appId** - 无权限时
```json
{
  "success": false,
  "message": "只能从本地删除应用"
}
// HTTP 403 Forbidden
```

---

## 性能影响

- ✅ 无性能损失
- ✅ IP检测开销极小（<1ms）
- ✅ 前端检测异步，不阻塞UI

---

## 已知限制

1. 在 NAT 后面的场景下，IP检测可能不准确
   - **解决方案**：使用 Nginx 配置 `X-Forwarded-For` 头

2. IPv6 支持有限
   - **解决方案**：当前支持 IPv4，可在 `isLocalRequest` 函数中扩展

---

## 后续增强方向

- [ ] Token/密钥认证支持
- [ ] OAuth/LDAP 集成
- [ ] 审计日志记录
- [ ] 更细粒度的权限控制
- [ ] Web 管理后台快速切换模式

