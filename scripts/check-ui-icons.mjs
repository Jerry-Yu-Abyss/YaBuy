import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { parse as parseSFC } from '@vue/compiler-sfc';
import { parse } from '@vue/compiler-dom';
import { categoryIcon, categoryIcons } from '../src/components/productMeta.js';
import { filterCategories } from '../src/components/Categories.js';
import { glyphIcons, iconPaths, splitIconText } from '../src/components/uiIcons.js';

for (const category of filterCategories) assert.ok(iconPaths[categoryIcon(category)], category);
assert.equal(new Set(Object.values(categoryIcons)).size,Object.keys(categoryIcons).length);
assert.equal(categoryIcon('未知分類'), 'box');
for (const icon of Object.values(glyphIcons)) assert.ok(iconPaths[icon], icon);
assert.deepEqual(splitIconText('✅ 已完成').map(x=>x.icon || x.text), ['check-circle',' 已完成']);
assert.deepEqual(splitIconText('一般商品').map(x=>x.text), ['一般商品']);
const svg = fs.readFileSync('src/components/UiIcon.vue','utf8');
assert.match(svg,/fill="none" stroke="currentColor"/);
assert.match(svg,/viewBox="0 0 24 24"/);
let paths = 0;
for (const dir of ['src','src/components']) for (const file of fs.readdirSync(dir)) {
  if (!file.endsWith('.vue')) continue;
  const content = parseSFC(fs.readFileSync(path.join(dir,file),'utf8')).descriptor.template?.content;
  if (!content) continue;
  const walk = node => {
    if (node.type === 2) assert.ok(!splitIconText(node.loc.source).some(p=>p.icon), `${file}: unconverted static icon ${node.loc.source}`);
    if (node.type === 5) assert.ok(!splitIconText(node.content.content).some(p=>p.icon), `${file}: unconverted dynamic icon`);
    if (node.type === 1 && node.tag === 'UiIcon') {
      const name=node.props.find(p=>p.type===6 && p.name==='name')?.value?.content;
      if(name) assert.ok(iconPaths[name], name);
      paths++;
    }
    for(const child of node.children??[]) walk(child);
  };
  walk(parse(content));
}
assert.ok(paths>80);
console.log(`UI icon check: all ${filterCategories.length} categories and ${paths} inline outline placements passed.`);
