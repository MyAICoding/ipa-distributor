# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

IPA Distributor is a tool for distributing iOS IPA files over a local network. It provides both a web-based interface and a CLI for managing app distribution through manifests that enable installation via `itms-services://` protocol URLs.

## Tech Stack

- **Runtime**: Node.js 20+ (CommonJS)
- **Web Framework**: Express 5.x
- **File Upload**: Multer 2.x
- **IPA Parsing**: app-info-parser 1.x
- **File Formats**: plist 3.x (for iOS manifest files)
- **QR Code Generation**: qrcode 1.x
- **HTTP Client**: axios 1.x
- **CLI**: commander 14.x

## Architecture

### Core Workflow
The application works with two entry points but shares the same core logic:

1. **Web Server** (`index.js`): Provides an HTTP interface for uploading IPAs
2. **CLI** (`cli.js`): Command-line interface for programmatic IPA processing

### Key Concepts

**Manifest Distribution**: iOS apps are installed via manifest files that contain:
- App metadata (bundle ID, version, display name)
- Download URL for the IPA file
- The manifest itself is hosted on a remote server and referenced via `itms-services://` protocol URLs

**Two-Tier Hosting Strategy**:
- Local IPA files are served from the Express server at `http://[local-ip]:9001/uploads/`
- Manifest files are uploaded to Catbox.moe (external file host) for HTTPS access
- iOS requires the manifest to be served over HTTPS, but allows HTTP for the IPA download

### Directory Structure

```
/
├── index.js              # Express web server & upload endpoint
├── cli.js                # CLI entry point
├── utils/
│   └── parser.js         # IPA parsing & manifest generation
├── public/
│   └── index.html        # Web UI with drag-drop upload
└── uploads/              # Directory for storing uploaded IPAs
```

## Development Commands

**Start the web server**:
```bash
node index.js
```
This starts an Express server on port 9001 and displays the management interface URL.

**Use the CLI**:
```bash
node cli.js <path-to-ipa-file>
```
Processes a single IPA file and outputs the installation URL.

**No npm scripts currently defined** - the application runs directly with Node.

## Key Implementation Details

### IPA Processing Pipeline

1. **File Upload** (`index.js:87-140`): Multer handles file uploads with timestamped filenames
2. **IPA Parsing** (`utils/parser.js:6-28`): AppInfoParser extracts bundle info
3. **Manifest Generation** (`utils/parser.js:10-23`): Creates plist structure with app metadata and download URL
4. **Upload to Image Host** (`index.js:21-55`): Uploads manifest to Catbox.moe using FormData API
5. **QR Code Generation** (`index.js:124`): Generates QR code from `itms-services://` URL
6. **Response** (`index.js:126-134`): Returns app info, QR code, and installation URLs

### Critical Information

**Local IP Detection** (`index.js:58-70`, `cli.js:8-19`):
- Automatically discovers the machine's local network IP
- Scans network interfaces for IPv4 addresses (excludes loopback)
- Used to construct the IPA download URL accessible to mobile devices

**Port**: Fixed at 9001 for the Express server

**File Storage**: Uploaded files are stored in `./uploads/` directory with timestamped names to avoid collisions

**External Dependency**: Catbox.moe is used for manifest hosting. The service returns plain text URLs in responses.

### Security Considerations

- File uploads accept only IPA files (handled client-side on web UI)
- Multer stores uploads with timestamped filenames to prevent overwrites
- Consider adding server-side file type validation if needed
- The application serves files from `./uploads/` - ensure proper access controls if deployed

## Common Development Tasks

**Add validation for IPA files**:
- Server-side validation can be added to the `/upload` endpoint (after line 88)
- Check file magic numbers or MIME type verification

**Change the file host from Catbox to another service**:
- Modify `uploadToCatbox()` in `index.js` to change the API endpoint and request format
- The function must return a full HTTPS URL pointing to the uploaded manifest file

**Customize the manifest structure**:
- Edit the manifest object in `utils/parser.js:10-23`
- iOS requires specific plist keys: `items`, `assets` (with `kind` and `url`), and `metadata`

**Extend the web UI**:
- Edit `public/index.html` - vanilla JavaScript, no build process required
- The JavaScript fetch handler communicates with `/upload` endpoint

## Testing Strategy

No automated tests are configured. Manual testing involves:
1. Running the web server
2. Uploading test IPAs through the web interface
3. Verifying QR code generation and installation URL format
4. Testing on iOS devices with the generated `itms-services://` URLs
