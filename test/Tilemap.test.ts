import { NOOP, Texture } from 'pixi.js';
import { Tilemap, TilemapAdaptor, TilemapPipe } from '../';

describe('Tilemap', () =>
{
    it('should calculate local bounds', () =>
    {
        const canvas = Object.assign(document.createElement('canvas'), { width: 100, height: 100 });
        const texture = Texture.from(canvas);
        const tilemap = new Tilemap([texture.source]);

        tilemap.tile(texture, 0, 0);
        tilemap.tile(texture, 100, 0);

        const bounds = tilemap.getLocalBounds();

        expect(bounds.x).toEqual(0);
        expect(bounds.y).toEqual(0);
        expect(bounds.width).toEqual(200);
        expect(bounds.height).toEqual(100);
    });

    it('should reuse the shared index buffer as more tiles are added', () =>
    {
        const pipe = new TilemapPipe(null, { init: NOOP } as TilemapAdaptor);
        const tilemap = new Tilemap([Texture.WHITE.source]);

        tilemap.tile(Texture.WHITE, 0, 0);
        tilemap.updateBuffer(pipe);

        const initialCapacity = tilemap.vb.indexBuffer.data.length / 6;

        for (let i = 1; i <= initialCapacity; i++)
        {
            tilemap.tile(Texture.WHITE, i, 0);
        }
        tilemap.updateBuffer(pipe);

        const indices = tilemap.vb.indexBuffer.data;

        tilemap.tile(Texture.WHITE, initialCapacity + 1, 0);
        tilemap.updateBuffer(pipe);

        expect(tilemap.vb.indexBuffer.data).toBe(indices);

        const quad = initialCapacity + 1;
        const vertex = quad * 4;

        expect(Array.from(indices.slice(quad * 6, (quad + 1) * 6)))
            .toEqual([vertex, vertex + 1, vertex + 2, vertex, vertex + 2, vertex + 3]);
    });

    it('should limit spare capacity to addressable quads with 16-bit indices', () =>
    {
        const pipe = new TilemapPipe(null, { init: NOOP } as TilemapAdaptor);
        const buffer = pipe.createVb().indexBuffer;

        pipe.checkIndexBuffer(10000);
        pipe.checkIndexBuffer(10001);

        expect(buffer.data).toHaveLength(16384 * 6);
        expect(Array.from(buffer.data.slice(-6))).toEqual([65532, 65533, 65534, 65532, 65534, 65535]);
    });
});
