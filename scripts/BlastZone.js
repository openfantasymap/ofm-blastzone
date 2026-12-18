// Blow up the walls under a measured template, on its own scene (viewed or not).
import { planBlast, templatePolygon } from "./geometry.js";

function templateDoc(template) {
    return template?.document ?? template;
}

/** Template data in the shape templatePolygon wants. */
function templateData(doc) {
    const T = CONST.MEASURED_TEMPLATE_TYPES ?? {};
    const byConst = { [T.CIRCLE]: "circle", [T.CONE]: "cone", [T.RAY]: "ray", [T.RECTANGLE]: "rect" };
    return {
        t: byConst[doc.t] ?? doc.t, x: doc.x, y: doc.y, distance: doc.distance,
        direction: doc.direction, angle: doc.angle, width: doc.width
    };
}

function pxPerUnit(scene) {
    const g = scene.grid ?? {};
    const size = g.size ?? scene.dimensions?.size ?? 100;
    const distance = g.distance ?? scene.dimensions?.distance ?? 5;
    return size / distance;
}

export class BlastZone {
    constructor(template) {
        this.template = template;
        this.doc = templateDoc(template);
        this.scene = this.doc?.parent ?? canvas.scene;
        this.wallsToDestroy = [];
        this.wallsToCreate = [];
        this.polygon = null;
    }

    computeWalls() {
        this.polygon = templatePolygon(templateData(this.doc), pxPerUnit(this.scene));
        if (!this.polygon) return false;
        const walls = this.scene.walls.map((w) => {
            const data = w.toObject();
            delete data._id;
            return { id: w.id, c: [...w.c], data };
        });
        const plan = planBlast(walls, this.polygon);
        this.wallsToDestroy = plan.destroy;
        this.wallsToCreate = plan.create;
        return true;
    }

    async blast() {
        if (!game.user.isGM) {
            ui.notifications.warn(game.i18n.localize("blastzone.error.gmOnly"));
            return { destroyed: [], created: [] };
        }
        if (!this.computeWalls()) {
            ui.notifications.warn(game.i18n.localize("blastzone.error.shape"));
            return { destroyed: [], created: [] };
        }
        if (this.wallsToCreate.length) await this.scene.createEmbeddedDocuments("Wall", this.wallsToCreate);
        if (this.wallsToDestroy.length) await this.scene.deleteEmbeddedDocuments("Wall", this.wallsToDestroy);
        const f = this.scene.flags ?? {};
        if (f.ofm || f["ofm-map-canvas"]) {
            Hooks.callAll("ofmSharedWorldChange", {
                event: { type: "blast", data: this.polygon.flat(), polygon: this.polygon },
                scene: this.scene
            });
        }
        ui.notifications.info(game.i18n.format("blastzone.done", { destroyed: this.wallsToDestroy.length, created: this.wallsToCreate.length }));
        return { destroyed: this.wallsToDestroy, created: this.wallsToCreate };
    }
}

/**
 * Blow up the walls under a polygon ([[x, y], …] in the scene's pixels, closed) on `scene`.
 * ofm-shared-world calls it with `remote: true` for a blast another table made in the same
 * place: it is applied here and not sent back.
 */
export async function blastPolygon(scene, polygon, { remote = false } = {}) {
    if (!game.user.isGM || !Array.isArray(polygon) || polygon.length < 4) return { destroyed: [], created: [] };
    const walls = scene.walls.map((w) => {
        const data = w.toObject();
        delete data._id;
        return { id: w.id, c: [...w.c], data };
    });
    const plan = planBlast(walls, polygon);
    if (plan.create.length) await scene.createEmbeddedDocuments("Wall", plan.create);
    if (plan.destroy.length) await scene.deleteEmbeddedDocuments("Wall", plan.destroy);
    if (!remote) {
        Hooks.callAll("ofmSharedWorldChange", { event: { type: "blast", data: polygon.flat(), polygon }, scene });
    }
    return { destroyed: plan.destroy, created: plan.create };
}

// Macro convenience: `new game.modules.get("ofm-blastzone").api.BlastZone(template).blast()`
Hooks.once("ready", () => {
    const mod = game.modules.get("ofm-blastzone");
    if (mod) mod.api = { BlastZone, blastPolygon };
});
