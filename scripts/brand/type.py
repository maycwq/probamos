# Allo set as outlines (shaped, kerned) so the pieces stay vector everywhere
import json,sys,uharfbuzz as hb
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
import os
F=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../public/fonts/allo/Allo-%s.woff2');out={}
for wt,strings in json.load(open('strings.json')).items():
    t=TTFont(F%wt);t.flavor=None;t.save('_%s.ttf'%wt)
    face=hb.Face(open('_%s.ttf'%wt,'rb').read());font=hb.Font(face);gs=t.getGlyphSet();order=t.getGlyphOrder();up=face.upem
    for s in strings:
        b=hb.Buffer();b.add_str(s);b.guess_segment_properties();hb.shape(font,b,{'kern':True});x=0;pen=SVGPathPen(gs,ntos=lambda v:'%d'%round(v))
        for i,p in zip(b.glyph_infos,b.glyph_positions):
            k=1000/up;gs[order[i.codepoint]].draw(TransformPen(pen,(k,0,0,-k,(x+p.x_offset)*k,0)));x+=p.x_advance
        out[wt+'|'+s]=[pen.getCommands(),round(x*1000/up,1)]
open('type.js','w').write('globalThis.TYPE='+json.dumps(out)+';globalThis.txt=(s,x,y,z,c,w="Black",a=0,ls=0)=>{const t=TYPE[w+"|"+s];if(!t)throw Error("no type "+s);const k=z/1000;return `<path transform="translate(${(x-(a?t[1]*k*a:0)).toFixed(1)} ${y}) scale(${k})" d="${t[0]}" fill="${c}"/>`};globalThis.tw=(s,z,w="Black")=>TYPE[w+"|"+s][1]*z/1000;')
