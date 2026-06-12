// cat-export.js — minimal self-contained GLB writer
// Exposes window.CatExport.downloadGLB(catGroup)
(function () {

  function buildGLB(catGroup) {
    // Collect solid face meshes (skip line segments, points, flat shape geometry)
    const meshList = [];
    catGroup.traverse(function (obj) {
      if (
        obj.isMesh &&
        obj.geometry &&
        obj.geometry.attributes.position &&
        obj.geometry.attributes.position.count >= 12
      ) {
        meshList.push(obj);
      }
    });

    if (!meshList.length) { alert('No geometry found to export.'); return null; }

    // Update world matrices
    catGroup.updateMatrixWorld(true);

    // Count total vertices
    let totalVerts = 0;
    for (const m of meshList) totalVerts += m.geometry.attributes.position.count;

    const positions = new Float32Array(totalVerts * 3);
    const normals   = new Float32Array(totalVerts * 3);

    let minX =  Infinity, minY =  Infinity, minZ =  Infinity;
    let maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;

    const v = new THREE.Vector3();
    const n = new THREE.Vector3();
    let offset = 0;

    for (const m of meshList) {
      const posAttr  = m.geometry.attributes.position;
      const normAttr = m.geometry.attributes.normal;
      const mw = m.matrixWorld;

      for (let i = 0; i < posAttr.count; i++) {
        v.fromBufferAttribute(posAttr, i).applyMatrix4(mw);
        positions[(offset + i) * 3 + 0] = v.x;
        positions[(offset + i) * 3 + 1] = v.y;
        positions[(offset + i) * 3 + 2] = v.z;
        if (v.x < minX) minX = v.x;
        if (v.y < minY) minY = v.y;
        if (v.z < minZ) minZ = v.z;
        if (v.x > maxX) maxX = v.x;
        if (v.y > maxY) maxY = v.y;
        if (v.z > maxZ) maxZ = v.z;

        if (normAttr) {
          n.fromBufferAttribute(normAttr, i).transformDirection(mw);
          normals[(offset + i) * 3 + 0] = n.x;
          normals[(offset + i) * 3 + 1] = n.y;
          normals[(offset + i) * 3 + 2] = n.z;
        }
      }
      offset += posAttr.count;
    }

    // Align buffers to 4-byte boundary
    const posLen = positions.byteLength;
    const normLen = normals.byteLength;
    const binRaw = new Uint8Array(posLen + normLen);
    binRaw.set(new Uint8Array(positions.buffer), 0);
    binRaw.set(new Uint8Array(normals.buffer),   posLen);
    const binPadLen = Math.ceil(binRaw.byteLength / 4) * 4;
    const binPadded = new Uint8Array(binPadLen);
    binPadded.set(binRaw);

    // GLTF JSON
    const json = {
      asset: { version: '2.0', generator: 'CatFace3D' },
      scene: 0,
      scenes: [{ name: 'Scene', nodes: [0] }],
      nodes:  [{ name: 'CatFace', mesh: 0 }],
      meshes: [{
        name: 'CatFace',
        primitives: [{
          attributes: { POSITION: 0, NORMAL: 1 },
          mode: 4,
          material: 0
        }]
      }],
      materials: [{
        name: 'CatFaceMat',
        pbrMetallicRoughness: {
          baseColorFactor: [0.02, 0.03, 0.06, 1.0],
          metallicFactor: 0.15,
          roughnessFactor: 0.72
        },
        doubleSided: false
      }],
      accessors: [
        {
          bufferView: 0, byteOffset: 0,
          componentType: 5126, count: totalVerts, type: 'VEC3',
          min: [minX, minY, minZ], max: [maxX, maxY, maxZ]
        },
        {
          bufferView: 1, byteOffset: 0,
          componentType: 5126, count: totalVerts, type: 'VEC3'
        }
      ],
      bufferViews: [
        { buffer: 0, byteOffset: 0,      byteLength: posLen,  target: 34962 },
        { buffer: 0, byteOffset: posLen, byteLength: normLen, target: 34962 }
      ],
      buffers: [{ byteLength: binPadded.byteLength }]
    };

    // Pad JSON chunk to 4-byte boundary with spaces
    let jsonStr = JSON.stringify(json);
    while (jsonStr.length % 4 !== 0) jsonStr += ' ';
    const jsonBytes = new TextEncoder().encode(jsonStr);

    const totalLen = 12 + 8 + jsonBytes.byteLength + 8 + binPadLen;
    const buf = new ArrayBuffer(totalLen);
    const dv  = new DataView(buf);
    const u8  = new Uint8Array(buf);
    let p = 0;

    // GLB header
    dv.setUint32(p, 0x46546C67, true); p += 4; // 'glTF'
    dv.setUint32(p, 2,          true); p += 4; // version
    dv.setUint32(p, totalLen,   true); p += 4; // total length

    // JSON chunk
    dv.setUint32(p, jsonBytes.byteLength, true); p += 4;
    dv.setUint32(p, 0x4E4F534A,           true); p += 4; // 'JSON'
    u8.set(jsonBytes, p); p += jsonBytes.byteLength;

    // BIN chunk
    dv.setUint32(p, binPadLen,   true); p += 4;
    dv.setUint32(p, 0x004E4942, true); p += 4; // 'BIN\0'
    u8.set(binPadded, p);

    return buf;
  }

  function downloadGLB(catGroup) {
    const buf = buildGLB(catGroup);
    if (!buf) return;
    const blob = new Blob([buf], { type: 'model/gltf-binary' });
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement('a');
    a.href     = url;
    a.download = 'cat-face.glb';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 8000);
  }

  window.CatExport = { downloadGLB };
})();
