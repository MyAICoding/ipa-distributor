# IPA 分发助手

一个功能完整的 iOS IPA 应用内网分发工具，支持多应用管理、灵活的图床配置、二维码扫码安装等特性。

## 功能特性

- 📱 **Web 界面管理**: 图形化界面上传和管理 IPA 文件
- 🔗 **多图床支持**: 支持 Catbox、GitHub、Gitee、自定义服务器等多个图床服务
- 📲 **二维码安装**: 生成二维码，手机扫码即可安装（Web 和 CLI 都支持）
- 🔐 **自签应用支持**: 无需证书，轻松分发自签名 IPA
- 📝 **应用列表管理**: 缓存应用记录，一次上传永久保存
- 🗑️ **应用删除**: 支持删除应用及关联的 IPA 文件
- 🌐 **内网分发**: 局域网内共享，方便团队使用
- 🖥️ **CLI 支持**: 命令行工具支持自动化流程，包括终端二维码显示
- 🎨 **灵活的图床配置**: 支持多个图床服务商，无需重启即可切换
- ⚙️ **自定义服务器**: 高度灵活的配置，适配任何 HTTP 文件上传接口

## 系统要求

- Node.js 20.0 或更高版本
- npm 或 yarn 包管理器
- iOS 设备（用于安装）

## 安装和使用

### 1. 克隆项目并安装依赖

```bash
git clone <repository-url>
cd ipa-distributor
npm install
```

### 2. 启动服务

```bash
node index.js
```

启动后，控制台会输出：

```
服务已启动!
管理界面: http://192.168.x.x:9001
IPA 存放目录: /path/to/ipa-distributor/uploads
```

### 3. 访问界面

在任何设备的浏览器中打开显示的 URL（例如：`http://192.168.x.x:9001`）

## 使用方式

### Web 界面

#### 应用管理列表

- 访问首页 `http://[local-ip]:9001` 查看所有已上传的应用
- 显示应用名称、版本号、Bundle ID 等信息
- 支持应用搜索和排序
- 支持拖拽上传新应用

#### 上传新应用

1. 在列表页面点击"上传新应用"按钮或拖拽 IPA 文件
2. 选择 IPA 文件
3. 等待解析完成，自动跳转到应用详情页

#### 应用详情页

- URL: `http://[local-ip]:9001/app/[app-id]`
- 显示应用信息：名称、版本、Bundle ID
- 显示二维码：iPhone 用户可直接扫码安装
- 安装链接：可复制链接分享给其他设备

#### 删除应用

- 在应用详情页点击"删除应用"按钮
- 系统将删除 IPA 文件和应用记录

#### 图床配置

- 点击应用列表右上角的 ⚙️ 图标
- 或直接访问 `http://[local-ip]:9001/settings.html`
- 查看当前使用的图床
- 添加、编辑、删除图床配置
- 在已配置的图床中切换（无需重启服务）

### CLI 使用

用于自动化流程和脚本集成：

```bash
# 基本用法：上传 IPA 并显示二维码
node cli.js path/to/app.ipa

# 隐藏二维码（用于自动化脚本）
node cli.js app.ipa --no-qrcode

# 查看图床配置
node cli.js config

# 查看帮助
node cli.js help
```

**CLI 功能**：
- ✅ 解析 IPA 文件信息
- ✅ 在终端显示 ASCII 二维码
- ✅ 生成安装链接
- ✅ 显示图床配置
- ✅ 支持 CI/CD 集成

**示例输出**：

```
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
✅ IPA 处理成功！

📱 应用名称:   MyApp
📦 Bundle ID:  com.example.app
📌 版本号:     1.0.0
🔗 安装链接:   itms-services://...
📍 Plist URL:  https://...
🌐 IPA 下载:   http://192.168.1.100:9001/uploads/...

📱 iOS 扫描二维码安装：

███████████████████
██ ▄▄▄▄▄ █▌▗▀▌ ▄▄▄▄▄ ██
██ █   █ █▐▄▖█ █   █ ██
██ █▄▄▄█ █ ▐█▌ █▄▄▄█ ██
██▄▄▄▄▄▄▄█ ▀▀▌▄▄▄▄▄▄▄██
███████████████████
```

## 工作原理

### iOS 安装流程

