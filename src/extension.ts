import * as vscode from 'vscode';

let statusBarItem: vscode.StatusBarItem;
let totalWords = 0;
let todayWords = 0;
let lastTypedDate = new Date().toDateString();

export function activate(context: vscode.ExtensionContext) {

    // ساخت نوار وضعیت
    statusBarItem = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Left, 100);
    statusBarItem.show();
    context.subscriptions.push(statusBarItem);

    // بارگذاری داده‌های ذخیره شده
    const savedData = context.globalState.get<{ [key: string]: number }>('wordCounterData', {});
    totalWords = Object.values(savedData).reduce((a, b) => a + b, 0);
    todayWords = savedData[lastTypedDate] || 0;

    updateStatusBar();

    // شمارش تایپ
    vscode.workspace.onDidChangeTextDocument(event => {
        if (!vscode.window.activeTextEditor || event.document !== vscode.window.activeTextEditor.document) return;

        const currentDate = new Date().toDateString();
        if (currentDate !== lastTypedDate) {
            todayWords = 0;
            lastTypedDate = currentDate;
        }

        let addedWords = 0;
        event.contentChanges.forEach(change => {
            // تغییرات طولانی (Paste) نادیده گرفته می‌شوند
            if (change.text.length > 3) return;

            addedWords += countWords(change.text);
        });

        todayWords += addedWords;
        totalWords += addedWords;

        // ذخیره داده‌ها
        const wordCounterData = context.globalState.get<{ [key: string]: number }>('wordCounterData', {});
        wordCounterData[lastTypedDate] = todayWords;
        context.globalState.update('wordCounterData', wordCounterData);

        updateStatusBar();
    });

    // ثبت WebviewViewProvider برای تب دائمی
    context.subscriptions.push(
        vscode.window.registerWebviewViewProvider(
            'wordCounterChart',
            new WordCounterView(context)
        )
    );

}

function countWords(text: string): number {
    const words = text.match(/\b\w+\b/g);
    return words ? words.length : 0;
}

function updateStatusBar() {
    statusBarItem.text = `تایپ امروز: ${todayWords} | تایپ کل: ${totalWords}`;
}

class WordCounterView implements vscode.WebviewViewProvider {
    private context: vscode.ExtensionContext;

    constructor(context: vscode.ExtensionContext) {
        this.context = context;
    }

    resolveWebviewView(webviewView: vscode.WebviewView) {
        webviewView.webview.options = { enableScripts: true };

        const data = this.context.globalState.get<{ [key: string]: number }>('wordCounterData', {});

        webviewView.webview.html = `
<!DOCTYPE html>
<html lang="fa">
<head>
<meta charset="UTF-8">
<title>نمودار تایپ</title>
<script src="https://cdn.jsdelivr.net/npm/chart.js"></script>
<style>
body { font-family: sans-serif; padding: 10px; }
h2 { text-align: center; }
canvas { max-width: 100%; }
</style>
</head>
<body>
<h2>نمودار تایپ روزانه</h2>
<canvas id="wordChart" width="600" height="400"></canvas>
<script>
const ctx = document.getElementById('wordChart').getContext('2d');
const chart = new Chart(ctx, {
    type: 'bar',
    data: {
        labels: ${JSON.stringify(Object.keys(data))},
        datasets: [{
            label: 'تعداد کلمات',
            data: ${JSON.stringify(Object.values(data))},
            backgroundColor: 'rgba(54, 162, 235, 0.6)'
        }]
    },
    options: { scales: { y: { beginAtZero: true } } }
});
</script>
</body>
</html>`;
    }
}

export function deactivate() { } 

 