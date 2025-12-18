const fs = require('fs');
const path = require('path');

const CONFIG_DIR = path.join(__dirname, '..', 'config');
const CONFIG_FILE = path.join(CONFIG_DIR, 'uploader.json');

// 支持的图床配置模板
const UPLOADER_TEMPLATES = {
    catbox: {
        name: 'Catbox.moe',
        description: '免费图床，无需注册',
        type: 'catbox',
        config: {}
    },
    github: {
        name: 'GitHub',
        description: '需要 GitHub 账户和 Personal Access Token',
        type: 'github',
        config: {
            username: '',
            repo: '',
            token: '',
            branch: 'main'
        }
    },
    gitee: {
        name: 'Gitee',
        description: '码云，需要 Gitee 账户和个人令牌',
        type: 'gitee',
        config: {
            username: '',
            repo: '',
            token: '',
            branch: 'master'
        }
    },
    custom: {
        name: '自定义服务器',
        description: '上传到自己的服务器，支持灵活的请求和响应配置',
        type: 'custom',
        config: {
            uploadUrl: '',
            method: 'POST',
            // 请求配置
            requestConfig: {
                fileField: 'file',        // 文件字段名称
                extraFields: {},          // 额外的表单字段
                headers: {}               // 自定义请求头
            },
            // 响应配置
            responseConfig: {
                urlField: 'url',          // 响应中 URL 字段的路径（支持点号分隔）
                type: 'json'              // 响应类型：'json' 或 'text'
            }
        }
    }
};

// 默认配置
const DEFAULT_CONFIG = {
    activeUploader: 'catbox',
    uploaders: {
        catbox: UPLOADER_TEMPLATES.catbox
    }
};

function ensureConfigDir() {
    if (!fs.existsSync(CONFIG_DIR)) {
        fs.mkdirSync(CONFIG_DIR, { recursive: true });
    }
}

function initializeConfig() {
    ensureConfigDir();
    if (!fs.existsSync(CONFIG_FILE)) {
        fs.writeFileSync(CONFIG_FILE, JSON.stringify(DEFAULT_CONFIG, null, 2));
    }
}

function getConfig() {
    try {
        initializeConfig();
        const data = fs.readFileSync(CONFIG_FILE, 'utf-8');
        return JSON.parse(data);
    } catch (error) {
        console.error('Failed to read config:', error);
        return DEFAULT_CONFIG;
    }
}

function saveConfig(config) {
    try {
        ensureConfigDir();
        fs.writeFileSync(CONFIG_FILE, JSON.stringify(config, null, 2));
    } catch (error) {
        console.error('Failed to save config:', error);
        throw error;
    }
}

function getActiveUploader() {
    const config = getConfig();
    const activeKey = config.activeUploader;
    return config.uploaders[activeKey];
}

function setActiveUploader(key) {
    const config = getConfig();
    if (!config.uploaders[key]) {
        throw new Error(`Uploader ${key} not found`);
    }
    config.activeUploader = key;
    saveConfig(config);
    return config.uploaders[key];
}

function addUploader(key, uploaderConfig) {
    const config = getConfig();
    config.uploaders[key] = uploaderConfig;
    saveConfig(config);
    return uploaderConfig;
}

function deleteUploader(key) {
    const config = getConfig();
    if (key === config.activeUploader) {
        throw new Error('Cannot delete active uploader');
    }
    delete config.uploaders[key];
    saveConfig(config);
}

function getAllUploaders() {
    const config = getConfig();
    return {
        active: config.activeUploader,
        uploaders: config.uploaders
    };
}

function getUploaderTemplates() {
    return UPLOADER_TEMPLATES;
}

module.exports = {
    getConfig,
    saveConfig,
    getActiveUploader,
    setActiveUploader,
    addUploader,
    deleteUploader,
    getAllUploaders,
    getUploaderTemplates,
    initializeConfig,
    ensureConfigDir,
    UPLOADER_TEMPLATES,
    DEFAULT_CONFIG
};
