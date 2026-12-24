# 資料源清單（台灣公開資料，抓法都實測過）

先在這裡找；沒有適合的，再照 SKILL.md「步驟 2」用網路搜尋找資料集。
每個來源都寫了：網址、怎麼抓、欄位、常見坑。實測日期 2026-12-02。

---

## A. 政府資料開放平臺 data.gov.tw（入口，什麼主題都有）

- 找資料集：網路搜尋 `site:data.gov.tw 關鍵字`，結果網址 `https://data.gov.tw/dataset/14233` 的數字就是編號。
  - 關鍵字用「機關的講法」再加頻率比較好找：出生「出生人數 按月」、物價「消費者物價指數」、上班族「受僱員工 薪資」、觀光「來臺旅客」。第一次常搜到年資料，要月資料就多換幾個關鍵字。
- 看內容和下載網址：`python3 scripts/dataset_info.py 編號`（用平臺公開的 v2 API：`GET https://data.gov.tw/api/v2/rest/dataset/{編號}`）。
  - 檔案很多（例如每月一個檔）時加 `--save 資料`，把完整清單存成 `資料/dataset_編號.json`，再在程式裡逐一下載。
- 坑：
  - 平臺網站的搜尋框背後是網站自己用的介面，**不要用程式去打它**；搜尋一律走網路搜尋。
  - 很多 CSV 是 Big5 編碼，用 `read_text()` 讀。
  - 「類型 api」的資料集，實際資料常在「備註」給的網址，要看備註說明怎麼帶參數（例如內政部的 ym／ymt）。「下載網址」的預設檔有時只有最近一小段，要長期資料就用備註網址。
  - 有些資料只有「今天的快照」（例如健保特約診所名單），沒有歷年，畫不出趨勢；要找「統計」「年報」「月報」類的資料集。

## B. 農業部 農產品交易行情（菜價、果價，每天）

- 網址：`https://data.moa.gov.tw/Service/OpenData/FromM/FarmTransData.aspx?StartDate=115.11.01&EndDate=115.11.30&CropCode=LA1`
  - 日期是**民國年**（115.11.01＝2026-11-01）；一次抓一個月最穩。
  - CropCode 例：LA1＝甘藍-初秋（高麗菜）。不知道代號就先不帶 CropCode 抓一天，看「作物代號／作物名稱」欄。
- 回傳 JSON 陣列，欄位：交易日期（民國）、作物代號、作物名稱、市場名稱、上價、中價、下價、平均價（元/公斤）、交易量（公斤）。
- 算全國價：每天把各市場「平均價 × 交易量」加總 ÷ 交易量加總（交易量加權）。
- 坑：是**批發價**，不是零售價；同一個作物有好幾個品項名稱（例如甘藍-初秋、甘藍-改良種），要固定一個。

## C. 臺灣證券交易所（大盤、個股，每天）

- 大盤每日（加權指數、成交金額、漲跌點數）：`https://www.twse.com.tw/exchangeReport/FMTQIK?response=json&date=20261101`
- 個股每日：`https://www.twse.com.tw/exchangeReport/STOCK_DAY?response=json&date=20261101&stockNo=2330`
- 一次回傳**一整個月**；`stat` 要是 `OK`。日期欄是民國年（115/11/02）。數字有千分位逗號，要先去掉。
- 坑：抓太快會被擋，**每次間隔 2 秒以上**；要帶瀏覽器 User-Agent（fetch.py 預設有）。
- 措辭：只能描述過去，不能寫成「會漲」或任何買賣建議。

## D. 政府標案（第三方整理）

- `https://pcc-api.openfun.app/api/searchbytitle?query=關鍵字&page=1`（標題含關鍵字的公告；資料來自政府電子採購網）
- 回傳 `records`（每筆有 date、unit_id、unit_name、job_number、brief.title）與 `total_pages`。
- 同一件標案會有好幾筆公告（招標、決標、更正），**用 機關代碼＋案號 去重**，用第一次公告日當年份。
- 坑：抓太快會回 429，每頁間隔 0.5 秒以上、遇到 429 等久一點；這是第三方服務，網站註明商業用途要改用政府電子採購網的官方開放資料。算的是**件數**不是金額。

## E. 其他實測可用

