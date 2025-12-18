const { program } = require('commander');
const AppInfoParser = require('app-info-parser');
const plist = require('plist');
const QRCode = require('qrcode');
const path = require('path');
const os = require('os');
const fs = require('fs');
const uploaderConfig = require('./utils/uploader-config');
const { uploadPlist } = require('./utils/uploader');

// 初始化配置
uploaderConfig.initializeConfig();

// 获取本机局域网 IP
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

// 在终端打印 ASCII 二维码
async function printQRCode(text) {
    try {
        const qrcode = await QRCode.toString(text, {
            type: 'terminal',
            width: 8
        });
        console.log('\n📱 iOS 扫描二维码安装：\n');
        console.log(qrcode);
    } catch (err) {
        console.error('生成二维码失败:', err.message);
    }
}

// 打印分隔线
function printSeparator() {
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
}

// 主命令：处理 IPA 文件
program
    .command('upload <file>', { isDefault: true })
    .description('上传 IPA 文件并生成分发链接')
    .option('-q, --qrcode', '显示二维码', true)
    .option('-s, --save', '保存应用记录到本地数据库', true)
    .action(async (file, options) => {
        try {
            const ipaPath = path.resolve(file);

            // 检查文件是否存在
            if (!fs.existsSync(ipaPath)) {
                console.error(`❌ 错误: 文件不存在: ${ipaPath}`);
                process.exit(1);
            }

            console.log('📥 正在解析 IPA 文件...');
            const parser = new AppInfoParser(ipaPath);
            const info = await parser.parse();

            const bundleId = info.CFBundleIdentifier;
            const appName = info.CFBundleDisplayName || info.CFBundleName;
            const version = info.CFBundleShortVersionString || info.CFBundleVersion;
            const localIp = getLocalIP();
            const port = 9001;

            // 构造 IPA 下载链接
            const filename = path.basename(file);
            const ipaDownloadUrl = `http://${localIp}:${port}/uploads/${filename}`;

            // 生成 Manifest.plist
            console.log('📋 正在生成 Manifest.plist...');
            const manifest = {
                items: [{
                    assets: [{
                        kind: 'software-package',
                        url: ipaDownloadUrl
                    }],
                    metadata: {
                        'bundle-identifier': bundleId,
                        'bundle-version': version,
                        kind: 'software',
                        title: appName
                    }
                }]
            };
            const plistXml = plist.build(manifest);

            // 上传到图床
            console.log('☁️  正在上传 Manifest 到图床...');
            const plistRemoteUrl = await uploadPlist(plistXml, `manifest-${bundleId}.plist`);

            // 生成安装链接
            const installUrl = `itms-services://?action=download-manifest&url=${plistRemoteUrl}`;

            // 输出结果
            printSeparator();
            console.log('\n✅ IPA 处理成功！\n');
            console.log(`📱 应用名称:   ${appName}`);
            console.log(`📦 Bundle ID:  ${bundleId}`);
            console.log(`📌 版本号:     ${version}`);
            console.log(`🔗 安装链接:   ${installUrl}`);
            console.log(`📍 Plist URL:  ${plistRemoteUrl}`);
            console.log(`🌐 IPA 下载:   ${ipaDownloadUrl}`);

            // 显示二维码
            if (options.qrcode) {
                await printQRCode(installUrl);
            }

            printSeparator();
            console.log('\n📝 使用说明：');
            console.log('1️⃣  在 iPhone 上用 Safari 打开安装链接');
            console.log('2️⃣  或使用相机扫描上面的二维码');
            console.log('3️⃣  点击"安装"即可');
            console.log('\n💡 提示：');
            console.log('- 手机和电脑需要在同一个 WiFi 网络');
            console.log('- 首次安装可能需要信任开发者证书');
            console.log(`- 确保服务器正在运行: node index.js\n`);

        } catch (err) {
            console.error('\n❌ 错误:', err.message);
            process.exit(1);
        }
    });

// 显示图床信息
program
    .command('config')
    .description('显示当前图床配置')
    .action(() => {
        try {
            const config = uploaderConfig.getAllUploaders();
            console.log('\n📊 当前图床配置：\n');
            console.log(`✨ 激活的图床: ${config.active}`);
            console.log(`\n📋 所有配置的图床:`);

            if (Object.keys(config.uploaders).length === 0) {
                console.log('暂无配置');
            } else {
                for (const [key, uploader] of Object.entries(config.uploaders)) {
                    const mark = key === config.active ? '✅' : '⭕';
                    console.log(`\n${mark} ${uploader.name} (${key})`);
                    console.log(`   类型: ${uploader.type}`);
                    if (uploader.description) {
                        console.log(`   描述: ${uploader.description}`);
                    }
                }
            }
            console.log();
        } catch (err) {
            console.error('❌ 错误:', err.message);
            process.exit(1);
        }
    });

// 帮助信息
program
    .command('help')
    .description('显示使用帮助')
    .action(() => {
        console.log(`
╔════════════════════════════════════════════════════════════════════╗
║              IPA 分发助手 CLI 使用指南                              ║
╚════════════════════════════════════════════════════════════════════╝

📖 基本用法：

  上传 IPA 并生成分发链接：
  $ node cli.js <ipa-file>
  $ node cli.js path/to/app.ipa

  显示二维码（默认开启）：
  $ node cli.js app.ipa --qrcode

  隐藏二维码：
  $ node cli.js app.ipa --no-qrcode

  查看当前图床配置：
  $ node cli.js config

📝 选项：

  --qrcode, -q      在终端显示二维码 (默认: true)
  --save, -s        保存应用记录 (默认: true)

🔧 高级用法：

  在 CI/CD 中使用：
  $ node cli.js app.ipa --no-qrcode | grep "安装链接"

💡 提示：

  1. 确保服务器运行: node index.js
  2. 需要 Node.js 20+ 版本
  3. 支持自动检测本机 IP
  4. 生成的链接可在任何 iOS 设备上扫码安装

📚 更多信息请查看 README.md
`);
    });

// 解析命令行参数
program
    .version('1.0.0')
    .helpOption('-h, --help', '显示帮助信息')
    .parse(process.argv);

// 如果没有输入命令，显示帮助
if (process.argv.length <= 2) {
    program.help();
}
