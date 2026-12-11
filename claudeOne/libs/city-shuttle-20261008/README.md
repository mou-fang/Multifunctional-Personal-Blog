# 小盗猎车手 Petty Theft Auto · 原创 Rust / WebAssembly 核心

本目录是本站独立实现的第一方代码编译产物，不包含 Grow Now! Games 的引擎、素材或代码。

- Rust 1.97.0，`wasm32-unknown-unknown`，无外部 crate 依赖。
- 源码在 `../../engine/city-shuttle/src/lib.rs`。
- `../../js/city-shuttle-scene.js` 汇集固定布局与各街区。道路、地块、巷道、建筑和轨道由 `city-shuttle-{geometry,streets,neighborhoods,alley,amenities,litchi,shijing,fabric,city,transit}.js` 定义，活动和空中模型由 `city-shuttle-{actors,life,transit,sky}.js` 定义。`city-shuttle-events.js` 定义东港厨房与消防事件的路线、角色和连续状态。
- 版本 0.6.14 / ABI v5。每条几何记录包含 26 个 float，支持三个旋转轴、长方体、椭球、圆柱、收分圆台和三角形。Rust 用静态与动态 BVH 计算遮挡、车窗透射、烟雾与湿痕混合、灯光、字形采样、飞行和扫掠碰撞。`floor_height` 读取真实地面，`floor_material` 读取支撑材质，`static_space_clear` 查询静态净空。三角形的共享边纳入微小浮点容差，保证跨溪栈道接缝的地面采样。
- `city-shuttle-westland.js` 和 `city-shuttle-zoo.js` 构造青岬的地形、步道与栖地。`city-shuttle-wildlife.js` 计算步态、动物位置与象谷事件，`city-shuttle-animal-models.js` 用同一组动态几何画出象鼻、鳄鱼尾和鹿蹄等部位。Wasm 和原图渲染器分别处理象皮、鳞片和皮毛的表面细节。
- `city-shuttle-deer-escape.js` 沿鹿坡、园区主步道与湖畔盖章亭移动鹿群和饲料车，在步进前检查身体占用与真实地面。滑门、按钮、票纸、自行车与角色位置共用城市时间。
- `city-shuttle-street-care-sites.js` 记录三个街区的年代、维护参数与通行路径。两种画面用同一组参数绘制污渍、接缝与磨损。`city-shuttle-street-care.js` 按实际地面与前方净空推进推车和清洁机，并绘制随动作移位的垃圾袋、落叶和桌牌。
- `city-shuttle-course.js` 和 `city-shuttle-club.js` 构造浅湾球场和会所。`city-shuttle-golf.js` 将球与坡面的接触按固定时间步长积分，并用同一轨迹驱动两个视图。装载的三角面在洞杯位置有开口和内壁。字符画面按实际球心补采小于字格且无遮挡的球。
- 静态容量 368,000 条，动态容量 24,000 条。静态缓冲按传入数量分配。当前公开入口用 WebGL2 显示三维原图，Worker 首帧传递静态世界和活动几何，此后更新活动几何。字符渲染器可在测试中运行，每个字格的四字节分别存储 ASCII 编码和笔画光照 RGB，浏览器使用六层等宽 `pre` 排字。
- 标准档的字格约为 6 × 10.4 CSS 像素，上限 320 列。精细档约为 5 × 8.5 CSS 像素，上限 384 列。字格尺寸由视窗和档位决定，飞行时保持固定。相邻射线相对切平面的深度用于辨别轮廓，偏移射线补采远处遮挡边缘和斜屋顶。宽楼顶部与薄屋顶板的两道可见檐边投影到字格，再按真实视线检查遮挡。窗列和楼层分别按投影覆盖范围分组，亮度保留受光面与凹窗的差异。采样范围受实际立面大小约束。
- 相邻字格的中心射线命中不同楼体时，取两侧实际楼体与当前字行视平面的交线，计算两道楼角之间的投影范围。沿投影间隙补查实际遮挡，可见时以一笔较暗的竖线表达狭缝。远处凹窗按独立的窗列和楼层间距取样，在分组后的实际窗台带留一行横笔。
- 日光、远雾和水面反光影响笔画亮度。天空、墙面和道路留空，积云使用三维云团。较远的鸟按真实位置投影到字格。静态几何在载入时筛选细长部件、窄立面和薄屋檐等候选，绘制时投影实际轴线或面向视点的边沿，再通过有限数量的额外射线验证是否可见。
- `city-shuttle-audio.js` 使用 Web Audio 在本机合成城市声音，并处理位置、距离与运动音高。站点播放器由页面外壳管理。原图的人物网格与材质由独立的本地资源包提供，出处和许可见 [近景居民](../city-shuttle-people-20261110/README.md) 与 [原图材质](../city-shuttle-surfaces-20261110/README.md)。
- `build.json` 记录编译版本、字节数与 SHA-256；文件名包含内容哈希，避免不可变缓存混用。
- 编译时链接的 Rust 1.97.0 标准库及其构建依赖的版权说明保留为 `RUST-STANDARD-LIBRARY-COPYRIGHT.html`，另附 Rust 的 MIT / Apache-2.0 许可证。文件来自对应版本的官方 rustup 工具链发行包；HTML 副本只清理了行尾空白，许可文字保持原样。版权清单涵盖标准库各目标的依赖，不表示每一项都进入本模块。本站源码不依赖额外第三方 crate。

在仓库根目录执行 `node claudeOne/scripts/build-city-shuttle.js` 重建。需安装 Rust 1.97.0 和 `wasm32-unknown-unknown` 目标；运行网站不需要 Rust。网页按需加载模块。

画面参照：[ASCII City Update 1](https://www.youtube.com/watch?v=UCKEDWowc0o)。参照用于确定字符、遮挡、体积对象与室内连通的效果标准；本站采用原创城市布局。验看记录见 `../../../docs/city-shuttle-art-direction.md`。