```
1. 上传 IPA 文件
        ↓
2. 解析应用信息（Bundle ID、版本等）
        ↓
3. 生成 Manifest.plist（包含应用元数据和 IPA 下载链接）
        ↓
4. 上传 Plist 到配置的图床获得 HTTPS 链接
        ↓
5. 生成 itms-services:// 协议 URL
        ↓
6. 生成二维码或提供链接
        ↓
7. 手机扫码或点击链接安装
```

### 双层托管策略

- **IPA 文件**: 由本地 Express 服务器提供（`http://local-ip:9001/uploads/xxx.ipa`）
- **Manifest 文件**: 上传到配置的图床获得 HTTPS（iOS 要求 Manifest 必须是 HTTPS）
- **应用记录**: 本地 JSON 数据库缓存

## 图床配置指南

### 支持的图床类型

#### 1. Catbox.moe（默认、无需配置）

Catbox.moe 是完全免费的图床服务，无需任何配置，默认已启用。

**特点**：
- 完全免费
- 无需注册或 API 密钥
- 文件保留期限约 30 天
- 响应快速

#### 2. GitHub

利用 GitHub 仓库存储 Plist 文件，适合长期保存。

**配置步骤**：

1. 创建一个新的 GitHub 仓库（建议命名为 `ipa-plist`）
2. 生成 Personal Access Token：
   - 访问 https://github.com/settings/tokens
   - 点击 "Generate new token"
   - 选择 `repo` 权限范围
   - 复制生成的 token
3. 在设置页面添加配置：
   - **用户名**: 你的 GitHub 用户名
   - **仓库名**: 你创建的仓库名
   - **Token**: 复制的 Personal Access Token
   - **分支**: `main` 或 `master`

#### 3. Gitee（国内推荐）

码云，国内加速，适合国内用户使用。

**配置步骤**：

1. 创建一个新的 Gitee 仓库（建议命名为 `ipa-plist`）
2. 生成个人令牌：
   - 访问 https://gitee.com/profile/personal_access_tokens
   - 创建新的令牌，选择 `projects` 权限
   - 复制生成的令牌
3. 在设置页面添加配置：
   - **用户名**: 你的 Gitee 用户名
   - **仓库名**: 你创建的仓库名
   - **个人令牌**: 复制的令牌
   - **分支**: `master`

#### 4. 自定义服务器（最灵活）

如果你有自己的服务器，可以配置自定义上传方案。IPA 分发助手支持高度灵活的请求参数和响应解析配置。

**基础配置**：

- **上传 URL**: 你的服务器上传端点（必填）
- **请求方法**: POST 或 PUT（必填，默认 POST）
- **文件字段名**: 服务器期望的文件字段名（默认 `file`）
- **额外字段**: 需要发送的额外表单字段（JSON 格式）
- **自定义请求头**: 自定义 HTTP 请求头（JSON 格式）
- **URL 字段路径**: 响应中 URL 的字段路径（支持嵌套，如 `data.url`）
- **响应类型**: `json` 或 `text`

**简单示例**：

如果你的服务器 API 如下：

```bash
POST /upload
Content-Type: multipart/form-data

参数：file

响应：
{
  "url": "https://example.com/files/manifest.plist"
}
```

则配置为：

```
上传 URL: https://example.com/upload
请求方法: POST
文件字段名: file
额外字段: {}
自定义请求头: {}
URL 字段路径: url
响应类型: json
```

**复杂示例**：

如果你的服务器需要认证和额外参数：

```bash
POST /api/upload
Authorization: Bearer token
Content-Type: multipart/form-data

参数：file, userId

响应：
{
  "code": 0,
  "data": {
    "fileUrl": "https://cdn.example.com/plist/manifest.plist"
  }
}
```

则配置为：

```
上传 URL: https://example.com/api/upload
请求方法: POST
文件字段名: file
额外字段: {"userId": "your-user-id"}
自定义请求头: {"Authorization": "Bearer your-token"}
URL 字段路径: data.fileUrl
响应类型: json
```

更多配置示例和详细说明，请参考 [CUSTOM_SERVER.md](CUSTOM_SERVER.md)。

## API 接口文档

### Web API

#### 获取应用列表

```http
GET /api/apps
```

响应：

