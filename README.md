# 動態圖表 Skill（dynamic-chart）

跟 Claude Code 或 Codex 說一句你想查的趨勢，它會自己去找台灣政府開放資料或其他公開數據、下載原始檔、寫程式計算，最後交給你一頁**會自己畫線的折線動畫**。每個數字都附資料來源和下載時間。

```
用動態圖表 Skill 幫我查：台灣這十幾年每個月出生的寶寶數量，到底掉了多少？
```

完整介紹、安裝說明和可以直接播放的範例：https://hsingdaily.com/resources/open-data-dynamic-chart-skill

## 它會交給你什麼

在你目前工作的資料夾裡建一個 `動態圖表/<日期>_<題目>/`：

- `<標題>.html`：會畫線的折線圖，單一檔案、離線可開。可以切 16:9（簡報）、9:16（直式短影音）、1:1，能存成 PNG、GIF、MP4 影片，也能全螢幕播放。圖的最下面印著資料來源和下載日期。
- `資料/`：下載下來的原始檔，加上 `下載紀錄.json`（每個檔的網址和下載時間）。
- `計算.py`：從原始檔算出圖上數字的程式，可以重跑驗算。

## 安裝

最快的方法：打開 Claude Code 或 Codex，貼上對應的那段。中途跳出「要不要允許」的詢問，按允許。

**Claude Code**

```
請幫我安裝「動態圖表 Skill」：
1. 把 https://github.com/Hsing-Ju-Chi/dynamic-chart 安裝到我的 ~/.claude/skills/dynamic-chart/ 資料夾，完成後要有 ~/.claude/skills/dynamic-chart/SKILL.md。
2. 確認我的電腦可以執行 Python 3；沒有的話，告訴我怎麼裝，或直接幫我裝好。
3. 裝好後跟我說一聲，並告訴我之後要怎麼叫它。
```

**Codex**

```
請幫我安裝「動態圖表 Skill」：
1. 把 https://github.com/Hsing-Ju-Chi/dynamic-chart 安裝到我的 ~/.agents/skills/dynamic-chart/ 資料夾，完成後要有 ~/.agents/skills/dynamic-chart/SKILL.md。
2. 確認我的電腦可以執行 Python 3；沒有的話，告訴我怎麼裝，或直接幫我裝好。
3. 裝好後跟我說一聲，並告訴我之後要怎麼叫它。
```

裝好後把 Claude Code 或 Codex 關掉重開，再開始用。直接說「用動態圖表 Skill 幫我查……」就可以；Codex 也可以打 `$dynamic-chart` 點名它。

手動安裝：把這個 repo 下載下來，資料夾名稱改成 `dynamic-chart`（從 GitHub 按 Download ZIP 解出來會叫 `dynamic-chart-main`），Claude Code 放進 `~/.claude/skills/`，Codex 放進 `~/.agents/skills/`，確認裡面直接就是 `SKILL.md`。

## 放進簡報

用瀏覽器打開做好的 HTML，先選比例，再按對應的按鈕存檔：

| 要放到哪裡 | 按哪個按鈕 |
| --- | --- |
| PowerPoint 電腦版、Keynote、Canva、IG | 下載影片（MP4） |
| PowerPoint 網頁版 | 下載影片（MP4）；網頁版的 GIF 不會動 |
| Google 簡報、Notion、Email | 下載 GIF；Google 簡報的影片只能從 YouTube 或雲端硬碟插入 |
| Word、書面報告 | 下載圖片（PNG） |

GIF 會一直重播；影片播一次就停在畫完的樣子。存檔要幾秒鐘，期間請停在這個分頁。檔案都在你的瀏覽器裡產生，不會上傳到任何地方。

## 需要什麼

- Claude Code（Claude 的 Pro、Max、Ultra 等付費方案都有）或 Codex（ChatGPT 的免費方案、Go 方案也有）。
- Python 3。程式只用 Python 內建功能，不用另外裝套件。
- 存 GIF、影片建議用電腦版的 Chrome 打開 HTML。
- claude.ai 網頁版的程式執行環境連不到政府網站，下載那一步會失敗，所以請用 Claude Code 或 Codex。

## 裡面有什麼

| 檔案 | 用途 |
| --- | --- |
| `SKILL.md` | 給 AI 看的步驟：把一句話翻成要畫的指標、找資料、下載、計算、驗證結論、產圖 |
| `references/sources.md` | 實際抓過資料的來源和抓法：政府資料開放平臺、農業部菜價、證交所、政府標案、各行業家數、北捷運量、診所科別、流感就診、中油油價 |
| `references/chart-spec.md` | 圖表設定檔 `chart.json` 的欄位說明 |
| `scripts/dataset_info.py` | 用政府資料開放平臺公開的 API 查資料集的說明、欄位和下載網址 |
| `scripts/fetch.py` | 下載檔案，並把網址和下載時間記進 `下載紀錄.json` |
| `scripts/make_chart.py` | 把 `chart.json` 變成折線動畫 HTML；缺資料來源或下載時間就不產出 |
| `scripts/preview.py` | 用電腦上的 Chrome 或 Edge 在背景截三種比例的預覽圖，讓 AI 自己檢查版面 |
| `scripts/chart_template.html` | 畫線動畫的網頁模板（含存 PNG、GIF、MP4 的按鈕） |

## 授權

MIT License。圖表用到的資料，依各資料來源的授權規定使用，引用時請標明出處。

作者：阿幸 [@hsing.daily](https://www.instagram.com/hsing.daily/)
