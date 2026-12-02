# 深浅是第二条轴，叠在强调色变体上

[ADR 0002](0002-dark-tokens-become-color-variants.md) 把深色做成变体，代价是深色不能和别的变体叠加。neo-swiss 有信号红、钴蓝两个强调色变体，应用又需要深色；把每种组合写成单独的变体，变体数会翻倍，跟随系统也得靠命名配对。所以改成两条轴：

- 颜色 Seed 照旧把深色值写进 `variants.dark`（浅色就是默认值时可以不写 `light`），强调色变体照旧按名字写。
- Template 在 `variants.schemes: [light, dark]` 里声明深浅轴，`options` 只列强调色变体。没有声明的 Template 不受 Seed 里 `dark` 的影响：用户的 Template 引用同一个 Seed 时不会悄悄变样。
- 解析时先套强调色变体，再套深浅。深色值后套，会盖掉强调色变体按浅色纸面调过的值（钴蓝改写的 `info`、`error`）。`--variant` 选强调色，`--scheme light|dark` 只取一种外观；web 不给 `--scheme` 时跟随系统，其他场景取 `light`。
- `check` 把每个强调色和每种深浅的组合都当一个变体检查：配对、状态色的距离、数据色板。

我们没有给强调色变体加一份「自己的深色补丁」。量过 neo-swiss：两种强调色对深色纸和浅色墨都够大字对比，深色的状态色和两种强调色也分得开，补丁没有真实用例。哪天某个强调色在深色下不成立，再加。

只有 `light`、`dark` 两个变体、没有强调色的风格（雾面网格）照旧用 ADR 0002 的写法，`--variant light|dark` 照旧可用。
