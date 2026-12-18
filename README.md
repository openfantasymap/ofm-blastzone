![](https://img.shields.io/badge/Foundry-v12--v13-informational)

# FantasyMaps Blast Zone

Blow up walls with measured templates. An OFM fork of [theripper93/blastzone](https://github.com/theripper93/blastzone), kept alive for Foundry v12 and v13 and wired into [`ofm-shared-world`](https://github.com/openfantasymap/ofm-shared-world) so a blast in one session propagates to every other GM sharing that world.

Before the blast:

![before](https://user-images.githubusercontent.com/1346839/126155842-a1425d05-5879-4ce4-827d-b5534dc8c8a6.png)

After the blast:

![after](https://user-images.githubusercontent.com/1346839/126155864-9ba01ccf-1c0b-4c4c-8b2c-a45331475003.png)

## Using it

Open any template's configuration as a GM: a **Blast!** button is in the header (v12) or in the header menu (v13). Confirming destroys every wall inside the template and cuts walls that cross its edge; the pieces left keep their wall's settings (a door stays a door, a window a window).

![blast button](https://user-images.githubusercontent.com/1346839/126155931-e46e4192-8258-426e-bfe8-d78fcffd142c.png)

## Triggering from a macro

```js
const { BlastZone } = game.modules.get("ofm-blastzone").api;
await new BlastZone(template).blast();
```

`template` can be either a `MeasuredTemplate` placeable or a `MeasuredTemplateDocument`. `blast()` resolves the containing scene and applies the wall changes there — so macros run from a non-viewed scene work too.

The returned object has `{ destroyed, created }` if you want to chain further logic.

## Compatibility

- Foundry **v12 – v13**.
- Supports all four template types: circle, cone, ray, rectangle.
- Emits `ofmSharedWorldChange` with `{ event: { type: "blast", data: [x, y, …], polygon: [[x, y], …] }, scene }` on scenes made with FantasyMaps Map Canvas. Nothing listens to it yet: `ofm-shared-world` could publish it to other tables.
- The geometry works from the template's data, not the canvas, so macros on a scene that is not being viewed work too.
- English and Italian.

## Installing

Manifest URL:

```
https://raw.githubusercontent.com/openfantasymap/ofm-blastzone/master/module.json
```