```json
{
  "success": true,
  "apps": [
    {
      "id": "com.example.app-1702956600000",
      "bundleId": "com.example.app",
      "name": "MyApp",
      "version": "1.0.0",
      "ipaFile": "uploads/1702956600000-app.ipa",
      "plistUrl": "https://catbox.moe/xxxxx.plist",
      "installUrl": "itms-services://?action=download-manifest&url=https://...",
      "qrCode": "data:image/png;base64,...",
      "uploadedAt": "2024-12-18T10:30:00Z"
    }
  ]
}
```

#### 获取单个应用详情

```http
GET /api/apps/:appId
```

响应：

```json
{
  "success": true,
  "app": {
    "id": "com.example.app-1702956600000",
    "bundleId": "com.example.app",
    "name": "MyApp",
    "version": "1.0.0",
    "ipaFile": "uploads/1702956600000-app.ipa",
    "plistUrl": "https://catbox.moe/xxxxx.plist",
    "installUrl": "itms-services://?action=download-manifest&url=https://...",
    "qrCode": "data:image/png;base64,...",
    "uploadedAt": "2024-12-18T10:30:00Z"
  }
}
```

#### 上传 IPA

```http
POST /upload
Content-Type: multipart/form-data

参数：
- file: <ipa-file>
```

响应：

```json
{
  "success": true,
  "appName": "MyApp",
  "version": "1.0.0",
  "bundleId": "com.example.app",
  "installUrl": "itms-services://?action=download-manifest&url=https://...",
  "qrCode": "data:image/png;base64,...",
  "plistUrl": "https://catbox.moe/xxxxx.plist",
  "appId": "com.example.app-1702956600000"
}
```

#### 删除应用

```http
DELETE /api/apps/:appId
```

响应：

```json
{
  "success": true,
  "message": "应用 MyApp 已删除",
  "app": { ... }
}
```

#### 搜索应用

```http
GET /api/search?q=keyword
```

响应：

```json
{
  "success": true,
  "apps": [ ... ]
}
```

#### 获取图床配置

```http
GET /api/uploader
```

响应：

```json
{
  "success": true,
  "config": {
    "active": "catbox",
    "uploaders": {
      "catbox": { "name": "Catbox.moe", "type": "catbox", ... },
      "github": { "name": "GitHub", "type": "github", ... }
    }
  },
  "templates": { ... }
}
```

#### 获取当前活跃图床

```http
GET /api/uploader/active
```

响应：

```json
{
  "success": true,
  "uploader": {
    "name": "Catbox.moe",
    "type": "catbox",
    "description": "..."
  }
}
```

#### 设置活跃图床

```http
POST /api/uploader/active
Content-Type: application/json

{
  "key": "catbox"
}
```

响应：

```json
{
  "success": true,
  "message": "已切换到 Catbox.moe",
  "uploader": { ... }
}
```

#### 添加或更新图床配置

```http
POST /api/uploader/config
Content-Type: application/json

{
  "key": "my-github",
  "name": "My GitHub Repo",
  "type": "github",
  "config": {
    "username": "octocat",
    "repo": "ipa-plist",
    "token": "ghp_xxxxx",
    "branch": "main"
  }
}
```

响应：

```json
{
  "success": true,
  "message": "配置已保存",
  "uploader": { ... }
}
```

#### 删除图床配置

```http
DELETE /api/uploader/:key
```

响应：

```json
{
  "success": true,
  "message": "配置已删除"
}
```

## 数据存储

### 应用记录格式

应用信息存储在 `data/apps.json` 中：

```json
{
  "apps": [
    {
      "id": "com.example.app-1702956600000",
      "bundleId": "com.example.app",
      "name": "MyApp",
      "version": "1.0.0",
      "ipaFile": "uploads/1702956600000-app.ipa",
      "plistUrl": "https://catbox.moe/xxxxx.plist",
      "installUrl": "itms-services://?action=download-manifest&url=https://...",
      "qrCode": "data:image/png;base64,...",
      "uploadedAt": "2024-12-18T10:30:00Z"
    }
  ]
}
```

### 图床配置格式

图床配置存储在 `config/uploader.json` 中：

