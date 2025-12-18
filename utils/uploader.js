const axios = require('axios');
const FormData = require('form-data');
const uploaderConfig = require('./uploader-config');

/**
 * Catbox.moe 上传器
 */
async function uploadToCatbox(plistXml, filename = 'manifest.plist') {
    try {
        const form = new FormData();
        form.append('reqtype', 'fileupload');
        form.append('fileToUpload', Buffer.from(plistXml), {
            filename: filename,
            contentType: 'text/xml',
        });

        console.log('正在上传到 Catbox...');
        const response = await axios.post('https://catbox.moe/user/api.php', form, {
            headers: {
                ...form.getHeaders(),
                'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/110.0.0.0 Safari/537.36'
            },
            timeout: 30000
        });

        const remoteUrl = response.data.trim();
        if (remoteUrl.startsWith('https://')) {
            console.log('Catbox 上传成功:', remoteUrl);
            return remoteUrl;
        } else {
            throw new Error('Catbox 返回了非法的响应: ' + remoteUrl);
        }
    } catch (error) {
        console.error('上传到 Catbox 失败:', error.message);
        throw error;
    }
}

/**
 * GitHub 上传器
 */
async function uploadToGithub(plistXml, config, filename = 'manifest.plist') {
    try {
        const { username, repo, token, branch } = config;

        if (!username || !repo || !token) {
            throw new Error('GitHub 配置不完整');
        }

        const timestamp = Date.now();
        const filePath = `ipa-manifests/${timestamp}-${filename}`;
        const content = Buffer.from(plistXml).toString('base64');

        const url = `https://api.github.com/repos/${username}/${repo}/contents/${filePath}`;

        console.log('正在上传到 GitHub...');
        const response = await axios.put(url, {
            message: `Upload manifest: ${filename}`,
            content: content,
            branch: branch
        }, {
            headers: {
                'Authorization': `token ${token}`,
                'Accept': 'application/vnd.github.v3+json'
            },
            timeout: 30000
        });

        // GitHub 返回的 URL
        const fileUrl = response.data.content.html_url.replace('/blob/', '/raw/');
        console.log('GitHub 上传成功:', fileUrl);
        return fileUrl;
    } catch (error) {
        console.error('上传到 GitHub 失败:', error.message);
        throw error;
    }
}

/**
 * Gitee 上传器
 */
async function uploadToGitee(plistXml, config, filename = 'manifest.plist') {
    try {
        const { username, repo, token, branch } = config;

        if (!username || !repo || !token) {
            throw new Error('Gitee 配置不完整');
        }

        const timestamp = Date.now();
        const filePath = `ipa-manifests/${timestamp}-${filename}`;
        const content = Buffer.from(plistXml).toString('base64');

        const url = `https://gitee.com/api/v5/repos/${username}/${repo}/contents/${filePath}`;

        console.log('正在上传到 Gitee...');
        const response = await axios.post(url, {
            access_token: token,
            content: content,
            message: `Upload manifest: ${filename}`,
            branch: branch
        }, {
            timeout: 30000
        });

        // Gitee 返回的 URL
        const fileUrl = response.data.html_url.replace('/blob/', '/raw/');
        console.log('Gitee 上传成功:', fileUrl);
        return fileUrl;
    } catch (error) {
        console.error('上传到 Gitee 失败:', error.message);
        throw error;
    }
}

/**
 * 自定义服务器上传器
 */
async function uploadToCustomServer(plistXml, config, filename = 'manifest.plist') {
    try {
        const { uploadUrl, method = 'POST', requestConfig = {}, responseConfig = {} } = config;

        if (!uploadUrl) {
            throw new Error('自定义服务器 URL 未配置');
        }

        // 默认配置
        const reqConfig = {
            fileField: 'file',
            extraFields: {},
            headers: {},
            ...requestConfig
        };

        const respConfig = {
            urlField: 'url',
            type: 'json',
            ...responseConfig
        };

        // 构建请求
        const form = new FormData();
        form.append(reqConfig.fileField, Buffer.from(plistXml), {
            filename: filename,
            contentType: 'text/xml'
        });

        // 添加额外字段
        if (reqConfig.extraFields && typeof reqConfig.extraFields === 'object') {
            for (const [key, value] of Object.entries(reqConfig.extraFields)) {
                form.append(key, value);
            }
        }

        console.log(`正在上传到自定义服务器: ${uploadUrl}`);
        const response = await axios({
            method: method.toUpperCase(),
            url: uploadUrl,
            data: form,
            headers: {
                ...form.getHeaders(),
                ...reqConfig.headers
            },
            timeout: 30000
        });

        // 解析响应
        let remoteUrl;

        if (respConfig.type === 'json') {
            remoteUrl = extractFieldFromObject(response.data, respConfig.urlField);
        } else {
            // 文本响应，直接使用
            remoteUrl = response.data;
        }

        if (!remoteUrl || !remoteUrl.startsWith('https://')) {
            throw new Error('服务器返回了无效的响应或非 HTTPS URL');
        }

        console.log('自定义服务器上传成功:', remoteUrl);
        return remoteUrl;
    } catch (error) {
        console.error('上传到自定义服务器失败:', error.message);
        throw error;
    }
}

/**
 * 从对象中提取嵌套字段值
 * 支持点号分隔的路径，如 'data.file.url'
 */
function extractFieldFromObject(obj, fieldPath) {
    if (!fieldPath) return obj;

    const keys = fieldPath.split('.');
    let value = obj;

    for (const key of keys) {
        if (value && typeof value === 'object' && key in value) {
            value = value[key];
        } else {
            return undefined;
        }
    }

    return value;
}

/**
 * 通用上传器 - 根据配置自动选择
 */
async function uploadPlist(plistXml, filename = 'manifest.plist') {
    try {
        const activeUploader = uploaderConfig.getActiveUploader();

        if (!activeUploader) {
            throw new Error('未配置任何上传器');
        }

        console.log(`使用图床: ${activeUploader.name}`);

        switch (activeUploader.type) {
            case 'catbox':
                return await uploadToCatbox(plistXml, filename);
            case 'github':
                return await uploadToGithub(plistXml, activeUploader.config, filename);
            case 'gitee':
                return await uploadToGitee(plistXml, activeUploader.config, filename);
            case 'custom':
                return await uploadToCustomServer(plistXml, activeUploader.config, filename);
            default:
                throw new Error(`不支持的图床类型: ${activeUploader.type}`);
        }
    } catch (error) {
        console.error('上传 Plist 失败:', error.message);
        throw error;
    }
}

module.exports = {
    uploadPlist,
    uploadToCatbox,
    uploadToGithub,
    uploadToGitee,
    uploadToCustomServer
};
