import fs from 'node:fs';
import path from 'node:path';
import { renderToStaticMarkup } from 'react-dom/server';
import { loadContent } from '../server/content';
import { HouseCrest } from '../src/components/Art';

const content = loadContent();
const house = content.houses[0]!;
const character = content.characters[0]!;

const crests: Record<string, string> = {};
for (const entry of content.houses) {
  crests[entry.slug] = renderToStaticMarkup(<HouseCrest house={entry} size={128} banner={false} />);
}

const data = {
  house: { name: house.name, colors: house.colors, latinMotto: house.latinMotto, symbolName: house.symbolName },
  character: { name: character.name, skin: character.skin, hair: character.hair, eyes: character.eyes, accent: character.accent },
  houses: content.houses.map((entry) => ({ slug: entry.slug, name: entry.name, colors: entry.colors })),
  crests,
};

const outDir = path.resolve('docs', 'style-previews');
fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(path.join(outDir, 'preview3d.data.js'), `window.__PREVIEW3D__ = ${JSON.stringify(data)};\n`, 'utf8');
console.log('written preview3d.data.js');
