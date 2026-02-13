import * as vscode from 'vscode';
import * as path from 'path';
import * as fs from 'fs';

export class SlideshowProvider implements vscode.WebviewViewProvider {
    public static readonly viewType = 'imageSlideshowView';

    private _view?: vscode.WebviewView;

    constructor(
        private readonly _extensionUri: vscode.Uri,
    ) { }

    public resolveWebviewView(
        webviewView: vscode.WebviewView,
        context: vscode.WebviewViewResolveContext,
        _token: vscode.CancellationToken,
    ) {
        this._view = webviewView;

        webviewView.webview.options = {
            enableScripts: true,
            localResourceRoots: [
                this._extensionUri,
                this._getPhotosUri()
            ]
        };

        webviewView.webview.html = this._getHtmlForWebview(webviewView.webview);
    }

    private _getPhotosUri(): vscode.Uri {
        const workspaceFolders = vscode.workspace.workspaceFolders;
        if (workspaceFolders && workspaceFolders.length > 0) {
            return vscode.Uri.file(path.join(workspaceFolders[0].uri.fsPath, 'photos'));
        }
        return this._extensionUri;
    }

    private _getImageFiles(): string[] {
        const photosPath = this._getPhotosUri().fsPath;
        
        if (!fs.existsSync(photosPath)) {
            return [];
        }

        const files = fs.readdirSync(photosPath);
        const imageExtensions = ['.jpg', '.jpeg', '.png'];
        
        return files.filter(file => {
            const ext = path.extname(file).toLowerCase();
            return imageExtensions.includes(ext);
        });
    }

    private _getHtmlForWebview(webview: vscode.Webview): string {
        const imageFiles = this._getImageFiles();
        const photosUri = this._getPhotosUri();

        if (imageFiles.length === 0) {
            return `<!DOCTYPE html>
            <html lang="ja">
            <head>
                <meta charset="UTF-8">
                <meta name="viewport" content="width=device-width, initial-scale=1.0">
                <title>Image Slideshow</title>
                <style>
                    body {
                        display: flex;
                        justify-content: center;
                        align-items: center;
                        height: 100vh;
                        margin: 0;
                        font-family: var(--vscode-font-family);
                        color: var(--vscode-foreground);
                        background-color: var(--vscode-editor-background);
                    }
                    .message {
                        text-align: center;
                        padding: 20px;
                    }
                </style>
            </head>
            <body>
                <div class="message">
                    <h3>画像が見つかりません</h3>
                    <p>ワークスペースの ./photos フォルダに画像を配置してください</p>
                    <p>対応形式: jpg, jpeg, png</p>
                </div>
            </body>
            </html>`;
        }

        const imageUris = imageFiles.map(file => {
            const imageUri = vscode.Uri.file(path.join(photosUri.fsPath, file));
            return webview.asWebviewUri(imageUri).toString();
        });

        return `<!DOCTYPE html>
        <html lang="ja">
        <head>
            <meta charset="UTF-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <title>Image Slideshow</title>
            <style>
                body {
                    margin: 0;
                    padding: 10px;
                    font-family: var(--vscode-font-family);
                    color: var(--vscode-foreground);
                    background-color: var(--vscode-editor-background);
                    overflow: hidden;
                }
                .slideshow-container {
                    position: relative;
                    width: 100%;
                    height: calc(100vh - 60px);
                    display: flex;
                    justify-content: center;
                    align-items: center;
                    background-color: var(--vscode-editor-background);
                }
                .slideshow-image {
                    max-width: 100%;
                    max-height: 100%;
                    object-fit: contain;
                    display: none;
                }
                .slideshow-image.active {
                    display: block;
                }
                .controls {
                    display: flex;
                    justify-content: center;
                    gap: 10px;
                    padding: 5spx;
                    margin-top: 5px;
                }
                button {
                    background-color: var(--vscode-button-background);
                    color: var(--vscode-button-foreground);
                    border: none;
                    padding: 6px 12px;
                    cursor: pointer;
                    border-radius: 6px;
                    font-size: 8px;
                }
                button:hover {
                    background-color: var(--vscode-button-hoverBackground);
                }
                .info {
                    text-align: center;
                    padding: 2px;
                    font-size: 12px;
                    color: var(--vscode-descriptionForeground);
                }
            </style>
        </head>
        <body>
            <div class="slideshow-container" id="slideshowContainer">
                ${imageUris.map((uri, index) => 
                    `<img src="${uri}" class="slideshow-image ${index === 0 ? 'active' : ''}" alt="Image ${index + 1}">`
                ).join('')}
            </div>
            <div class="info" id="info">1 / ${imageFiles.length}</div>
            <div class="controls">
                <button id="prevBtn">◀︎</button>
                <button id="playPauseBtn">⏸</button>
                <button id="nextBtn">▶︎</button>
            </div>

            <script>
                (function() {
                    const images = document.querySelectorAll('.slideshow-image');
                    const info = document.getElementById('info');
                    const prevBtn = document.getElementById('prevBtn');
                    const nextBtn = document.getElementById('nextBtn');
                    const playPauseBtn = document.getElementById('playPauseBtn');
                    
                    let currentIndex = 0;
                    let isPlaying = true;
                    let intervalId = null;
                    const INTERVAL_MS = 3000;

                    function showImage(index) {
                        images.forEach((img, i) => {
                            img.classList.toggle('active', i === index);
                        });
                        info.textContent = \`\${index + 1} / \${images.length}\`;
                    }

                    function nextImage() {
                        currentIndex = (currentIndex + 1) % images.length;
                        showImage(currentIndex);
                    }

                    function prevImage() {
                        currentIndex = (currentIndex - 1 + images.length) % images.length;
                        showImage(currentIndex);
                    }

                    function startSlideshow() {
                        if (!intervalId) {
                            intervalId = setInterval(nextImage, INTERVAL_MS);
                            isPlaying = true;
                            playPauseBtn.textContent = '⏸';
                        }
                    }

                    function stopSlideshow() {
                        if (intervalId) {
                            clearInterval(intervalId);
                            intervalId = null;
                            isPlaying = false;
                            playPauseBtn.textContent = '▶︎';
                        }
                    }

                    function togglePlayPause() {
                        if (isPlaying) {
                            stopSlideshow();
                        } else {
                            startSlideshow();
                        }
                    }

                    prevBtn.addEventListener('click', () => {
                        prevImage();
                        if (isPlaying) {
                            stopSlideshow();
                            startSlideshow();
                        }
                    });

                    nextBtn.addEventListener('click', () => {
                        nextImage();
                        if (isPlaying) {
                            stopSlideshow();
                            startSlideshow();
                        }
                    });

                    playPauseBtn.addEventListener('click', togglePlayPause);

                    // 自動スライドショー開始
                    startSlideshow();
                })();
            </script>
        </body>
        </html>`;
    }
}

// Made with Bob
