# 自定义图床服务器配置指南

## 概述

IPA 分发助手支持灵活的自定义服务器上传方案。通过配置请求参数和响应解析规则，你可以适配任何具有文件上传功能的 HTTP API。

## 配置字段说明

### 基础配置

| 字段 | 说明 | 示例 |
|------|------|------|
| **上传 URL** | 服务器接收文件的 API 端点 | `https://example.com/api/upload` |
| **请求方法** | HTTP 方法（POST 或 PUT） | `POST` |

### 请求配置

#### 文件字段名 (fileField)
- **说明**: 服务器期望接收文件的表单字段名称
- **默认值**: `file`
- **示例**:
  - `file` - 标准字段名
  - `upload` - 自定义字段名
  - `document` - 另一个示例

#### 额外字段 (extraFields)
- **说明**: 需要与文件一起发送的额外表单字段，JSON 格式
- **默认值**: `{}`
- **示例**:
  ```json
  {
    "token": "your-api-token",
    "userId": "123",
    "folder": "ipa-manifests"
  }
  ```

#### 自定义请求头 (headers)
- **说明**: 自定义 HTTP 请求头，JSON 格式
- **默认值**: `{}`
- **示例**:
  ```json
  {
    "Authorization": "Bearer your-token",
    "X-API-Key": "key-value",
    "User-Agent": "IPA-Distributor/1.0"
  }
  ```

### 响应配置

#### URL 字段路径 (urlField)
- **说明**: 响应中上传后文件 URL 的字段路径，支持点号分隔的嵌套路径
- **默认值**: `url`
- **示例**:
  - `url` - 简单字段：`{"url": "https://..."}`
  - `data.url` - 嵌套字段：`{"data": {"url": "https://..."}}`
  - `result.file.downloadUrl` - 深层嵌套：`{"result": {"file": {"downloadUrl": "https://"}}}`

#### 响应类型 (type)
- **说明**: 服务器返回的数据类型
- **可选值**:
  - `json` - JSON 响应（需要从中提取 URL）
  - `text` - 纯文本响应（整个响应体作为 URL）
- **默认值**: `json`

## 配置示例

### 示例 1: 标准 API 服务器

**服务器 API 文档**：
```
POST /api/upload
Content-Type: multipart/form-data

参数：
  - file: 文件内容

响应：
{
  "success": true,
  "data": {
    "id": "12345",
    "url": "https://storage.example.com/files/manifest-12345.plist"
  }
}
```

**IPA 分发助手配置**：
```
上传 URL: https://api.example.com/api/upload
请求方法: POST
文件字段名: file
额外字段: {}
自定义请求头: {}
URL 字段路径: data.url
响应类型: json
```

### 示例 2: 需要身份认证的 API

**服务器 API 文档**：
```
POST /upload
Authorization: Bearer {token}

参数：
  - file: 文件内容
  - userId: 用户 ID

响应：
{
  "success": true,
  "url": "https://cdn.example.com/uploads/abc123.plist"
}
```

**IPA 分发助手配置**：
```
上传 URL: https://api.example.com/upload
请求方法: POST
文件字段名: file
额外字段: {"userId": "your-user-id"}
自定义请求头: {"Authorization": "Bearer your-api-token"}
URL 字段路径: url
响应类型: json
```

### 示例 3: 腾讯云 COS 上传

**服务器 API 文档**：
```
PUT /upload-to-cos
X-Api-Key: {key}

参数：
  - file: 文件内容
  - bucket: 存储桶名

响应：
{
  "code": 0,
  "data": {
    "location": "https://bucket.cos.ap-beijing.myqcloud.com/plist/manifest.plist"
  }
}
```

**IPA 分发助手配置**：
```
上传 URL: https://yourserver.com/upload-to-cos
请求方法: PUT
文件字段名: file
额外字段: {"bucket": "my-bucket"}
自定义请求头: {"X-Api-Key": "your-api-key"}
URL 字段路径: data.location
响应类型: json
```

### 示例 4: Minio 或其他对象存储

**服务器 API 文档**：
```
POST /api/minio/upload
Content-Type: multipart/form-data

参数：
  - upload: 文件内容
  - bucket: 桶名
  - object: 对象名

响应纯文本：
https://minio.example.com/bucket/object
```

