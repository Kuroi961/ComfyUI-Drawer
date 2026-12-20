// Exercise the ComfyUI entry point's input hooks without starting a browser.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const source = readFileSync(new URL('../../web/js/comfy-drawer.js', import.meta.url), 'utf8');
const hooks = source.slice(source.indexOf('const DYNAMIC_INPUT_NODES'), source.indexOf('app.registerExtension('));
const setup = new Function('app', 'requestAnimationFrame', 'node', hooks + '\nsetupDynamicInputs(node);');

function fixture(type, names) {
    const frames = [];
    const app = { configuringGraph: false };
    const node = {
        type, inputs: names.map(name => ({ name, link: null })),
        addInput(name) { this.inputs.push({ name, link: null }); },
        removeInput(slot) { this.inputs.splice(slot, 1); },
        onConnectionsChange() { return 'handled'; },
    };
    setup(app, fn => frames.push(fn), node);
    return { app, node, frames };
}

for (const [type, prefix] of [['DrawerConcat', 'string_'], ['DrawerSwitchChain', 'value_']]) {
    test(type + ' waits for link restoration before pruning inputs', () => {
        const names = Array.from({ length: 64 }, (_, i) => prefix + (i + 1));
        const { app, node, frames } = fixture(type, names);
        app.configuringGraph = true;
        node.inputs[0].link = 1;
        assert.equal(node.onConnectionsChange(), 'handled');
        assert.equal(node.inputs.length, 64);
        node.inputs[4].link = 2;
        node.onConnectionsChange();
        app.configuringGraph = false;
        assert.equal(frames.length, 1);
        frames.shift()();
        assert.equal(node.inputs.length, 6);
        assert.equal(node.inputs[4].link, 2);
        node.inputs[4].link = null;
        node.onConnectionsChange();
        assert.equal(node.inputs.length, 2);
    });
}

test('adding a Concat input leaves existing links at their slot indices', () => {
    const { node, frames } = fixture('DrawerConcat', ['string_1', 'string_2', 'delimiter', 'skip_empty']);
    node.inputs[2].link = 42;
    frames.shift()();
    node.inputs[1].link = 5;
    node.onConnectionsChange();
    assert.deepEqual(node.inputs[2], { name: 'delimiter', link: 42 });
    assert.equal(node.inputs[4].name, 'string_3');
});
