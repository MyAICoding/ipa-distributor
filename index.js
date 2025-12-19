const express = require('express');
const multer = require('multer');
const AppInfoParser = require('app-info-parser');
const plist = require('plist');
const QRCode = require('qrcode');
const path = require('path');
const fs = require('fs');
const os = require('os');
const storage = require('./utils/storage');
const uploaderConfig = require('./utils/uploader-config');
const { uploadPlist } = require('./utils/uploader');

const app = express();
const port = 9001;

//node 20 环境即可

// 初始化数据存储和上传器配置
storage.initializeAppsList();
uploaderConfig.initializeConfig();

// ===== 访问控制配置 =====
const config = {
    // 模式：'local' 仅允许本地访问 / 'server' 允许所有访问
    mode: process.env.IPA_MODE || 'local',
    // 允许上传 IPA 的 IP 列表（服务端模式）
    allowedUploadIPs: (process.env.IPA_ALLOWED_IPS || '').split(',').filter(ip => ip.trim()),
    // 只读分享模式
    shareOnlyView: process.env.IPA_SHARE_ONLY_VIEW === 'true'
};

// 1. 自动获取局域网 IP
function getLocalIP() {
    const interfaces = os.networkInterfaces();
    for (let devName in interfaces) {
        const iface = interfaces[devName];
        for (let i = 0; i < iface.length; i++) {
            const alias = iface[i];
            if (alias.family === 'IPv4' && alias.address !== '127.0.0.1' && !alias.internal) {
                return alias.address;
            }
        }
    }
    return 'localhost';
}

const LOCAL_IP = getLocalIP();
const SERVER_URL = `http://${LOCAL_IP}:${port}`;

// ===== 访问控制中间件 =====
function isLocalRequest(req) {
    const clientIP = req.headers['x-forwarded-for']?.split(',')[0].trim() ||
                     req.connection.remoteAddress ||
                     req.socket.remoteAddress ||
                     req.ip;

    // 提取纯 IPv4 地址（移除 ::ffff: 前缀和 IPv6 回环）
    const cleanIP = clientIP.replace(/^::ffff:/, '');

    return cleanIP === '127.0.0.1' || cleanIP === '::1' || cleanIP === 'localhost' || cleanIP === LOCAL_IP;
}

// 检查是否允许上传
function canUpload(req) {
    if (config.mode === 'local') {
        return isLocalRequest(req);
    }
    if (config.mode === 'server' && config.allowedUploadIPs.length > 0) {
        const clientIP = req.headers['x-forwarded-for']?.split(',')[0].trim() ||
                         req.connection.remoteAddress ||
                         req.socket.remoteAddress ||
                         req.ip;
        const cleanIP = clientIP.replace(/^::ffff:/, '');
        return config.allowedUploadIPs.some(ip => ip.trim() === cleanIP);
    }
    return config.mode === 'server';
}

// 配置 Multer 存储：保留原始文件名
const multerStorage = multer.diskStorage({
    destination: 'uploads/',
    filename: (req, file, cb) => {
        cb(null, Date.now() + '-' + file.originalname);
    }
});
const upload = multer({ storage: multerStorage });

app.use(express.static('public'));
app.use('/uploads', express.static('uploads'));

