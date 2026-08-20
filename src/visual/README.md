# src/visual — презентация сцены

**Владелец: Kimi K3.** Opus проверяет производительность, утечки и объективные арт-требования, но не вкус.

Солнце, планеты, спутники, шейдеры, материалы, фон, звёзды, орбиты, эффекты.

## Правила

- Не изменять `src/core/**` и `src/data/**` — это отдельный PR с обоснованием.
- Никакого `setState` в `useFrame`; никакого создания материалов и геометрии в цикле рендера.
- Каждый шейдер обязан иметь mobile fallback.
- Каждый ассет — строка в `assets/licenses/asset-registry.csv`.

См. [docs/03-art-direction.md](../../docs/03-art-direction.md) и [docs/16-visual-reference.md](../../docs/16-visual-reference.md).
