// Dedicated in-memory userdata and browser storage. No network or user files.
import assert from 'node:assert/strict';
import test from 'node:test';
import { HeadlessApp, SaveConflictError } from '../../web/js/headless/headless-app.js';
import { buildPrompt } from '../../web/js/headless/prompt-builder.js';
import { readDraft } from '../../web/js/headless/workflow-persistence.js';

globalThis.document = new EventTarget();
for (const key of ['localStorage', 'sessionStorage']) {
    const items = new Map();
    Object.defineProperty(globalThis, key, { value: {
        getItem: k => items.get(k) ?? null,
        setItem: (k, v) => items.set(k, v),
        removeItem: k => items.delete(k),
    } });
}

async function fixture(name, required, named, duringPost, optional = {}, withNames = true) {
    const path = 'drawer-test/' + name + '.json';
    const type = name.startsWith('snapref-') ? 'SnapRefReference' : 'Test';
    let disk = { nodes: [{ id: 1, type, widgets_values: Object.values(named),
        widgets_values_named: withNames ? named : undefined,
        inputs: Object.keys(named).filter(k => k !== 'upload').map(name => ({ name, widget: { name } })) }], links: [] };
    let modified = 1;
    const app = new HeadlessApp({ async fetchApi(route, opts) {
        if (route.startsWith('/userdata?')) return Response.json([{ path, modified }, { path: 'exists.json' }]);
        assert.equal(decodeURIComponent(route.split('?')[0]), '/userdata/workflows/' + path);
        if (opts?.method !== 'POST') return Response.json(disk);
        disk = JSON.parse(opts.body);
        duringPost?.(app);
        return Response.json({ modified: ++modified });
    } }, {});
    app.objectInfo = { [type]: { input: { required, optional } } };
    await app.openWorkflow(path);
    return { app, saved: () => disk.nodes[0], widgets: () => app.graph.getNodeById(1).widgets };
}

const number = ['INT', { default: 7 }];
for (const variant of ['positional', 'named', 'upload-last']) {
    test('SnapRef Reference preserves all slots, ' + variant, async () => {
        const withNames = variant !== 'positional';
        const float = ['FLOAT', { default: 1 }];
        const required = {
            image: [['test.png'], { image_upload: true }], mode: [['style', 'char', 'cs']],
            weight: float, end: float, ref_megapixels: float, fidelity: float,
        };
        const optional = { references: ['REFS'], pixels: ['IMAGE'], upload_subfolder: ['STRING'] };
        const values = { image: 'test.png', mode: 'char', weight: 1.5, end: 0.6,
            ref_megapixels: 0.75, fidelity: 0.8, upload: 'image', upload_subfolder: 'test' };
        if (variant === 'upload-last') {
            delete values.upload;
            values.upload = 'image';
        }
        const { app, widgets, saved } = await fixture('snapref-' + variant, required, values, null, optional, withNames);
        const read = () => Object.fromEntries(widgets().map(w => [w.name, w.value]));
        assert.deepEqual(read(), values);
        assert.deepEqual(app.graph.unsupportedNodes(), []);
        widgets().find(w => w.name === 'weight').callback(2);
        values.weight = 2;
        await app.save();
        assert.deepEqual(saved().widgets_values, Object.values(values));
        if (withNames) assert.deepEqual(saved().widgets_values_named, values);
        await app.reloadWorkflow(app.active);
        assert.deepEqual(read(), values);
        const expected = { ...values };
        delete expected.upload;
        assert.deepEqual(buildPrompt(app.graph)['1'].inputs, expected);
    });
}

test('a new input does not consume the next saved value', async () => {
    const { app, widgets, saved } = await fixture('insert', { a: number, b: number, c: number }, { a: 1, c: 3 });
    assert.deepEqual(widgets().map(w => w.value), [1, 7, 3]);
    widgets()[1].callback(2);
    await app.save();
    assert.deepEqual(saved().widgets_values, [1, 2, 3]);
    assert.deepEqual(saved().widgets_values_named, { a: 1, b: 2, c: 3 });
    await app.reloadWorkflow(app.active);
    assert.deepEqual(widgets().map(w => w.value), [1, 2, 3]);
});

test('sorted JSON keys do not swap width and height on reload', async () => {
    const { app, widgets, saved } = await fixture('sorted', { width: number, height: number },
        { width: 1280, height: 720 });
    saved().widgets_values_named = { height: 720, width: 1280 };
    await app.reloadWorkflow(app.active);
    assert.deepEqual(widgets().map(w => w.value), [1280, 720]);
    widgets()[0].callback(1024);
    await app.save();
    assert.deepEqual(saved().widgets_values, [1024, 720]);
    assert.deepEqual(saved().widgets_values_named, { height: 720, width: 1024 });
});

test('edits update named values and post-request edits stay in the draft', async () => {
    const { app, widgets, saved } = await fixture('slow', { a: number }, { a: 1 },
        app => app.graph.getNodeById(1).widgets[0].callback(3));
    widgets()[0].callback(2);
    await app.save();
    assert.equal(saved().widgets_values_named.a, 2);
    assert.equal(app.active.modified, true);
    assert.equal(app.saveState, 'modified');
    assert.equal(readDraft(app.active.key).workflow.nodes[0].widgets_values[0], 3);
    widgets()[0].callback(2);
    assert.equal(app.active.modified, false);
});

test('Save As collision does not start the original file conflict dialog', async () => {
    const { app } = await fixture('collision', { a: number }, { a: 1 });
    await assert.rejects(app.save({ path: 'exists.json' }), SaveConflictError);
    assert.equal(app.saveState, '');
});
