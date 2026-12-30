/** Écriture GLB compacte (positions 16 bits, meshopt) avec gltf-transform. */
import {Document, NodeIO, type Node as GNode} from '@gltf-transform/core';
import {EXTMeshoptCompression, KHRMeshQuantization} from '@gltf-transform/extensions';
import {quantize, reorder, weld} from '@gltf-transform/functions';
import {MeshoptEncoder} from 'meshoptimizer';
import type {Forge} from './forge.ts';
export class Glb {
  doc = new Document(); buf = this.doc.createBuffer(); scene = this.doc.createScene('seuil'); mat = this.doc.createMaterial('matiere').setBaseColorFactor([1, 1, 1, 1]);
  acc(name: string, type: any, a: any) { return this.doc.createAccessor(name).setType(type).setArray(a).setBuffer(this.buf); }
  mesh(name: string, f: Forge, bake: Float32Array, skinned = false) {
    const n = f.pos.length / 3, p = this.doc.createPrimitive().setMaterial(this.mat), u8 = new Uint8Array(n * 4); for (let i = 0; i < n * 4; i++) u8[i] = Math.round(bake[i] * 255);
    p.setAttribute('POSITION', this.acc('p', 'VEC3', new Float32Array(f.pos))).setAttribute('NORMAL', this.acc('n', 'VEC3', new Float32Array(f.nor))).setAttribute('TEXCOORD_0', this.acc('u', 'VEC2', Float32Array.from(f.uv, v => Math.min(1, Math.max(0, v / 64 + .5)))));
    p.setAttribute('_BAKE', this.acc('b', 'VEC4', u8).setNormalized(true)).setAttribute('_LAYER', this.acc('l', 'SCALAR', new Uint8Array(f.layer)));
    if (skinned) p.setAttribute('JOINTS_0', this.acc('j', 'VEC4', new Uint8Array(f.skinI))).setAttribute('WEIGHTS_0', this.acc('w', 'VEC4', new Float32Array(f.skinW)));
    p.setIndices(this.acc('i', 'SCALAR', new Uint32Array(f.idx))); return this.doc.createMesh(name).addPrimitive(p);
  }
  node(name: string, m: any, t: [number, number, number] = [0, 0, 0]): GNode { const n = this.doc.createNode(name).setTranslation(t); if (m) n.setMesh(m); return n; }
  async write(path: string, bits = 16) {
    await MeshoptEncoder.ready;
    this.doc.createExtension(KHRMeshQuantization).setRequired(true); this.doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({method: EXTMeshoptCompression.EncoderMethod.QUANTIZE});
    await this.doc.transform(weld(), reorder({encoder: MeshoptEncoder}), quantize({quantizePosition: bits, quantizeNormal: 8, quantizeTexcoord: 16, pattern: /^(POSITION|NORMAL|TEXCOORD_0|WEIGHTS_0)$/}));
    await new NodeIO().registerExtensions([EXTMeshoptCompression, KHRMeshQuantization]).registerDependencies({'meshopt.encoder': MeshoptEncoder}).write(path, this.doc);
  }
}