app.post('/upload', upload.single('file'), async (req, res) => {
    // 访问控制：检查是否允许上传
    if (!canUpload(req)) {
        if (req.file && fs.existsSync(req.file.path)) {
            fs.unlinkSync(req.file.path);
        }
        return res.status(403).json({
            success: false,
            message: config.mode === 'local'
                ? '只能从本地上传 IPA 文件'
                : '您没有权限上传 IPA 文件'
        });
    }

    try {
        if (!req.file) throw new Error('未选择 IPA 文件');

        console.log(`正在处理文件: ${req.file.originalname}`);
        const ipaPath = req.file.path;
        const parser = new AppInfoParser(ipaPath);
        const info = await parser.parse();

        // 1. 构造局域网下载 IPA 的链接
        // 注意：手机必须和电脑在同一个 WiFi
        const ipaDownloadUrl = `${SERVER_URL}/uploads/${req.file.filename}`;

        // 2. 构建 Manifest.plist
        const manifest = {
            items: [{
                assets: [{
                    kind: 'software-package',
                    url: ipaDownloadUrl
                }],
                metadata: {
                    'bundle-identifier': info.CFBundleIdentifier,
                    'bundle-version': info.CFBundleShortVersionString || info.CFBundleVersion,
                    kind: 'software',
                    title: info.CFBundleDisplayName || info.CFBundleName
                }
            }]
        };
        const plistXml = plist.build(manifest);

        const appName = info.CFBundleDisplayName || info.CFBundleName;
        const version = info.CFBundleShortVersionString || info.CFBundleVersion;
        const bundleId = info.CFBundleIdentifier;

        // 3. 使用配置的图床上传 Plist
        const plistRemoteUrl = await uploadPlist(plistXml, `manifest-${bundleId}.plist`);

        // 4. 生成 iOS 专用安装协议链接
        const installUrl = `itms-services://?action=download-manifest&url=${plistRemoteUrl}`;

        // 5. 生成二维码给前端展示
        const qrCodeData = await QRCode.toDataURL(installUrl);

        // 6. 保存应用记录到数据库
        const newApp = storage.addApp({
            bundleId: bundleId,
            name: appName,
            version: version,
            ipaFile: req.file.path,
            plistUrl: plistRemoteUrl,
            installUrl: installUrl,
            qrCode: qrCodeData
        });

        res.json({
            success: true,
            appName: appName,
            version: version,
            bundleId: bundleId,
            installUrl: installUrl,
            qrCode: qrCodeData,
            plistUrl: plistRemoteUrl,
            appId: newApp.id
        });

    } catch (err) {
        console.error('处理失败:', err);
        res.status(500).json({ success: false, message: err.message });
    }
});

// ===== API 路由 =====

// 获取访问模式
app.get('/api/access-mode', (req, res) => {
    res.json({
        success: true,
        readOnly: !canUpload(req),
        canManage: canUpload(req),
        mode: config.mode
    });
});

// 获取所有应用列表
app.get('/api/apps', (req, res) => {
    try {
        const apps = storage.getAppsSortedByTime();
        res.json({
            success: true,
            apps: apps
        });
    } catch (err) {
        console.error('获取应用列表失败:', err);
        res.status(500).json({ success: false, message: err.message });
    }
});

// 获取单个应用详情
app.get('/api/apps/:appId', (req, res) => {
    try {
        const app = storage.getAppById(req.params.appId);
        if (!app) {
            return res.status(404).json({ success: false, message: 'App not found' });
        }
        res.json({
            success: true,
            app: app
        });
    } catch (err) {
        console.error('获取应用详情失败:', err);
        res.status(500).json({ success: false, message: err.message });
    }
});

// 删除应用
app.delete('/api/apps/:appId', (req, res) => {
    // 访问控制：只有本地或拥有删除权限的客户端可以删除
    if (!canUpload(req)) {
        return res.status(403).json({
            success: false,
            message: config.mode === 'local'
                ? '只能从本地删除应用'
                : '您没有权限删除应用'
        });
    }

    try {
        const app = storage.deleteApp(req.params.appId);

        // 删除 IPA 文件
        if (fs.existsSync(app.ipaFile)) {
            fs.unlinkSync(app.ipaFile);
            console.log(`已删除 IPA 文件: ${app.ipaFile}`);
        }

        res.json({
            success: true,
            message: `应用 ${app.name} 已删除`,
            app: app
        });
    } catch (err) {
        console.error('删除应用失败:', err);
        res.status(500).json({ success: false, message: err.message });
    }
});

// 搜索应用
app.get('/api/search', (req, res) => {
    try {
        const keyword = req.query.q || '';
        if (!keyword) {
            return res.json({ success: true, apps: [] });
        }
        const apps = storage.searchApps(keyword);
        res.json({
            success: true,
            apps: apps
        });
    } catch (err) {
        console.error('搜索应用失败:', err);
        res.status(500).json({ success: false, message: err.message });
    }
});