| 主題 | 資料集 | 抓法重點 |
|---|---|---|
| 北捷每日運量 | data.gov.tw 128641 | 每月一個 CSV（Big5），欄位 西元年、月、日、星期、人次 |
| 診所科別家數（每年） | data.gov.tw 6477（衛福部統計處） | 每年一個 zip，裡面是各鄉鎮×科別家數；一家可登記多科 |
| 類流感就診人次（每週） | 疾管署「健保門診及急診就診人次統計」CSV：`https://od.cdc.gov.tw/eic/NHI_Influenza_like_illness.csv` | UTF-8；欄位 年、週、就診類別、類流感健保就診人次 |
| 全國每月出生人數 | data.gov.tw 14233（內政部統計處）的**備註網址**：`https://statis.moi.gov.tw/micst/webMain.aspx?sys=220&kind=21&type=1&funid=c0120101&cycle=41&outmode=12&utf=1&compmode=0&outkind=3&fldspc=0,7,&codspc0=0,2,3,2,6,1,9,1,12,1,15,16,&rdm=eqrNnoet&ym=8301&ymt=11510` | 備註原文的 `aspx?` 後面多一個空格要刪；ym／ymt 是民國年月（8301＝1994/01），最新只到查詢日往前約兩個月；表名寫「出生人數(登記日期)」，是登記月份不是出生月份；平臺「下載網址」的預設檔只有一小段 |
| 各行業營業家數（每月，約 1,600 種小行業：夾娃娃機店、服裝零售…） | 財政部統計資料庫，GET：`https://web02.mof.gov.tw/njswww/webMain.aspx?sys=220&kind=21&type=6&cycle=41&outmode=12&compmode=00&outkind=1&fldlst=1&utf=1&funid=i0515&ym=11200&ymt=11510&codlst0=1111…`；`codlst0` 是 1,700 個 1（選全部行業，用 `"1"*1700` 產生） | funid 分段：i0513＝2013～2017、i0514＝2018～2022、i0515＝2023 起，要拉長就分段抓再接；ym／ymt 是民國年月（11200＝整個 112 年）；表頭格式「總計/家數/ 9324-14夾娃娃機店」，用行業代號找欄位；每段第一列是全年，月資料要挑有「月」的列；算的是**稅籍登記家數**，不是實際開著的店 |
| 出國人次（每年） | 交通部觀光署 `https://stat.taiwan.net.tw/data/opendata/17`（1984 年起，合計、男女）、`/1`（按目的地） | CSV，欄位跟來台的 `/9` 很像，**17 才是國民出國、9 是來台**，下載後對一下數字 |
| 颱風警報期間 | 中央氣象署颱風資料庫：POST `https://rdc28.cwa.gov.tw/TDB/public/warning_typhoon_list/get_warning_typhoon`，內容 `year=2026`，要帶標頭 `X-Requested-With: XMLHttpRequest` 和 `Referer: https://rdc28.cwa.gov.tw/TDB/public/warning_typhoon_list/` | JSON，每個颱風的海上警報起訖時間；用 `fetch.py --post` 和 `--header` |
| 來台旅客（每年） | 交通部觀光署 `https://stat.taiwan.net.tw/data/opendata/12`（總計、外籍、華僑）、`/11`（國籍）、`/7`（居住地）；data.gov.tw 7322、15453 | CSV，數字有千分位逗號，`-` 是沒有資料；只有年表，月資料沒有開放下載 |
| 中油 92 汽油歷史油價 | `https://vipmbr.cpc.com.tw/mbwebs/showhistoryprice_oil.aspx` | 整頁 HTML 表格，要自己解析 |

（這張表的來源在 2026-12-02 前後都實際下載過；用之前一樣先抓一次看欄位有沒有變。）

## F. 找不到時

- 主管機關的統計網站常比開放平臺完整：主計總處（物價、薪資、GDP）、內政部統計查詢網（人口、出生）、交通部觀光署（來臺旅客）、勞動部（就業、薪資）、經濟部統計處（營業額）。
- 國外或國際資料也可以用（各國統計局、國際組織），一樣遵守「存原檔、記下載時間、寫來源」。
- 真的找不到能畫趨勢的資料，就老實跟使用者說找到什麼、缺什麼，不要拿不相干的資料硬畫。
