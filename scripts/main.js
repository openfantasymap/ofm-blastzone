import { BlastZone } from "./BlastZone.js";

function resolveTemplate(app) {
    // v13 ApplicationV2: app.document; v12 FormApplication: app.object
    return app.document ?? app.object ?? null;
}

async function openBlastDialog(template) {
    const title = game.i18n.localize("blastzone.templateconfig.dialog.title");
    const content = `<p>${game.i18n.localize("blastzone.templateconfig.dialog.content")}</p>`;
    const yes = game.i18n.localize("blastzone.templateconfig.dialog.yes");
    const no = game.i18n.localize("blastzone.templateconfig.dialog.no");
    const run = () => new BlastZone(template).blast();

    const DialogV2 = foundry.applications?.api?.DialogV2;
    if (DialogV2) {
        const ok = await DialogV2.confirm({
            window: { title, icon: "fas fa-bomb" },
            content,
            yes: { label: yes, icon: "fas fa-bomb" },
            no: { label: no, default: true },
            rejectClose: false
        });
        if (ok) await run();
        return;
    }
    new Dialog({
        title,
        content,
        buttons: {
            yes: { icon: '<i class="fas fa-bomb"></i>', label: yes, callback: run },
            no: { icon: '<i class="fas fa-times"></i>', label: no }
        },
        default: "no"
    }).render(true);
}

// v12: FormApplication header buttons
Hooks.on("getMeasuredTemplateConfigHeaderButtons", (app, buttons) => {
    const template = resolveTemplate(app);
    if (!template || !game.user.isGM) return;
    buttons.unshift({
        class: "blast-zone",
        icon: "fas fa-bomb",
        label: game.i18n.localize("blastzone.templateconfig.blast.text"),
        onclick: () => openBlastDialog(template)
    });
});

// v13: ApplicationV2 header controls (the menu under the window's ⋮ button)
Hooks.on("getHeaderControlsMeasuredTemplateConfig", (app, controls) => {
    const template = resolveTemplate(app);
    if (!template || !game.user.isGM) return;
    controls.unshift({
        action: "ofmBlast",
        icon: "fas fa-bomb",
        label: "blastzone.templateconfig.blast.text",
        onClick: () => openBlastDialog(template)
    });
});
