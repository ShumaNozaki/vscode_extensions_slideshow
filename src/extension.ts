import * as vscode from 'vscode';
import { SlideshowProvider } from './slideshowProvider';

export function activate(context: vscode.ExtensionContext) {
    console.log('Image Slideshow extension is now active!');

    const provider = new SlideshowProvider(context.extensionUri);

    context.subscriptions.push(
        vscode.window.registerWebviewViewProvider(
            SlideshowProvider.viewType,
            provider
        )
    );
}

export function deactivate() {}

// Made with Bob
