# 一番賞 3D 模擬器（Ichiban Kuji 3D Simulator）

無需安裝任何第三方套件（純 Python 3.12 標準函式庫 + Three.js ES Module），支援雙網址自動抓取卡池、圖片 OCR 辨識總籤數、防作弊 3D 撕開動畫與自訂最後賞。

## 方式一：本機一鍵啟動（Windows）

直接雙擊資料夾內的 **`啟動一番賞模擬器.bat`**，即可啟動伺服器並自動開啟瀏覽器 `http://127.0.0.1:8080`。

## 方式二：架設成公開網站

本專案已內含 `Procfile`，支援自動偵測環境變數 `PORT` 並監聽 `0.0.0.0`，可直接部署於常見雲端平台：

1. **Render / Railway / Fly.io**：
   - 上傳整個專案資料夾至 GitHub（不需要 `requirements.txt`，僅使用 Python 3 內建標準庫）。
   - Start Command 設為：`python server.py`
2. **自有主機 / VPS（Windows 或 Linux）**：
   ```bash
   python server.py --host 0.0.0.0 --port 8080
   ```
   > 註：圖片 OCR（`ocr_helper.ps1`）使用 Windows 原生 OCR 引擎；若架設於 Linux 雲端主機，雙網址匯入與文字匯入皆可正常運作，OCR 上傳則會提示僅支援 Windows 環境。
