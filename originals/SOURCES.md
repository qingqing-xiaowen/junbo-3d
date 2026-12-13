# 馆内交互原作

这六个页面来自王君博公开作品集。导览使用的上游版本为 [junbowang-hub/junbo-portfolio，提交 bb46006](https://github.com/junbowang-hub/junbo-portfolio/tree/bb460060bf9190a4341b75c28866f3eb9d98bad3)。各作品的独立创作、改编与协作关系沿用原页面的说明。

| 原作 | 作者及来源 |
| --- | --- |
| 揽岳 AI 开发者挑战赛 | 获奖展页由王君博策划与呈现。每件参赛作品以展页记录的参赛作者或团队为准。[原展览](https://junbowang-hub.github.io/junbo-portfolio/tutorial/developer-challenge/) |
| 归途 · 旅行照片墙 | 王君博改编，原版布局工具来自 cs-util-com。说明保留原文件内的许可声明和大理样片摄影署名。[作品与源码](https://junbowang-hub.github.io/junbo-portfolio/tutorial/travel-photo-wall/) · [照片署名](https://junbowang-hub.github.io/junbo-portfolio/tutorial/travel-photo-wall/photo-credits.html) |
| 灶边 · 个人厨房工作台 | 王君博基于 Merran 制作。镜像保留厨房版脚本、图片来源和所用字体、图标与程序许可。上游完整包包含原版、中文对照、构建脚本及上游固定提交归档。[厨房](https://junbowang-hub.github.io/junbo-portfolio/tutorial/zaobian/03-kitchen/) · [源码包](https://junbowang-hub.github.io/junbo-portfolio/tutorial/zaobian/source.zip) · [菜谱与图片来源](https://junbowang-hub.github.io/junbo-portfolio/tutorial/zaobian/03-kitchen/food-sources.html) |
| 热感字 · 中文排印工作台 | 中文工作台由王君博改编。Mark Do 创作原版 Thermal Type。作品自带字体、许可和原项目说明。[中文原作](https://junbowang-hub.github.io/junbo-portfolio/tutorial/thermal-type/) · [Mark Do 的原作](https://github.com/markdo27/nuftext) |
| 卿卿茉莉 | 王君博的粒子玫瑰交互作品。馆内版本使用原作的 Three.js r128 与 MediaPipe 脚本，点击“开启手势”后才请求摄像头并从 CDN 获取手势模型。手势功能需要联网、支持摄像头的浏览器和用户授权。[原作](https://junbowang-hub.github.io/junbo-portfolio/assets/qingqing-moli.html) |
| 诗仙李白人生体验 | 沿用原作的剧本、路径、诗词与教学设计。馆内版本在本地读取页面、Tailwind 和作品封面。原站提供的第三方导航异步加载，诗画与部分朗读仍由原作指定的 OurTeacher 媒体站提供。[原作](https://junbowang-hub.github.io/junbo-portfolio/assets/libai-life.html) |

馆内版将部分脚本和图片改成相对地址，缺少本地副本的源码包、上级页面及相关资源链接指回原站。原始公开地址见同级导览的 originals.js。三段演示视频由原站直接播放。

《诗仙李白人生体验》的馆内版还关闭了提示文字层对点击的拦截，避免较矮的窗口中透明提示层挡住「开始体验」。文字、情节和按钮行为保持原样。

本目录的 vendor 包含 Three.js r128、Tailwind CSS 3.4.17 和 MediaPipe Hands 浏览器脚本及其许可证。依赖来自原作使用的公开发行渠道。[Three.js](https://github.com/mrdoob/three.js/tree/r128) · [Tailwind CSS](https://github.com/tailwindlabs/tailwindcss/tree/v3.4.17) · [MediaPipe](https://github.com/google-ai-edge/mediapipe)
