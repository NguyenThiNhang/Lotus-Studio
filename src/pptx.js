/* Lotus Studio — xuất một trang phái sinh thành PPTX nhiều lớp (mở trong Canva: Tải lên → file PPTX → thành thiết kế sửa được).
   Chữ → text box (font, cỡ, đậm/nghiêng, màu, căn lề, giãn dòng, giãn chữ, bullet); rect màu / hình chữ nhật & ellipse đơn giản → shape;
   ảnh, hoạ tiết, path phức tạp → picture PNG đã cắt sẵn theo khung (env.raster vẽ bằng canvas). Slide 1080×1350 px, 1 px = 9525 EMU.
   Zip tự viết (chỉ "store", có CRC32), không thư viện. */

const EMU = 9525;
const pxToEmu = px => Math.round(px * EMU);
const CRC_T = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
function crc32(b) { let c = 0xFFFFFFFF; for (let i = 0; i < b.length; i++) c = CRC_T[(c ^ b[i]) & 0xFF] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
/** files: [{name, data: Uint8Array|string}] → Uint8Array zip (store). */
function zipStore(files) {
  const enc = new TextEncoder(), parts = [], cd = []; let off = 0;
  const u16 = (v) => [v & 255, (v >>> 8) & 255], u32 = (v) => [v & 255, (v >>> 8) & 255, (v >>> 16) & 255, (v >>> 24) & 255];
  for (const f of files) {
    const data = typeof f.data === 'string' ? enc.encode(f.data) : f.data, name = enc.encode(f.name), crc = crc32(data);
    const head = new Uint8Array([...u32(0x04034b50), ...u16(20), ...u16(0x0800), ...u16(0), ...u16(0), ...u16(0), ...u32(crc), ...u32(data.length), ...u32(data.length), ...u16(name.length), ...u16(0), ...name]);
    parts.push(head, data);
    cd.push(new Uint8Array([...u32(0x02014b50), ...u16(20), ...u16(20), ...u16(0x0800), ...u16(0), ...u16(0), ...u16(0), ...u32(crc), ...u32(data.length), ...u32(data.length), ...u16(name.length), ...u16(0), ...u16(0), ...u16(0), ...u16(0), ...u32(0), ...u32(off), ...name]));
    off += head.length + data.length;
  }
  const cdLen = cd.reduce((a, c) => a + c.length, 0);
  const eocd = new Uint8Array([...u32(0x06054b50), ...u16(0), ...u16(0), ...u16(files.length), ...u16(files.length), ...u32(cdLen), ...u32(off), ...u16(0)]);
  const total = off + cdLen + eocd.length, out = new Uint8Array(total); let p = 0;
  for (const b of [...parts, ...cd, eocd]) { out.set(b, p); p += b.length; }
  return out;
}

const X = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const HEX = c => String(c || '#000000').replace('#', '').slice(0, 6).toUpperCase().padStart(6, '0');
const ALGN = { start: 'l', center: 'ctr', end: 'r', justify: 'just' };
// Tên font ghi vào PPTX là tên Canva có sẵn cho tài khoản thường: UTM Avo là bản Việt hoá của ITC Avant Garde Gothic (Canva có Regular + Bold,
// không có UTM Avo nên nếu giữ tên sẽ bị thay font bất kỳ). Amoresa Aged, Alice, Great Vibes Canva có sẵn đúng tên.
const CANVA_TYPEFACE = { 'UTM Avo': 'ITC Avant Garde Gothic' };
const typeface = run => { const fam = fontFamily(run.f).split(',')[0].trim().replace(/^"|"$/g, ''); return CANVA_TYPEFACE[fam] || fam; };
const xfrm = (el, rot) => `<a:xfrm${rot ? ` rot="${Math.round(rot * 60000)}"` : ''}><a:off x="${pxToEmu(el.x)}" y="${pxToEmu(el.y)}"/><a:ext cx="${pxToEmu(Math.max(1, el.w))}" cy="${pxToEmu(Math.max(1, el.h))}"/></a:xfrm>`;
const alphaOf = el => el.op != null && el.op < 1 ? `<a:alpha val="${Math.round(el.op * 100000)}"/>` : '';

function textXml(el, id) {
  const paras = [[]]; let bullet = null;
  (el.runs || []).forEach(r => {
    String(r.s == null ? '' : r.s).split('\n').forEach((part, i) => {
      if (i > 0) paras.push([]);
      const cur = paras[paras.length - 1]; if (!cur.run) cur.run = r;
      if (r.lm && !cur.bullet) cur.bullet = r.lm;
      if (part) cur.push({ ...r, s: part });
    });
  });
  const body = paras.map((p, pi) => {
    const r0 = p.run || (el.runs || [])[0] || { al: 'start', lh: 1, sz: 10 };
    const pPr = `<a:pPr algn="${ALGN[r0.al] || 'l'}"${p.bullet ? ` marL="${pxToEmu(r0.sz * 1.2)}" indent="-${pxToEmu(r0.sz * 1.2)}"` : ''}><a:lnSpc><a:spcPct val="${Math.round((r0.lh || 1) * 100000)}"/></a:lnSpc>${p.bullet === 'numbered' ? '<a:buAutoNum type="arabicPeriod"/>' : p.bullet ? '<a:buChar char="•"/>' : '<a:buNone/>'}</a:pPr>`;
    const runs = p.map(r => `<a:r><a:rPr lang="en-US" sz="${Math.max(100, Math.round(r.sz * 75))}"${r.b ? ' b="1"' : ''}${r.i ? ' i="1"' : ''}${r.ls ? ` spc="${Math.round(r.ls * r.sz * 75)}"` : ''}${r.dec === 'underline' ? ' u="sng"' : ''} dirty="0"><a:solidFill><a:srgbClr val="${HEX(r.c)}"/></a:solidFill><a:latin typeface="${X(typeface(r))}"/></a:rPr><a:t>${X(r.s)}</a:t></a:r>`).join('');
    return `<a:p>${pPr}${runs || `<a:endParaRPr lang="en-US" sz="${Math.round(r0.sz * 75)}"/>`}</a:p>`;
  }).join('');
  return `<p:sp><p:nvSpPr><p:cNvPr id="${id}" name="Text ${id}"/><p:cNvSpPr txBox="1"/><p:nvPr/></p:nvSpPr><p:spPr>${xfrm(el, el.rot)}<a:prstGeom prst="rect"><a:avLst/></a:prstGeom><a:noFill/></p:spPr><p:txBody><a:bodyPr wrap="square" lIns="0" tIns="0" rIns="0" bIns="0" anchor="t" rtlCol="0"><a:noAutofit/></a:bodyPr><a:lstStyle/>${body}</p:txBody></p:sp>`;
}
function shapeXml(el, id, prst, fill, st) {
  const ln = st && st[0] ? `<a:ln w="${pxToEmu(st[0])}"><a:solidFill><a:srgbClr val="${HEX(st[1])}">${alphaOf(el)}</a:srgbClr></a:solidFill></a:ln>` : '<a:ln><a:noFill/></a:ln>';
  const fl = fill ? `<a:solidFill><a:srgbClr val="${HEX(fill)}">${alphaOf(el)}</a:srgbClr></a:solidFill>` : '<a:noFill/>';
  return `<p:sp><p:nvSpPr><p:cNvPr id="${id}" name="Shape ${id}"/><p:cNvSpPr/><p:nvPr/></p:nvSpPr><p:spPr>${xfrm(el, el.rot)}<a:prstGeom prst="${prst}"><a:avLst/></a:prstGeom>${fl}${ln}</p:spPr></p:sp>`;
}
function picXml(el, id, rId) {
  return `<p:pic><p:nvPicPr><p:cNvPr id="${id}" name="Picture ${id}"/><p:cNvPicPr><a:picLocks noChangeAspect="1"/></p:cNvPicPr><p:nvPr/></p:nvPicPr><p:blipFill><a:blip r:embed="${rId}">${el.op != null && el.op < 1 ? `<a:alphaModFix amt="${Math.round(el.op * 100000)}"/>` : ''}</a:blip><a:stretch><a:fillRect/></a:stretch></p:blipFill><p:spPr>${xfrm(el, el.rot)}<a:prstGeom prst="rect"><a:avLst/></a:prstGeom></p:spPr></p:pic>`;
}
const simplePrst = el => { if (el.t !== 'shape' || (el.paths || []).length !== 1 || el.paths[0].img) return null; const d = el.paths[0].d.replace(/\s+/g, ' ').trim();
  if (/^M0 0H64V64H0z$/i.test(d)) return el.paths[0].cr ? 'roundRect' : 'rect'; if (/^M32 0A32 32 0 1 0 32 64A32 32 0 1 0 32 0z$/i.test(d)) return 'ellipse'; return null; };

/** page: trang ĐÃ phái sinh (derive). env: {raster(el) → Promise<{png:Uint8Array}|null>, photos, assets, logoImg}. Trả về Uint8Array (zip). */
async function buildPptx(page, env, title) {
  const media = [], rels = [], shapes = []; let id = 2;
  const addPic = async (el) => {
    const r = env.raster ? await env.raster(el, page) : null; if (!r || !r.png) return;
    const n = media.length + 1, rId = 'rIdImg' + n; media.push({ name: `ppt/media/image${n}.png`, data: r.png });
    rels.push(`<Relationship Id="${rId}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="../media/image${n}.png"/>`);
    shapes.push(picXml(el, id++, rId));
  };
  const walk = async (els) => {
    for (const el of els) {
      if (!el || !el.t || el.hidden) continue;   // hidden: chữ tên xưởng đã ẩn vì logo đầy đủ (derive)
      if (el.t === 'group') { if (el.rot) await addPic(el); else await walk(el.kids || []); continue; }   // nhóm xoay: giữ nguyên khối thành 1 picture (góc xoay áp cho cả nhóm)
      if (el.t === 'text') { shapes.push(textXml(el, id++)); continue; }
      if (el.t === 'rect' && !el.img) { shapes.push(shapeXml(el, id++, 'rect', el.fill, el.st)); continue; }
      if (el.t === 'rect' && el.img && el.img.empty) { shapes.push(shapeXml({ ...el, op: .5 }, id++, 'rect', env.paper || '#EFE9DF', null)); continue; }
      if (el.t === 'rect' && el.img && el.img.id && !(env.assets && env.assets[elKey(el.img)])) continue;   // hoạ tiết chưa có bitmap: bỏ qua
      const prst = simplePrst(el);
      if (prst && !el.runs) { shapes.push(shapeXml(el, id++, prst, el.paths[0].fill, el.paths[0].st)); continue; }
      if (el.t === 'line') { const a = el.a, b = el.b, bb = { x: Math.min(a[0], b[0]), y: Math.min(a[1], b[1]), w: Math.abs(b[0] - a[0]), h: Math.abs(b[1] - a[1]) };
        shapes.push(`<p:cxnSp><p:nvCxnSpPr><p:cNvPr id="${id++}" name="Line"/><p:cNvCxnSpPr/><p:nvPr/></p:nvCxnSpPr><p:spPr><a:xfrm${b[1] < a[1] ? ' flipV="1"' : ''}${b[0] < a[0] ? ' flipH="1"' : ''}><a:off x="${pxToEmu(bb.x)}" y="${pxToEmu(bb.y)}"/><a:ext cx="${pxToEmu(bb.w)}" cy="${pxToEmu(bb.h)}"/></a:xfrm><a:prstGeom prst="line"><a:avLst/></a:prstGeom><a:ln w="${pxToEmu(el.st ? el.st[0] : 1)}"><a:solidFill><a:srgbClr val="${HEX(el.st ? el.st[1] : '#000')}"/></a:solidFill></a:ln></p:spPr></p:cxnSp>`); continue; }
      await addPic(el.runs ? { ...el, runs: [] } : el);   // chữ của shape đi riêng thành text box, không vẽ 2 lần
      if (el.t === 'shape' && el.runs && el.runs.length) shapes.push(textXml({ ...el, runs: el.runs.map(r => ({ ...r, al: 'center' })) }, id++));
    }
  };
  let bg = '';
  if (page.bg && page.bg.img && env.assets && env.assets[elKey(page.bg.img)]) { const r = env.raster ? await env.raster({ t: 'rect', x: 0, y: 0, w: page.w, h: page.h, img: page.bg.img, _bg: true }, page) : null;
    if (r && r.png) { const n = media.length + 1; media.push({ name: `ppt/media/image${n}.png`, data: r.png }); rels.push(`<Relationship Id="rIdBg" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="../media/image${n}.png"/>`);
      bg = `<p:bg><p:bgPr><a:blipFill><a:blip r:embed="rIdBg"/><a:stretch><a:fillRect/></a:stretch></a:blipFill><a:effectLst/></p:bgPr></p:bg>`; } }
  if (!bg && page.bg && page.bg.color) bg = `<p:bg><p:bgPr><a:solidFill><a:srgbClr val="${HEX(page.bg.color)}"/></a:solidFill><a:effectLst/></p:bgPr></p:bg>`;
  await walk(page.els || []);
  const NS = 'xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main"';
  const slide = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><p:sld ${NS}><p:cSld>${bg}<p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr>${shapes.join('')}</p:spTree></p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sld>`;
  const cx = pxToEmu(page.w), cy = pxToEmu(page.h), REL = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
  const theme = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><a:theme xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" name="Lotus"><a:themeElements><a:clrScheme name="Lotus"><a:dk1><a:srgbClr val="011E46"/></a:dk1><a:lt1><a:srgbClr val="FFFFFF"/></a:lt1><a:dk2><a:srgbClr val="79000D"/></a:dk2><a:lt2><a:srgbClr val="FDFAF0"/></a:lt2><a:accent1><a:srgbClr val="D3215C"/></a:accent1><a:accent2><a:srgbClr val="F0C485"/></a:accent2><a:accent3><a:srgbClr val="FD87BE"/></a:accent3><a:accent4><a:srgbClr val="4C4D3B"/></a:accent4><a:accent5><a:srgbClr val="DB2260"/></a:accent5><a:accent6><a:srgbClr val="131115"/></a:accent6><a:hlink><a:srgbClr val="0563C1"/></a:hlink><a:folHlink><a:srgbClr val="954F72"/></a:folHlink></a:clrScheme><a:fontScheme name="Lotus"><a:majorFont><a:latin typeface="Alice"/><a:ea typeface=""/><a:cs typeface=""/></a:majorFont><a:minorFont><a:latin typeface="ITC Avant Garde Gothic"/><a:ea typeface=""/><a:cs typeface=""/></a:minorFont></a:fontScheme><a:fmtScheme name="Lotus"><a:fillStyleLst><a:solidFill><a:schemeClr val="phClr"/></a:solidFill><a:solidFill><a:schemeClr val="phClr"/></a:solidFill><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:fillStyleLst><a:lnStyleLst><a:ln w="6350"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:ln><a:ln w="12700"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:ln><a:ln w="19050"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:ln></a:lnStyleLst><a:effectStyleLst><a:effectStyle><a:effectLst/></a:effectStyle><a:effectStyle><a:effectLst/></a:effectStyle><a:effectStyle><a:effectLst/></a:effectStyle></a:effectStyleLst><a:bgFillStyleLst><a:solidFill><a:schemeClr val="phClr"/></a:solidFill><a:solidFill><a:schemeClr val="phClr"/></a:solidFill><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:bgFillStyleLst></a:fmtScheme></a:themeElements></a:theme>`;
  const master = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><p:sldMaster ${NS}><p:cSld><p:bg><p:bgRef idx="1001"><a:schemeClr val="bg1"/></p:bgRef></p:bg><p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr></p:spTree></p:cSld><p:clrMap bg1="lt1" tx1="dk1" bg2="lt2" tx2="dk2" accent1="accent1" accent2="accent2" accent3="accent3" accent4="accent4" accent5="accent5" accent6="accent6" hlink="hlink" folHlink="folHlink"/><p:sldLayoutIdLst><p:sldLayoutId id="2147483649" r:id="rId1"/></p:sldLayoutIdLst><p:txStyles><p:titleStyle><a:lvl1pPr/></p:titleStyle><p:bodyStyle><a:lvl1pPr/></p:bodyStyle><p:otherStyle><a:lvl1pPr/></p:otherStyle></p:txStyles></p:sldMaster>`;
  const layout = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><p:sldLayout ${NS} type="blank" preserve="1"><p:cSld name="Blank"><p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr></p:spTree></p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sldLayout>`;
  const now = new Date().toISOString().replace(/\.\d+Z$/, 'Z');
  const files = [
    { name: '[Content_Types].xml', data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/><Default Extension="jpeg" ContentType="image/jpeg"/><Override PartName="/ppt/presentation.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.presentation.main+xml"/><Override PartName="/ppt/slides/slide1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slide+xml"/><Override PartName="/ppt/slideLayouts/slideLayout1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slideLayout+xml"/><Override PartName="/ppt/slideMasters/slideMaster1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slideMaster+xml"/><Override PartName="/ppt/theme/theme1.xml" ContentType="application/vnd.openxmlformats-officedocument.theme+xml"/><Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/><Override PartName="/docProps/app.xml" ContentType="application/vnd.openxmlformats-officedocument.extended-properties+xml"/></Types>` },
    { name: '_rels/.rels', data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${REL}/officeDocument" Target="ppt/presentation.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/><Relationship Id="rId3" Type="${REL}/extended-properties" Target="docProps/app.xml"/></Relationships>` },
    { name: 'docProps/core.xml', data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:dcmitype="http://purl.org/dc/dcmitype/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><dc:title>${X(title || 'Lotus Studio')}</dc:title><dc:creator>Lotus Studio</dc:creator><dcterms:created xsi:type="dcterms:W3CDTF">${now}</dcterms:created><dcterms:modified xsi:type="dcterms:W3CDTF">${now}</dcterms:modified></cp:coreProperties>` },
    { name: 'docProps/app.xml', data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/extended-properties" xmlns:vt="http://schemas.openxmlformats.org/officeDocument/2006/docPropsVTypes"><Application>Lotus Studio</Application><Slides>1</Slides></Properties>` },
    { name: 'ppt/presentation.xml', data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><p:presentation ${NS} saveSubsetFonts="1"><p:sldMasterIdLst><p:sldMasterId id="2147483648" r:id="rId1"/></p:sldMasterIdLst><p:sldIdLst><p:sldId id="256" r:id="rId2"/></p:sldIdLst><p:sldSz cx="${cx}" cy="${cy}"/><p:notesSz cx="6858000" cy="9144000"/><p:defaultTextStyle><a:defPPr><a:defRPr lang="en-US"/></a:defPPr></p:defaultTextStyle></p:presentation>` },
    { name: 'ppt/_rels/presentation.xml.rels', data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${REL}/slideMaster" Target="slideMasters/slideMaster1.xml"/><Relationship Id="rId2" Type="${REL}/slide" Target="slides/slide1.xml"/><Relationship Id="rId3" Type="${REL}/theme" Target="theme/theme1.xml"/></Relationships>` },
    { name: 'ppt/slideMasters/slideMaster1.xml', data: master },
    { name: 'ppt/slideMasters/_rels/slideMaster1.xml.rels', data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${REL}/slideLayout" Target="../slideLayouts/slideLayout1.xml"/><Relationship Id="rId2" Type="${REL}/theme" Target="../theme/theme1.xml"/></Relationships>` },
    { name: 'ppt/slideLayouts/slideLayout1.xml', data: layout },
    { name: 'ppt/slideLayouts/_rels/slideLayout1.xml.rels', data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${REL}/slideMaster" Target="../slideMasters/slideMaster1.xml"/></Relationships>` },
    { name: 'ppt/theme/theme1.xml', data: theme },
    { name: 'ppt/slides/slide1.xml', data: slide },
    { name: 'ppt/slides/_rels/slide1.xml.rels', data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${REL}/slideLayout" Target="../slideLayouts/slideLayout1.xml"/>${rels.join('')}</Relationships>` },
    ...media,
  ];
  return zipStore(files);
}

/* ---------- gắn vào trình sửa (trình duyệt) ---------- */
// Vẽ một phần tử (đã phái sinh) ra PNG trong suốt đúng khung của nó, phóng 2×, không xoay (xoay đặt trên slide)
function rasterEl(env) {
  return async (el, page) => {
    const S = el._bg ? 1 : 2, c = mkCanvas(el.w * S, el.h * S), x = c.getContext('2d');
    const flat = { ...el, x: 0, y: 0, rot: 0, op: 1 };
    drawPage(x, { w: el.w, h: el.h, bg: {}, els: [flat] }, S, { ...env, ghost: null });
    const blob = await new Promise(ok => c.toBlob(ok, 'image/png')); c.width = c.height = 0;
    if (!blob) return null;
    return { png: new Uint8Array(await blob.arrayBuffer()), w: c.width, h: c.height };
  };
}
async function pptxForSpec(s) {
  const page = pageFor(s); if (!page) throw new Error('Mẫu chưa nạp');   // trang đã áp biến thể (tông màu / lật / font) nếu có
  if (typeof ensureCanvaAssets === 'function') await ensureCanvaAssets(page);   // hoạ tiết nạp theo trang: chờ đủ rồi mới đóng gói
  const env = canvaEnv(s, PS.photos, PS.assets, true), d = derive(page, { ...s, waNumber: s.wa === false ? '' : s.waNumber }, env);
  env.raster = rasterEl(env);
  const bytes = await buildPptx(d, env, exportName(s, (PS.photos[s.main] || { name: 'anh' }).name).replace(/\.jpg$/, ''));
  if (typeof memLog === 'function') memLog('pptx', { tpl: s.tpl, variant: s.variant || '' });
  return new Blob([bytes], { type: 'application/vnd.openxmlformats-officedocument.presentationml.presentation' });
}
function canvaExportButtons(s, page, out) {
  const b = mkBtn('⬇ Tải PPTX nhiều lớp', async () => {
    out.replaceChildren(typeof botWorking === 'function' ? botWorking('Đang đóng gói PPTX nhiều lớp...') : el('p', { textContent: 'Đang đóng gói PPTX...' }));
    try {
      const blob = await pptxForSpec(s), name = exportName(s, (PS.photos[s.main] || { name: 'anh' }).name).replace(/\.jpg$/, '.pptx');
      const a = el('a', { href: URL.createObjectURL(blob), download: name }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
      out.replaceChildren(el('p', { className: 'sub', textContent: `Đã tải ${name}. Trong Canva: Tạo thiết kế → Nhập tệp (hoặc kéo file vào trang chủ Canva) → mở ra sửa từng lớp. Hoạ tiết chưa có bitmap sẽ không có trong file.` }));
    } catch (e) { out.replaceChildren(el('p', { className: 'err', role: 'alert', textContent: 'Không tạo được PPTX: ' + e.message })); }
  });
  return [b];
}
