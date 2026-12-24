# 動態圖表 Skill（dynamic-chart）

跟 Claude Code 或 Codex 說一句你想查的趨勢，它會自己去找台灣政府開放資料或其他公開數據、下載原始檔、寫程式計算，再照資料的形狀挑一種圖，最後交給你一頁**會動的立體圖表**。每個數字都附資料來源和下載時間。

![九種動態圖表](docs/overview.jpg)

```
用動態圖表 Skill 幫我查：台灣這十幾年每個月出生的寶寶數量，到底掉了多少？
```

完整介紹、安裝說明和可以直接播放的範例：https://hsingdaily.com/resources/open-data-dynamic-chart-skill

## 能畫哪九種

| 圖 | 適合講什麼 | 可以這樣問 |
| --- | --- | --- |
| 方塊月曆 | 哪個月特別高，而且年年如此 | 高麗菜一年裡哪個月最貴？拉長到 10 年看 |
| 落珠成山 | 數量暴增，或某一年特別多 | AI 相關的政府標案這幾年變多了嗎？ |
| 紙山脊 | 哪一年的走勢跟別年不一樣 | 這十年流感看診，哪一年最不一樣？ |
| 珠子開球 | 幾百個項目裡誰最突出 | 這十年哪個行業的家數成長最多？ |
| 立體跑道 | 幾個類別各變成幾倍 | 這十幾年，哪一科的診所增加最快？ |
| 翹翹板 | 兩個數量差多少 | 台灣人出國的人次，比來台的旅客多多少？ |
| 日輪 | 一整年裡哪一天特別不一樣 | 台北捷運這一年哪一天人最少？ |
| 立體長條 | 幾個類別比高低，有增有減也可以 | 哪些店十年來變多，哪些變少？ |
| 立體折線 | 長時間怎麼走 | 台灣每個月出生的寶寶，十幾年來少了多少？ |

不用記名稱，AI 會自己挑；想指定就說「用落珠成山畫」。重點色可以換成你的品牌色。

## 它會交給你什麼

在你目前工作的資料夾裡建一個 `動態圖表/<日期>_<題目>/`：

- `<檔名>.html`：會動的圖表，單一檔案、離線可開，字型也包在裡面。可以切 16:9（簡報）、9:16（直式短影音）、1:1，能存成 PNG、GIF、MP4 影片，也能全螢幕播放。圖的最下面印著資料來源和下載日期。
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

## 放進網站

把 HTML 上傳到你的網站，用 iframe 嵌入，網址後面加 `?embed=1`，就只會顯示圖；捲到那裡才開始動，離開畫面會停。

```html
<iframe src="/charts/cabbage.html?embed=1" style="width:100%;aspect-ratio:16/9;border:0" loading="lazy" title="高麗菜 9 月批發價"></iframe>
```

比例會跟著外框走：外框是 16:9 就用橫式，手機上改成 1:1 或 9:16 就換成那個排法。想一直重播就用 `?embed=1&loop=1`。

## 需要什麼

- Claude Code（Claude 的 Pro、Max、Ultra 等付費方案都有）或 Codex（ChatGPT 的免費方案、Go 方案也有）。
- Python 3。程式只用 Python 內建功能，不用另外裝套件。
- 存 GIF、影片建議用電腦版的 Chrome 打開 HTML。
- claude.ai 網頁版的程式執行環境連不到政府網站，下載那一步會失敗，所以請用 Claude Code 或 Codex。

## 裡面有什麼

| 檔案 | 用途 |
| --- | --- |
| `SKILL.md` | 給 AI 看的步驟：把一句話翻成要畫的指標、找資料、下載、計算、驗證結論、挑圖、產圖 |
| `references/pick-chart.md` | 挑圖對照表：什麼結論、什麼資料形狀配哪一種圖 |
| `references/sources.md` | 實際抓過資料的來源和抓法：政府資料開放平臺、農業部菜價、證交所、政府標案、各行業家數、北捷運量、診所科別、流感就診、出國與來台人次、中油油價 |
| `references/chart-spec.md` | 圖表設定檔 `chart.json` 的欄位說明 |
| `examples/` | 九種圖各一份真資料的設定檔，可以直接產圖 |
| `scripts/dataset_info.py` | 用政府資料開放平臺公開的 API 查資料集的說明、欄位和下載網址 |
| `scripts/fetch.py` | 下載檔案，並把網址和下載時間記進 `下載紀錄.json` |
| `scripts/read_xlsx.py` | 讀使用者自己的 Excel |
| `scripts/make_chart.py`、`chart_types.py` | 檢查資料適不適合這種圖，再把 `chart.json` 變成 HTML；缺資料來源或下載時間就不產出 |
| `scripts/charts/` | 九種圖的畫法，加上共用的引擎、版面和存檔程式 |
| `scripts/font_subset.py`、`assets/fonts/` | 把圖上用到的字抽成小字型包進 HTML |
| `scripts/preview.py` | 用電腦上的 Chrome 或 Edge 在背景截三種比例的預覽圖，讓 AI 自己檢查版面 |
| `scripts/chart_template.html` | 成品網頁的外框和按鈕 |

## 授權

程式是 MIT License。字型是 LINE Seed TW（© LY Corporation），依 SIL Open Font License 1.1 附在 `assets/fonts/`，授權全文在 `assets/fonts/OFL.txt`。圖表用到的資料，依各資料來源的授權規定使用，引用時請標明出處。

作者：阿幸 [@hsing.daily](https://www.instagram.com/hsing.daily/)
