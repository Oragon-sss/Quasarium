<div align="center">

# Quasarium

**An interactive 3D atlas of the Solar System**

[What to explore](#what-to-explore) · [Gallery](docs/showcase/gallery.en.md) · [Run locally](#run-locally) · [Русский](README.md)

<a href="docs/showcase/gallery.en.md"><img src="docs/showcase/media/cover.webp" alt="The Solar System on the Quasarium home screen" width="900"></a>

</div>

Start with the Solar System, fly in to Earth, move on to the Moon and zoom back out along the same route. A continuous 3D scene carries the camera between scales, bringing surface detail, moons and reference cards into view as you approach.

## What to explore

- **From the Sun to the moons.** The project's dated catalog contains 486 bodies, including 465 moons in its October 28, 2026 snapshot. Search for a planet, moon or minor body by name or designation and open a direct link to it. [Catalog and data provenance](docs/atlas/satellites/README.md)
- **Planets, rings and outer regions.** Explore Earth's clouds and atmosphere, surface maps, the giant planets' rings, the asteroid and Kuiper belts, and schematic views of the heliosphere and Oort Cloud. Reader cards explain the use of observational data, procedural models and educational scales. [Visual report](docs/reports/claude/p1-03-visual-content/report.md)
- **The Sun up close.** A procedural model shows photospheric granulation, groups of sunspots, limb darkening, the corona and prominences. Limb darkening follows a published law, and the active regions are illustrative. [Solar model](docs/reports/claude/p1-13-sun-realism/report.md)
- **A solar eclipse.** Seven narrated steps explain the Sun–Earth–Moon alignment, umbra and penumbra. After the tour, rotate and inspect the scene on your own. [Eclipse lesson](docs/reports/claude/p1-11-eclipse-voice/report.md)
- **Sagittarius A* laboratory.** A separate ray-tracing experiment illustrates how gravity bends the image of the accretion disk. Switch between oblique, edge-on and overhead views. [Lab report](docs/reports/claude/p1-12-sgr-a/report.md)

## Quasarium in pictures

| Earth | Saturn |
| :---: | :---: |
| <img src="docs/showcase/media/earth-close.webp" alt="Earth and cloud layers up close" width="430"> | <img src="docs/showcase/media/saturn-rings.webp" alt="Saturn and its rings in the atlas" width="430"> |

| Mars | Io |
| :---: | :---: |
| <img src="docs/showcase/media/mars-close.webp" alt="Mars with its bright polar cap" width="430"> | <img src="docs/showcase/media/io.webp" alt="Io and its colorful surface map" width="430"> |

| Solar photosphere | The Moon’s shadow cone |
| :---: | :---: |
| <img src="docs/showcase/media/sun-limb.webp" alt="Granulation and prominences at the solar limb" width="430"> | <img src="docs/showcase/media/eclipse-shadow.webp" alt="The Moon’s shadow cone near Earth's surface" width="430"> |

| Eclipse lesson | Sagittarius A* |
| :---: | :---: |
| <img src="docs/showcase/media/eclipse-lesson.webp" alt="Narrated eclipse lesson with a diagram and the 3D scene" width="430"> | <img src="docs/showcase/media/sgra-angle.webp" alt="Lab illustration of a black-hole shadow and lensed accretion disk" width="430"> |

The gallery has 29 captures, including Neptune, Titan, Europa, Enceladus, Triton, Bennu and three views of Sagittarius A*. Each image opens the original capture. [Browse the full gallery](docs/showcase/gallery.en.md)

## Run locally

Use **Node.js 22** and **pnpm 11.10.0**. Clone the repository and run these commands from its root.

```bash
pnpm install --frozen-lockfile
pnpm dev
```

Open the address printed by Vite. Use `pnpm build` for a production build and `pnpm verify` for code, data and asset-license checks. Run `pnpm test:e2e` after installing the Playwright browsers for the browser checks. The current application UI is in Russian.

## Project layout

| Path | Contents |
| --- | --- |
| [`src/app`](src/app) | React UI, continuous React Three Fiber scene and navigation |
| [`src/core`](src/core) | Camera, object registry, orbits, coordinates and level-of-detail logic |
| [`src/data`](src/data) and [`data`](data) | Parameters, source snapshots, schemas and validation rules |
| [`src/visual`](src/visual) | Materials, shaders, atmospheres and the lab model |

See [START-HERE](START-HERE.md) for the development handover, [STATUS](STATUS.md) for current checkpoints and [the handbook](PROJECT-HANDBOOK.md) for architecture and decisions. The [asset registry](assets/licenses/asset-registry.csv) and [licensing notes](docs/06-assets-licensing.md) track the provenance and conditions of external material.