```json
{
  "activeUploader": "catbox",
  "uploaders": {
    "catbox": {
      "name": "Catbox.moe",
      "type": "catbox",
      "description": "免费图床，无需配置",
      "config": {}
    },
    "github": {
      "name": "GitHub",
      "type": "github",
      "description": "利用仓库存储",
      "config": {
        "username": "octocat",
        "repo": "ipa-plist",
        "token": "ghp_xxxxx",
        "branch": "main"
      }
    },
    "my-server": {
      "name": "My Server",
      "type": "custom",
      "description": "自定义服务器",
      "config": {
        "uploadUrl": "https://example.com/upload",
        "method": "POST",
        "requestConfig": {
          "fileField": "file",
          "extraFields": {},
          "headers": {}
        },
        "responseConfig": {
          "urlField": "url",
          "type": "json"
        }
      }
    }
  }
}
```

## 项目结构

```
ipa-distributor/
├── README.md                    # 项目说明文档
├── CLAUDE.md                    # Claude Code 开发指南
├── CUSTOM_SERVER.md             # 自定义服务器配置指南
├── package.json                 # 项目依赖
├── index.js                     # Express 服务器 & Web API
├── cli.js                       # CLI 工具
├── utils/
│   ├── storage.js              # 应用记录存储管理
│   ├── uploader.js             # 多图床上传工具
│   ├── uploader-config.js      # 图床配置管理
│   └── parser.js               # IPA 解析工具
├── public/
│   ├── index.html              # 首页重定向
│   ├── list.html               # 应用列表管理页面
│   ├── app-detail.html         # 应用详情页
│   └── settings.html           # 图床配置页面
├── config/
│   └── uploader.json           # 图床配置数据库
├── data/
│   └── apps.json               # 应用记录数据库
└── uploads/                    # IPA 文件存储目录
```

## 网络环境

### 局域网使用

- 手机和电脑需在同一个 WiFi 网络
- 自动检测本机 IP，确保手机能访问

### 跨域和防火墙

- 如需从外网访问，可配置反向代理
- 确保防火墙允许 9001 端口访问

## 常见问题

### Q: 删除应用后会怎样？

A: 删除操作会：

1. 删除本地 IPA 文件
2. 删除应用记录
3. 图床上的 Plist 文件仍然存在（可以手动删除）

### Q: 能否更改服务端口？

A: 可以，修改 `index.js` 中的 `port` 变量即可，但需要重启服务。

### Q: IPA 文件占用多少空间？

A: 取决于 IPA 大小，通常为 50MB-300MB。确保服务器有足够磁盘空间。

### Q: 支持同时上传多个 IPA 吗？

A: Web 界面一次上传一个，但支持并发上传多个不同的 IPA。

### Q: 能否私有部署（不上传到公网）？

A: 可以。配置自定义服务器，指向你自己的内网服务器即可。

### Q: 如何在 CI/CD 中使用？

A: 使用 CLI 工具：

```bash
node cli.js app.ipa --no-qrcode | grep "安装链接"
```

这会输出安装链接，方便脚本解析。

### Q: Catbox.moe 的文件会永久保存吗？

A: Catbox.moe 通常会保留 30 天左右。如需长期保存，建议使用 GitHub 或自定义服务器。

### Q: 如何在多台设备上同步应用记录？

A: 目前应用记录存储在本地 JSON 文件。如需同步，可以：

1. 定期备份 `data/apps.json`
2. 或配置网络存储来保存配置文件
3. 或使用 git 版本控制

## 注意事项

- ⚠️ **网络安全**: 此工具适合内网使用，部署在公网前需加入身份认证
- ⚠️ **文件安全**: 不要将包含敏感信息的 IPA 文件上传到公网
- ⚠️ **Catbox 限制**: Catbox.moe 有文件保留期限，重要应用请备份 Plist 链接或使用其他图床
- ⚠️ **iOS 限制**: iOS 会缓存应用，重复安装同版本可能不会更新

## 开发指南

详见 [CLAUDE.md](CLAUDE.md) - 为开发者提供了详细的代码架构和开发指南。

## 贡献指南

欢迎提交 Issue 和 Pull Request！

## 许可证

MIT License

## 相关资源

- [iOS App Installation Reference](https://developer.apple.com/library/archive/documentation/General/Reference/InfoPlistKeyReference/)
- [Enterprise App Distribution](https://developer.apple.com/library/archive/qa/qa1469/_index.html)
- [Manifest.plist Format](https://developer.apple.com/library/archive/documentation/NetworkingInternet/Conceptual/iPhoneOTAConfiguration/Introduction/Introduction.html)

---

遇到问题？欢迎通过 Issue 反馈或提交 PR！