// ===== 配置管理 API =====

// 获取所有图床配置和模板（仅限有管理权限的用户）
app.get('/api/uploader', (req, res) => {
    if (!canUpload(req)) {
        return res.status(403).json({
            success: false,
            message: '您没有权限访问配置'
        });
    }

    try {
        const uploaders = uploaderConfig.getAllUploaders();
        const templates = uploaderConfig.getUploaderTemplates();
        res.json({
            success: true,
            config: uploaders,
            templates: templates
        });
    } catch (err) {
        console.error('获取图床配置失败:', err);
        res.status(500).json({ success: false, message: err.message });
    }
});

// 获取当前活跃的图床（仅限有管理权限的用户）
app.get('/api/uploader/active', (req, res) => {
    if (!canUpload(req)) {
        return res.status(403).json({
            success: false,
            message: '您没有权限访问配置'
        });
    }

    try {
        const active = uploaderConfig.getActiveUploader();
        res.json({
            success: true,
            uploader: active
        });
    } catch (err) {
        console.error('获取活跃图床失败:', err);
        res.status(500).json({ success: false, message: err.message });
    }
});

// 设置活跃的图床（仅限有管理权限的用户）
app.post('/api/uploader/active', express.json(), (req, res) => {
    if (!canUpload(req)) {
        return res.status(403).json({
            success: false,
            message: '您没有权限修改配置'
        });
    }

    try {
        const { key } = req.body;
        if (!key) {
            return res.status(400).json({ success: false, message: '缺少 key 参数' });
        }
        const uploader = uploaderConfig.setActiveUploader(key);
        res.json({
            success: true,
            message: `已切换到 ${uploader.name}`,
            uploader: uploader
        });
    } catch (err) {
        console.error('设置活跃图床失败:', err);
        res.status(500).json({ success: false, message: err.message });
    }
});

// 添加或更新图床配置（仅限有管理权限的用户）
app.post('/api/uploader/config', express.json(), (req, res) => {
    if (!canUpload(req)) {
        return res.status(403).json({
            success: false,
            message: '您没有权限修改配置'
        });
    }

    try {
        const { key, name, type, config } = req.body;
        if (!key || !type) {
            return res.status(400).json({ success: false, message: '缺少必要参数' });
        }

        const uploaderData = {
            name: name || key,
            type: type,
            config: config || {}
        };

        const saved = uploaderConfig.addUploader(key, uploaderData);
        res.json({
            success: true,
            message: `配置已保存`,
            uploader: saved
        });
    } catch (err) {
        console.error('保存图床配置失败:', err);
        res.status(500).json({ success: false, message: err.message });
    }
});

// 删除图床配置（仅限有管理权限的用户）
app.delete('/api/uploader/:key', (req, res) => {
    if (!canUpload(req)) {
        return res.status(403).json({
            success: false,
            message: '您没有权限修改配置'
        });
    }

    try {
        uploaderConfig.deleteUploader(req.params.key);
        res.json({
            success: true,
            message: `配置已删除`
        });
    } catch (err) {
        console.error('删除图床配置失败:', err);
        res.status(500).json({ success: false, message: err.message });
    }
});

app.listen(port, () => {
    console.log(`\n${'='.repeat(50)}`);
    console.log(`服务已启动!`);
    console.log(`\n本地访问:`);
    console.log(`  http://localhost:${port}`);
    console.log(`\n局域网访问:`);
    console.log(`  http://${LOCAL_IP}:${port}`);
    console.log(`\nIPA 存放目录: ${path.join(__dirname, 'uploads')}`);
    console.log(`\n访问控制配置:`);
    console.log(`  模式: ${config.mode === 'local' ? '本地模式 (仅本地可上传)' : '服务端模式'}`);
    if (config.mode === 'server' && config.allowedUploadIPs.length > 0) {
        console.log(`  允许上传的IP: ${config.allowedUploadIPs.join(', ')}`);
    }
    console.log(`${'='.repeat(50)}\n`);
});