**IPA 分发助手配置**：
```
上传 URL: https://yourserver.com/api/minio/upload
请求方法: POST
文件字段名: upload
额外字段: {"bucket": "plist-bucket", "object": "manifest.plist"}
自定义请求头: {}
URL 字段路径: (不使用)
响应类型: text
```

### 示例 5: 阿里云 OSS

**服务器 API 文档**：
```
POST /oss-upload
Authorization: Bearer {token}

参数：
  - file: 文件内容
  - dir: 存储目录

响应：
{
  "ok": true,
  "result": {
    "fileUrl": "https://mybucket.oss-cn-beijing.aliyuncs.com/ipa/manifest.plist"
  }
}
```

**IPA 分发助手配置**：
```
上传 URL: https://yourserver.com/oss-upload
请求方法: POST
文件字段名: file
额外字段: {"dir": "ipa"}
自定义请求头: {"Authorization": "Bearer your-token"}
URL 字段路径: result.fileUrl
响应类型: json
```

## 常见问题

### Q: 如何测试配置是否正确？

A: 按以下步骤测试：

1. 先在设置中保存配置
2. 上传一个 IPA 文件
3. 观察服务器日志和浏览器控制台
4. 查看是否有错误消息提示

### Q: JSON 字段格式错误会怎样？

A: 系统会显示错误提示：
- "额外字段 JSON 格式错误"
- "自定义请求头 JSON 格式错误"

检查你的 JSON 语法，确保格式正确。可以在 [jsonlint.com](https://www.jsonlint.com/) 验证。

### Q: 如何提取深层嵌套的 URL？

A: 使用点号分隔的路径，例如：
- `response.data.file.url` - 从 `response.data.file.url` 提取
- `data.0.url` - 从数组第一个元素提取（注意：当前不支持数组索引）

### Q: 响应类型应该选什么？

A:
- 选择 `json` 如果服务器返回 JSON 格式的响应
- 选择 `text` 如果服务器返回纯文本 URL

### Q: 为什么总是提示 "非 HTTPS URL"？

A: 系统要求返回的 URL 必须是 HTTPS 协议（iOS 要求）。确保：
1. 服务器配置返回 HTTPS URL
2. 文件存储在支持 HTTPS 的服务器
3. URL 字段路径配置正确

### Q: 如何处理服务器的特殊参数？

A: 使用"额外字段"(extraFields) 添加：
```json
{
  "param1": "value1",
  "param2": "value2"
}
```

### Q: 需要自定义 User-Agent 吗？

A: 通常不需要。如果服务器要求，可以在"自定义请求头"中添加：
```json
{
  "User-Agent": "IPA-Distributor/1.0"
}
```

## 最佳实践

### 1. 安全性
- ✅ 使用 HTTPS 传输
- ✅ 在请求头中传递认证令牌
- ✅ 不要在 URL 中包含敏感信息

### 2. 可靠性
- ✅ 确保服务器返回 HTTPS URL
- ✅ 添加错误处理和日志
- ✅ 定期备份 Plist 链接

### 3. 性能
- ✅ 设置合理的超时时间（30 秒）
- ✅ 使用 CDN 加速文件分发
- ✅ 定期清理过期文件

### 4. 测试
- ✅ 先在测试环境配置
- ✅ 用小文件测试
- ✅ 验证生成的链接是否可访问

## 自建服务器示例

如果你想快速搭建自己的上传服务器，这是一个简单的 Node.js 例子：

```javascript
const express = require('express');
const multer = require('multer');
const path = require('path');

const app = express();
const upload = multer({ dest: 'uploads/' });

app.post('/upload', upload.single('file'), (req, res) => {
    if (!req.file) {
        return res.status(400).json({ error: 'No file uploaded' });
    }

    // 生成访问 URL
    const fileUrl = `https://your-domain.com/files/${req.file.filename}`;

    res.json({
        success: true,
        data: {
            url: fileUrl
        }
    });
});

app.listen(3000, () => {
    console.log('Upload server running on http://localhost:3000');
});
```

然后在 IPA 分发助手中配置：
```
上传 URL: https://your-domain.com/upload
请求方法: POST
文件字段名: file
URL 字段路径: data.url
响应类型: json
```

## 获取帮助

遇到问题？

1. 检查服务器日志
2. 查看浏览器开发者工具的网络标签
3. 验证 JSON 格式
4. 确保 URL 正确并可访问

---

祝你配置顺利！如有其他问题，欢迎提交 Issue。
