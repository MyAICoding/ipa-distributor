const AppInfoParser = require('app-info-parser');
const plist = require('plist');
const fs = require('fs');
const path = require('path');

async function generatePlist(ipaPath, publicIpaUrl) {
    const parser = new AppInfoParser(ipaPath);
    const info = await parser.parse();
    
    const manifest = {
        items: [{
            assets: [{
                kind: 'software-package',
                url: publicIpaUrl // 局域网 IPA 地址
            }],
            metadata: {
                'bundle-identifier': info.CFBundleIdentifier,
                'bundle-version': info.CFBundleShortVersionString || info.CFBundleVersion,
                kind: 'software',
                title: info.CFBundleDisplayName || info.CFBundleName
            }
        }]
    };

    return {
        xml: plist.build(manifest),
        info: manifest.metadata
    };
}

module.exports = { generatePlist };