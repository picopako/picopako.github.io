        const lod=scenic?(
          kind===1&&d<3.5&&px>34?0:
          kind===1&&(d<12||d<24&&px>95)?1:
          kind===4&&d<3?0:kind===4&&d<7?1:
          kind===7&&d<10&&px>72?1:
          kind===16&&d-radius<4&&px>175?0:
          kind===16&&px>45?1:
          kind===5&&o.n>8000&&d<2.85?0:
          (important||kind===10)&&d<6.5?1:2):
