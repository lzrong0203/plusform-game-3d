# 素材來源

跟遊戲本體同一套原則：全部自己發想、自己做，不用素材包，不用同人或拆出來的素材。「原始圖在 plusform-game-media」指作者電腦上的資料夾，沒有公開。

| 檔案 | 內容 | 怎麼做的 | 提示詞或程式 | 誰挑的 |
|---|---|---|---|---|
| public/models/hero、cat、grandma、uncle、wanglai、peanut、kite、umbrella.glb | 主角、橘貓、阿嬤、阿伯、旺來仔、土豆仔、風吹仔、紙傘 | Claude 寫程式在 Blender 5.2.3 背景建模（照下面的立體設定圖和目標圖） | tools/common.py、kit.py、girl.py、critters.py、elders.py、chars.py | Claude（Steve 12/22 看過幾版、要求改可愛） |
| public/models/wax.glb | 蓮霧仔（新鮮的和乾掉的葉子在同一個模型裡） | Claude 寫程式在 Blender 建模，照 wax_cute_turn 量尺寸 | tools/wax.py | Claude |
| 鐵皮棚、水柱、小溝、傘裡的水、水花 | 場景和特效 | Claude 寫程式畫的（three.js） | src/world.ts、src/water.ts | Claude |
| public/tex/bamboo.webp | 竹葉、竹叢、竹筍、落葉 | Codex 生圖（12/22），Claude 去背、切格 | art_raw/bamboo.prompt.txt | Claude |
| 竹林、結、風箏線、泥巴 | 場景和特效 | Claude 寫程式畫的（three.js） | src/world.ts、src/beasts/kite.ts | Claude |
| （不進遊戲）art_raw/hero3d、cat3d、grandma3d、uncle3d、beasts3d.png | 各角色的立體設定圖 | Codex 生圖，用我們自己的 2D 圖當參考 | art_raw/*3d.prompt.txt（圖在 plusform-game-media/art/proto3d/） | Claude（每張只生一次） |
| （不進遊戲）hero_cuteA／hero_cuteB、hero_cute_turn、cat_cute_turn、elders_cute_turn.png | 「可愛的 3D 版」設計圖：主角兩種方向、主角四面、貓、阿嬤和阿伯。遊戲現在的模型照 A 和這三張四面圖量尺寸做的 | Codex 生圖，用我們自己的 2D 圖和遊戲截圖當參考 | art_raw/*cute*.prompt.txt（圖在 plusform-game-media/art/proto3d/） | Claude 選 A，Steve 看過說「可愛多了」 |
| （不進遊戲）wanglai_cute_turn、peanut_cute_turn、kite_cute_turn.png | 旺來仔、土豆仔、風吹仔的「可愛 3D 版」四面設計圖，現在的模型照它量尺寸做 | Codex 生圖，用我們自己的 2D 圖和 hero_cuteA 當參考 | art_raw/*cute*.prompt.txt | Claude（Steve：「每個角色都可以這樣處理」） |
| （不進遊戲）wax_cute_turn.png | 蓮霧仔的四面設計圖，加一張乾掉的樣子 | Codex 生圖（12/22），用同一套角色的圖當參考 | art_raw/wax_cute_turn.prompt.txt | Claude |
| （不進遊戲）repaint_talk_1222.png | 在遊戲截圖上重畫「更可愛的樣子」，拿來對照打光、材質、眼睛 | Codex 生圖，用我們的遊戲截圖當參考 | art_raw/repaint_talk.prompt.txt | Claude |
| （不進遊戲）hero_cute_gemini.jpg | 同一份提示詞，Gemini 畫的版本（沒採用） | Gemini（經 Antigravity） | 同 hero_cuteA／hero_cuteB 的提示詞 | Claude |
| （不進遊戲）hero_target_1222、cat_target_1222.png | 主角和貓「修好後該長怎樣」的目標圖 | Codex 拿遊戲截圖改畫，用來量比例，不拿來當貼圖 | 2026-12-22 的對話紀錄（plusform-game-media/transcripts/） | Claude |
| public/models/banyan、shrine、pole、bench、bridge、stones、farmhouse、paper.glb | 老榕樹、土地公廟、電線桿、長椅、斷橋、石頭、農舍、作業紙 | 同上 | tools/common.py、tools/props.py | Claude |
| public/tex/*.webp | 草、稻子、樹葉、盆栽、柑仔店與阿嬤家的牆和屋頂、地面、路、天空、遠山 | Codex 生圖，用遊戲標題畫面當畫風參考，再用 tools/process_art.py 去背、切圖、做成無縫 | prompts/*.txt、art_raw/*.prompt.txt（原始圖在 plusform-game-media/art/proto3d/） | Claude（每張只生一次，沒有淘汰的） |
| public/audio/bgm_village.mp3 | 村子配樂 | 遊戲原本的 bgm_village（Lyria）轉檔 | Google Lyria 生成，提示詞在 2D 版的 repo：https://github.com/lzrong0203/plusform-game（art/music/v01/bgm_village.txt） | — |
| （沒有檔案） | 風聲、撐傘聲、音效 | 程式合成 | src/sound.ts | — |
| public/icons/icon-180、icon-192.png、share.jpg | 分頁圖示、分享連結時的縮圖 | 遊戲畫面截圖（旺來仔、標題畫面） | tools/shot.mjs | Claude |
| public/fonts/huninn.woff2 | 介面字型 | jf open 粉圓 2.1 的子集 | 授權見 public/fonts/jf-openhuninn-LICENSE.txt | — |
| tools/lofi6/nye.ttf | 跨年短片燈牌的字（只含「2027 跨年晚會」） | jf open 粉圓 2.1 的子集 | 授權同上；遊戲本身沒有用到 | — |

程式庫：three.js 0.188（MIT）。
