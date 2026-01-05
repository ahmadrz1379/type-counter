"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.activate = activate;
exports.deactivate = deactivate;
const vscode = __importStar(require("vscode"));
let statusBarItem;
let totalWords = 0;
let todayWords = 0;
let lastTypedDate = new Date().toDateString();
function activate(context) {
    // ساخت نوار وضعیت
    statusBarItem = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Left, 100);
    statusBarItem.show();
    context.subscriptions.push(statusBarItem);
    // بارگذاری داده‌های ذخیره شده
    const savedData = context.globalState.get('wordCounterData', {});
    totalWords = Object.values(savedData).reduce((a, b) => a + b, 0);
    todayWords = savedData[lastTypedDate] || 0;
    updateStatusBar();
    // شمارش تایپ
    vscode.workspace.onDidChangeTextDocument(event => {
        if (!vscode.window.activeTextEditor || event.document !== vscode.window.activeTextEditor.document)
            return;
        const currentDate = new Date().toDateString();
        if (currentDate !== lastTypedDate) {
            todayWords = 0;
            lastTypedDate = currentDate;
        }
        let addedWords = 0;
        event.contentChanges.forEach(change => {
            // تغییرات طولانی (Paste) نادیده گرفته می‌شوند
            if (change.text.length > 3)
                return;
            addedWords += countWords(change.text);
        });
        todayWords += addedWords;
        totalWords += addedWords;
        // ذخیره داده‌ها
        const wordCounterData = context.globalState.get('wordCounterData', {});
        wordCounterData[lastTypedDate] = todayWords;
        context.globalState.update('wordCounterData', wordCounterData);
        updateStatusBar();
    });
    // ثبت WebviewViewProvider برای تب دائمی
    context.subscriptions.push(vscode.window.registerWebviewViewProvider('wordCounterChart', new WordCounterView(context)));
}
function countWords(text) {
    const words = text.match(/\b\w+\b/g);
    return words ? words.length : 0;
}
function updateStatusBar() {
    statusBarItem.text = `تایپ امروز: ${todayWords} | تایپ کل: ${totalWords}`;
}
class WordCounterView {
    context;
    constructor(context) {
        this.context = context;
    }
    resolveWebviewView(webviewView) {
        webviewView.webview.options = { enableScripts: true };
        const data = this.context.globalState.get('wordCounterData', {});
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
function deactivate() { }
//# sourceMappingURL=extension.js.map