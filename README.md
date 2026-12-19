# Blue Planet · 蔚蓝星球

An interactive ocean-science globe: ocean depth, salinity and density, trenches and ridges,
marine species distribution, surface and deep currents, plus animated vessel and aircraft traffic —
all layered over open geographic data.

**Live:** https://37lqx86swzshrdozmdl.traesite.cn/

## What it does

- **Layered globe** — every dataset (358 mapped locations, 14 species groups, 15 sea regions) toggles
  independently without rebuilding the scene or losing camera state.
- **12-language interface** with locale-aware number and depth formatting.
- **Provenance by design** — each layer states its source and how far it has been compressed for
  display; nothing is presented as measured data when it is illustrative.
- **Motion as explanation** — currents, vessels and aircraft are annotated as illustrative, not live.

## Stack

- Vanilla JavaScript (ES modules), no build step
- [three-globe](https://github.com/vasturiano/three-globe) / Three.js via `esm.sh`
- ArcGIS World Imagery and Natural Earth vector data
- Hand-written CSS, no framework

## Structure

```
index.html            markup and layer controls
css/style.css         layout, panels, responsive rules
js/main.js            scene setup, layer toggles, i18n, interaction
js/ocean-surface.js   ocean surface, currents, depth shading
js/world-life.js      species distribution and animated traffic
data/oceans.js        sea regions and depth statistics
data/currents.js      surface and deep current paths
data/animals.js       species catalogue and coordinates
```

## Run locally

Any static server works, for example:

```bash
python -m http.server 8000
# then open http://localhost:8000
```

## Data sources

- Esri / ArcGIS World Imagery (basemap)
- Natural Earth (borders and place names)
- Sea-region and depth figures compiled from public oceanographic references

Imagery © Esri · borders and names © Natural Earth
