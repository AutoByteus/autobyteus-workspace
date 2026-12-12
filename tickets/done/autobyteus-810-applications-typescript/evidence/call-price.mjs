const mod = await import(process.argv[2]);
try { await mod.default.queries.price({ sku: 'zzz' }, {}); } catch (e) { console.log(e.stack.split('\n').slice(0, 3).join('\n')); }
