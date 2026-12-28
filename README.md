# 颱風假 3D 版（第一章試玩版）

**直接玩**：https://lzrong0203.github.io/plusform-game-3d/ （電腦、手機的瀏覽器都可以，不用安裝）

颱風來之前，島上的守護小獸被怪風吹散了。你撐著一把紅紙傘，用風跟牠們交朋友，把牠們一隻一隻找回家。沒有打架，每一隻有自己的玩法。

YouTube 頻道「不會寫程式 plusForm」的遊戲專案，原始碼全部公開。

**現在做到哪**：第一章可以從頭玩到尾，四隻島獸，每一隻的玩法都不一樣。之後的章節還沒做。

**想看完整的故事，玩 2D 版**：https://lzrong0203.github.io/plusform-game/ （[原始碼](https://github.com/lzrong0203/plusform-game)）

## 自己跑起來

```bash
npm install
npm run dev        # 開發版 http://127.0.0.1:5291
npm run build      # 型別檢查＋打包到 dist/
```

方向鍵或 WASD 走路，空白鍵撐傘（按一下就開著，再按一下收；一直按住也可以），Z 說話、叫夥伴；手機左邊拖曳走路，右邊「傘」撐傘、「A」說話。

## 怎麼做的

- 畫面：three.js。草、風、天氣、打光都在 `src/`，沒有用遊戲引擎。
- 角色和建築：在 Blender 用程式建模，程式在 `tools/`（`tools/build.sh hero` 重做主角，要先裝 Blender 5）。
- 設計圖和貼圖：請 AI 畫，提示詞在 `prompts/`、`art_raw/`。每個素材的來源寫在 [ATTRIBUTION.md](ATTRIBUTION.md)。

程式用 MIT 授權。
