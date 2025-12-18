# 快速启动指南

## 首次运行

### 1. 安装依赖
```bash
npm install
```

### 2. 启动服务
```bash
node index.js
```

你会看到类似的输出：
```
服务已启动!
管理界面: http://192.168.1.100:9001
IPA 存放目录: /path/to/ipa-distributor/uploads
```

### 3. 在浏览器中打开
访问输出中显示的管理界面 URL（例如：http://192.168.1.100:9001）

### 4. 上传 IPA 文件
1. 在应用列表页面，点击上传区域或拖拽 IPA 文件
2. 等待处理完成
3. 获得二维码和安装链接

## 常见操作

### 添加新的图床
1. 点击右上角的 ⚙️ 图标进入设置
2. 点击"+ 添加新的图床"
3. 选择图床类型（GitHub、Gitee 等）
4. 填入相应的凭证信息
5. 保存配置

### 切换图床
1. 在设置页面选中需要使用的图床
2. 点击"激活"按钮
3. 之后上传的应用将使用此图床

### 删除应用
1. 在应用列表页面找到要删除的应用
2. 点击"删除"按钮
3. 确认删除

### 搜索应用
在应用列表页面使用搜索框，支持按应用名称或 Bundle ID 搜索

## 配置文件说明

### 应用记录 (data/apps.json)
存储所有已上传应用的记录，包含：
- 应用基本信息（名称、版本、Bundle ID）
- IPA 文件位置
- Manifest Plist URL
- 二维码数据
- 上传时间

### 图床配置 (config/uploader.json)
存储图床配置信息，包含：
- 当前激活的图床
- 所有已配置的图床信息
- 各个图床的凭证（如有）

## 常见问题

### Q: 手机无法连接到服务器怎么办？
A: 确保手机和电脑在同一个 WiFi 网络，且防火墙允许 9001 端口访问。

### Q: 能否从外网访问？
A: 可以通过反向代理（如 nginx）或内网穿透工具实现，但需要注意安全性。

### Q: 能否更改端口号？
A: 可以，编辑 index.js 文件，找到 `const port = 9001;` 这一行，修改为你需要的端口号，然后重启服务。

### Q: 上传的文件存储在哪里？
A: 默认存储在 `./uploads/` 目录，IPA 文件和配置数据都保存在项目目录下。

### Q: 如何清空所有数据？
A:
- 删除应用：在 UI 上逐个删除应用
- 清空所有数据：手动删除 `data/` 和 `uploads/` 目录，重启服务

### Q: 支持多用户吗？
A: 当前版本没有用户认证功能，建议在内网使用或配置反向代理添加认证层。

## 高级配置

### 自定义服务器上传

如果想把 Manifest 上传到自己的服务器：

1. 编辑 `config/uploader.json`
2. 添加自定义上传器配置
3. 在设置页面激活该配置

示例配置：
```json
{
  "activeUploader": "custom-server",
  "uploaders": {
    "custom-server": {
      "name": "我的服务器",
      "type": "custom",
      "config": {
        "uploadUrl": "https://example.com/api/upload"
      }
    }
  }
}
```

### 在 Docker 中运行

创建 Dockerfile：
```dockerfile
FROM node:20-alpine

WORKDIR /app

COPY package*.json ./
RUN npm ci --only=production

COPY . .

EXPOSE 9001

CMD ["node", "index.js"]
```

构建并运行：
```bash
docker build -t ipa-distributor .
docker run -p 9001:9001 -v $(pwd)/uploads:/app/uploads -v $(pwd)/config:/app/config -v $(pwd)/data:/app/data ipa-distributor
```

## 故障排除

### 症状：应用启动失败，提示缺少模块
**解决**：运行 `npm install` 重新安装依赖

### 症状：上传 IPA 时出错
**解决**：
1. 检查 IPA 文件是否有效
2. 检查磁盘空间是否充足
3. 查看控制台输出的错误信息

### 症状：二维码无法扫描或链接失效
**解决**：
1. 检查配置的图床是否可用
2. 尝试更换图床
3. 检查网络连接

### 症状：Manifest 上传失败
**解决**：
1. 检查图床凭证是否正确（对于 GitHub/Gitee）
2. 确保有足够的仓库权限
3. 对于 Catbox.moe，检查网络连接

## 获取帮助

遇到问题可以：
1. 查看控制台输出的错误日志
2. 检查浏览器开发者工具的网络标签
3. 提交 Issue 或 PR

---

祝你使用愉快！🚀
