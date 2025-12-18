const fs = require('fs');
const path = require('path');
const os = require('os');

const DATA_DIR = path.join(__dirname, '..', 'data');
const APPS_FILE = path.join(DATA_DIR, 'apps.json');

// 确保数据目录存在
function ensureDataDir() {
    if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR, { recursive: true });
    }
}

// 初始化数据文件
function initializeAppsList() {
    ensureDataDir();
    if (!fs.existsSync(APPS_FILE)) {
        fs.writeFileSync(APPS_FILE, JSON.stringify({ apps: [] }, null, 2));
    }
}

// 读取应用列表
function getApps() {
    try {
        initializeAppsList();
        const data = fs.readFileSync(APPS_FILE, 'utf-8');
        return JSON.parse(data);
    } catch (error) {
        console.error('Failed to read apps list:', error);
        return { apps: [] };
    }
}

// 保存应用列表
function saveApps(appsList) {
    try {
        ensureDataDir();
        fs.writeFileSync(APPS_FILE, JSON.stringify(appsList, null, 2));
    } catch (error) {
        console.error('Failed to save apps list:', error);
        throw error;
    }
}

// 生成唯一 ID（使用 bundleId + timestamp）
function generateAppId(bundleId) {
    const timestamp = Date.now();
    return `${bundleId}-${timestamp}`;
}

// 添加应用记录
function addApp(appData) {
    const appsList = getApps();
    const appId = generateAppId(appData.bundleId);

    const newApp = {
        id: appId,
        bundleId: appData.bundleId,
        name: appData.name,
        version: appData.version,
        ipaFile: appData.ipaFile,
        plistUrl: appData.plistUrl,
        installUrl: appData.installUrl,
        qrCode: appData.qrCode,
        uploadedAt: new Date().toISOString(),
        icon: appData.icon || null
    };

    appsList.apps.push(newApp);
    saveApps(appsList);
    return newApp;
}

// 获取单个应用
function getAppById(appId) {
    const appsList = getApps();
    return appsList.apps.find(app => app.id === appId);
}

// 删除应用
function deleteApp(appId) {
    const appsList = getApps();
    const appIndex = appsList.apps.findIndex(app => app.id === appId);

    if (appIndex === -1) {
        throw new Error(`App with id ${appId} not found`);
    }

    const deletedApp = appsList.apps[appIndex];
    appsList.apps.splice(appIndex, 1);
    saveApps(appsList);
    return deletedApp;
}

// 获取所有应用
function getAllApps() {
    return getApps().apps;
}

// 搜索应用
function searchApps(keyword) {
    const apps = getAllApps();
    return apps.filter(app =>
        app.name.toLowerCase().includes(keyword.toLowerCase()) ||
        app.bundleId.toLowerCase().includes(keyword.toLowerCase())
    );
}

// 按上传时间排序应用（最新在前）
function getAppsSortedByTime() {
    const apps = getAllApps();
    return apps.sort((a, b) =>
        new Date(b.uploadedAt) - new Date(a.uploadedAt)
    );
}

module.exports = {
    getApps,
    saveApps,
    addApp,
    getAppById,
    deleteApp,
    getAllApps,
    searchApps,
    getAppsSortedByTime,
    generateAppId,
    ensureDataDir,
    initializeAppsList
};
