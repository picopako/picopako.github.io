// One world transform per animated sample, shared by both eyes, shadows and reflections.
// Float inputs come from the animation. Keep JS double precision through all comparisons.
struct Sphere { double x,y,z,r; };
struct Group { unsigned first,end; Sphere local; };
static double length2(const float *m) {
  double x=m[0], y=m[1], z=m[2];
  return x*x+y*y+z*z;
}
extern "C" void transform(unsigned n, const Group *g, const unsigned *ids,
                          const float *matrices, Sphere *world) {
  for (unsigned i=0; i<n; ++i) {
    auto [x,y,z,r]=g[i].local;
    for (unsigned j=g[i].first; j<g[i].end; ++j) {
      const float *m=matrices+ids[j];
      if (m[11]<-200) { world[j].r=0; continue; }
      double a=length2(m), b=length2(m+3), c=length2(m+6);
      double ab=a>b?a:b;
      world[j]={m[0]*x+m[3]*y+m[6]*z+m[9],
                m[1]*x+m[4]*y+m[7]*z+m[10],
                m[2]*x+m[5]*y+m[8]*z+m[11],
                r*__builtin_sqrt(ab>c?ab:c)};
    }
  }
}
// Compact survivors independently for each view. Never share a single eye's frustum.
extern "C" void filter(unsigned n, const Group *g, const Sphere *world,
                       const Sphere *planes, unsigned *out) {
  for (unsigned i=0; i<n; ++i) {
    unsigned start=g[i].first+i, cursor=start;
    for (unsigned j=g[i].first; j<g[i].end; ++j) {
      auto [x,y,z,r]=world[j];
      if (r<.0001) continue;
      unsigned k=0;
      for (; k<6; ++k) {
        const auto &p=planes[k];
        if (p.x*x+p.y*y+p.z*z+p.r < -r) break;
      }
      if (k==6) out[++cursor]=j;
    }
    out[start]=cursor;
  }
}
