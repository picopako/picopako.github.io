        // The original roofs, blossom sprays and tree crowns carry the ink
        // contours. Keep their film LOD in the foreground, including wide XR shots.
        const painted=scenic&&this.art&&(kind===0||kind===1||kind===7||kind===16||kind===19||important);
        // The fourth row gives forward depth even for an asymmetric lens.
        // Protect objects whose sphere can reach the centre of either eye.
        const peripheral=painted&&!important&&!o.landmark&&d>6&&
          vp[3]*X+vp[7]*Y+vp[11]*Z+vp[15]+radius<.85*d;
        const size=painted?projected*Math.min(this.detail>1?1.65:1.12,screen/760)*(peripheral ? .54 : 1):0;
        // Keep faces, working hands, and banquet dishes at full detail in close/medium shots.
        const lod=scenic&&kind===5?(o.n>=8000?(d<6.5?0:d<14?1:2):(d<5.5?0:d<11?1:2)):
          scenic&&kind===11?(d<4.5?0:d<10?1:2):
          scenic&&o.landmark&&d<45?1:
          scenic&&this.art&&o.fieldRange?(d<5?0:d<16?1:2):
          painted&&(hair||size>243)?0:painted&&size>66?1:scenic?(
          kind===1&&d<3.5&&px>34?0:
          kind===1&&(d<12||d<24&&px>95)?1:
          kind===4&&d<3?0:kind===4&&d<7?1:
          kind===7&&d<10&&px>72?1:
          kind===16&&d-radius<4&&px>175?0:
          kind===16&&px>45?1:
          (important||kind===10)&&d<6.5?1:2):
